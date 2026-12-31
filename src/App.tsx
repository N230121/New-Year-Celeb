import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { AccessDeniedCard } from './components/AccessDeniedCard'
import { CountdownHero } from './components/CountdownHero'
import { CrFundManager, type PaymentUpdate } from './components/CrFundManager'
import { EventTimeline } from './components/EventTimeline'
import { FestiveBackdrop } from './components/FestiveBackdrop'
import { LoginCard } from './components/LoginCard'
import { Navbar } from './components/Navbar'
import { WelcomeModal } from './components/WelcomeModal'
import {
  extractStudentId,
  isAllowedUniversityEmail,
  normalizeEmail,
  resolveUserRole,
} from './lib/auth'
import { fireSubtleSparkle } from './lib/confetti'
import {
  ALLOWED_DOMAIN,
  APP_FULL_NAME,
  CONTRIBUTION_AMOUNT_INR,
  CR_EMAIL,
  CR_STUDENT_ID,
} from './lib/constants'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import type { AuthStatus, FundSummary, StudentRecord, UserProfile } from './types/app'

function sortStudentsNaturally(rows: StudentRecord[]): StudentRecord[] {
  return [...rows].sort((a, b) =>
    a.roll_no.localeCompare(b.roll_no, undefined, { numeric: true, sensitivity: 'base' }),
  )
}

function isStrictCr(profile: UserProfile | null): boolean {
  if (!profile) return false
  return (
    profile.role === 'CR' &&
    profile.student_id === CR_STUDENT_ID &&
    normalizeEmail(profile.email) === CR_EMAIL
  )
}

export function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>(
    isSupabaseConfigured ? 'loading' : 'unauthenticated',
  )
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [showWelcome, setShowWelcome] = useState(false)
  const [attemptedEmail, setAttemptedEmail] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const [summary, setSummary] = useState<FundSummary | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)

  const [students, setStudents] = useState<StudentRecord[]>([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentsSaving, setStudentsSaving] = useState(false)
  const [studentsError, setStudentsError] = useState<string | null>(null)

  const verifiedEmailRef = useRef<string | null>(null)

  const resetProtectedData = useCallback(() => {
    setProfile(null)
    setShowWelcome(false)
    setSummary(null)
    setStudents([])
    setStudentsError(null)
    setStudentsSaving(false)
    verifiedEmailRef.current = null
  }, [])

  const fetchFundSummary = useCallback(async () => {
    if (!supabase) return
    setSummaryLoading(true)
    try {
      const { data, error } = await supabase.rpc('get_fund_summary')
      if (error) throw error
      const payload = data as Partial<FundSummary> | null
      if (!payload || typeof payload.total_students !== 'number') return
      const paidCount = Number(payload.paid_count ?? 0)
      setSummary({
        total_students: Number(payload.total_students),
        paid_count: paidCount,
        total_collected: Number(payload.total_collected ?? paidCount * CONTRIBUTION_AMOUNT_INR),
      })
    } finally {
      setSummaryLoading(false)
    }
  }, [])

  const fetchStudentsForCr = useCallback(async (verifiedProfile: UserProfile) => {
    if (!supabase || !isStrictCr(verifiedProfile)) return
    setStudentsLoading(true)
    setSummaryLoading(true)
    setStudentsError(null)
    try {
      const { data, error } = await supabase
        .from('students')
        .select('student_id, roll_no, email, name, has_paid, updated_at')
        .order('roll_no', { ascending: true })

      if (error) throw error
      const list = sortStudentsNaturally((data ?? []) as StudentRecord[])
      setStudents(list)

      const paidCount = list.filter((s) => s.has_paid).length
      setSummary({
        total_students: list.length,
        paid_count: paidCount,
        total_collected: paidCount * CONTRIBUTION_AMOUNT_INR,
      })
    } catch (err) {
      setStudentsError(
        err instanceof Error ? err.message : 'Unable to load the class roster right now.',
      )
    } finally {
      setStudentsLoading(false)
      setSummaryLoading(false)
    }
  }, [])

  const verifySession = useCallback(
    async (session: Session | null) => {
      if (!supabase) {
        resetProtectedData()
        setAuthStatus('unauthenticated')
        return
      }

      if (!session?.user) {
        resetProtectedData()
        setAuthStatus((prev) => (prev === 'access_denied' ? 'access_denied' : 'unauthenticated'))
        return
      }

      const rawEmail = session.user.email ?? ''
      const normalized = normalizeEmail(rawEmail)

      if (verifiedEmailRef.current === normalized) {
        return
      }

      setAuthStatus('loading')
      setAuthError(null)

      const extractedId = extractStudentId(normalized)
      if (!isAllowedUniversityEmail(normalized) || !extractedId) {
        setAttemptedEmail(normalized || rawEmail || null)
        resetProtectedData()
        setAuthStatus('access_denied')
        await supabase.auth.signOut()
        return
      }

      try {
        const { data, error } = await supabase.rpc('get_my_profile')
        if (error || !data) {
          throw error ?? new Error('Not authorized')
        }

        const record = data as {
          student_id: string
          roll_no: string
          email: string
          name: string | null
        }

        const verifiedEmail = normalizeEmail(record.email)
        const verifiedId = record.student_id.trim().toUpperCase()
        if (verifiedEmail !== normalized || verifiedId !== extractedId) {
          throw new Error('Identity mismatch')
        }

        const role = resolveUserRole(verifiedId, verifiedEmail)
        const verifiedProfile: UserProfile = {
          student_id: verifiedId,
          roll_no: record.roll_no,
          email: verifiedEmail,
          name: record.name ?? null,
          role,
        }

        verifiedEmailRef.current = verifiedEmail
        setAttemptedEmail(null)
        setProfile(verifiedProfile)
        setAuthStatus('authenticated')
        setShowWelcome(true)
        window.setTimeout(fireSubtleSparkle, 280)

        if (isStrictCr(verifiedProfile)) {
          await fetchStudentsForCr(verifiedProfile)
        } else {
          await fetchFundSummary()
        }
      } catch {
        setAttemptedEmail(normalized)
        resetProtectedData()
        setAuthStatus('access_denied')
        await supabase.auth.signOut()
      }
    },
    [fetchFundSummary, fetchStudentsForCr, resetProtectedData],
  )

  useEffect(() => {
    if (!supabase) return

    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setAuthError('Could not restore your session. Please sign in again.')
        setAuthStatus('unauthenticated')
        return
      }
      void verifySession(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        resetProtectedData()
        setAuthStatus((prev) => (prev === 'access_denied' ? 'access_denied' : 'unauthenticated'))
        return
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void verifySession(session)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [resetProtectedData, verifySession])

  const handleGoogleSignIn = async () => {
    if (!supabase) return
    setSigningIn(true)
    setAuthError(null)
    setAttemptedEmail(null)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            hd: ALLOWED_DOMAIN,
            prompt: 'select_account',
          },
        },
      })
      if (error) throw error
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to start Google sign-in. Please try again.',
      )
      setSigningIn(false)
    }
  }

  const handleSignOut = async () => {
    if (!supabase) return
    setSigningOut(true)
    try {
      await supabase.auth.signOut()
    } finally {
      resetProtectedData()
      setAttemptedEmail(null)
      setAuthStatus('unauthenticated')
      setSigningOut(false)
      setSigningIn(false)
    }
  }

  const handleRetryFromDenied = () => {
    setAttemptedEmail(null)
    setAuthStatus('unauthenticated')
    setAuthError(null)
    setSigningIn(false)
  }

  const handleSaveChanges = async (updates: PaymentUpdate[]): Promise<boolean> => {
    const client = supabase
    if (!client || !isStrictCr(profile) || updates.length === 0) return false
    setStudentsSaving(true)
    setStudentsError(null)
    const nowIso = new Date().toISOString()

    try {
      const results = await Promise.all(
        updates.map(({ student_id, has_paid }) =>
          client
            .from('students')
            .update({ has_paid, updated_at: nowIso })
            .eq('student_id', student_id),
        ),
      )

      const firstFailure = results.find((res) => res.error)
      if (firstFailure?.error) {
        throw firstFailure.error
      }

      const updateMap = new Map(updates.map((u) => [u.student_id, u.has_paid]))
      const nextList = students.map((row) =>
        updateMap.has(row.student_id)
          ? { ...row, has_paid: updateMap.get(row.student_id) ?? row.has_paid, updated_at: nowIso }
          : row,
      )
      setStudents(nextList)

      const paidCount = nextList.filter((s) => s.has_paid).length
      setSummary({
        total_students: nextList.length,
        paid_count: paidCount,
        total_collected: paidCount * CONTRIBUTION_AMOUNT_INR,
      })

      return true
    } catch (err) {
      setStudentsError(
        err instanceof Error
          ? `Failed to submit updates: ${err.message}`
          : 'Failed to submit updates. Please try again.',
      )
      return false
    } finally {
      setStudentsSaving(false)
    }
  }

  const showCrPanel = authStatus === 'authenticated' && isStrictCr(profile)

  return (
    <div id="top" className="relative flex min-h-svh flex-col">
      <FestiveBackdrop />

      <div className="relative z-10 flex min-h-svh flex-col">
        <Navbar
          profile={profile}
          summary={summary}
          summaryLoading={summaryLoading}
          onSignOut={() => void handleSignOut()}
          signingOut={signingOut}
        />

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pt-2 pb-16 sm:gap-12 sm:px-6 sm:pt-4 sm:pb-20">
          {authStatus === 'access_denied' ? (
            <AccessDeniedCard attemptedEmail={attemptedEmail} onRetry={handleRetryFromDenied} />
          ) : (
            <>
              {/* Central Countdown Hero */}
              <CountdownHero />

              {/* Loading indicator while verifying session */}
              {authStatus === 'loading' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mx-auto flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 text-sm text-slate-200 backdrop-blur-md"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  Verifying your T5 class access…
                </motion.div>
              )}

              {/* Exclusive CR Fund Management Checklist (Strictly N230121 ONLY) */}
              {showCrPanel && profile && (
                <CrFundManager
                  students={students}
                  loading={studentsLoading}
                  saving={studentsSaving}
                  error={studentsError}
                  onSaveChanges={handleSaveChanges}
                  onRefresh={() => void fetchStudentsForCr(profile)}
                />
              )}

              {/* Event Schedule Timeline */}
              <EventTimeline />
            </>
          )}
        </main>

        <footer className="border-t border-white/[0.07] bg-[#040714]/60 px-4 py-6 text-center text-xs text-slate-400 backdrop-blur-md">
          <p className="font-medium text-slate-300">{APP_FULL_NAME}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Exclusively for RGUKT Nuzvid • T5 Class (N23) • January 1st Celebration
          </p>
        </footer>
      </div>

      {/* Mandatory Login Popup (cannot be dismissed until authenticated) */}
      <AnimatePresence>
        {authStatus === 'unauthenticated' && (
          <LoginCard
            onSignIn={() => void handleGoogleSignIn()}
            loading={signingIn}
            error={authError}
            isConfigured={isSupabaseConfigured}
          />
        )}
      </AnimatePresence>

      {/* Personalized Welcome Message Modal after logging in */}
      <AnimatePresence>
        {authStatus === 'authenticated' && profile && showWelcome && (
          <WelcomeModal profile={profile} onContinue={() => setShowWelcome(false)} />
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
