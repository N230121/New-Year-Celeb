import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Sparkles } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { AccessDeniedCard } from './components/AccessDeniedCard'
import { CountdownHero } from './components/CountdownHero'
import { CrFundManager } from './components/CrFundManager'
import { EventTimeline } from './components/EventTimeline'
import { FestiveBackdrop } from './components/FestiveBackdrop'
import { FundTracker } from './components/FundTracker'
import { LoginCard } from './components/LoginCard'
import { Navbar } from './components/Navbar'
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
  const [attemptedEmail, setAttemptedEmail] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const [summary, setSummary] = useState<FundSummary | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  const [students, setStudents] = useState<StudentRecord[]>([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentsError, setStudentsError] = useState<string | null>(null)
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set())

  const verifiedEmailRef = useRef<string | null>(null)
  const welcomedRef = useRef(false)

  const resetProtectedData = useCallback(() => {
    setProfile(null)
    setSummary(null)
    setSummaryError(null)
    setStudents([])
    setStudentsError(null)
    setSavingIds(new Set())
    verifiedEmailRef.current = null
  }, [])

  const fetchFundSummary = useCallback(async () => {
    if (!supabase) return
    setSummaryLoading(true)
    setSummaryError(null)
    try {
      const { data, error } = await supabase.rpc('get_fund_summary')
      if (error) throw error
      const payload = data as Partial<FundSummary> | null
      if (!payload || typeof payload.total_students !== 'number') {
        throw new Error('Unexpected response from fund summary service.')
      }
      const paidCount = Number(payload.paid_count ?? 0)
      setSummary({
        total_students: Number(payload.total_students),
        paid_count: paidCount,
        total_collected: Number(payload.total_collected ?? paidCount * CONTRIBUTION_AMOUNT_INR),
      })
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : 'Unable to fetch fund summary right now.',
      )
    } finally {
      setSummaryLoading(false)
    }
  }, [])

  const fetchStudentsForCr = useCallback(async (verifiedProfile: UserProfile) => {
    if (!supabase || !isStrictCr(verifiedProfile)) return
    setStudentsLoading(true)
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

      // Skip re-verification if we already verified this exact user in memory
      if (verifiedEmailRef.current === normalized && profile) {
        return
      }

      setAuthStatus('loading')
      setAuthError(null)

      // Step 1: Client-side domain & 7-char ID check before RPC
      const extractedId = extractStudentId(normalized)
      if (!isAllowedUniversityEmail(normalized) || !extractedId) {
        setAttemptedEmail(normalized || rawEmail || null)
        resetProtectedData()
        setAuthStatus('access_denied')
        await supabase.auth.signOut()
        return
      }

      // Step 2: Server-side whitelist verification via SECURITY DEFINER RPC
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

        if (!welcomedRef.current) {
          welcomedRef.current = true
          window.setTimeout(fireSubtleSparkle, 350)
        }

        // Load data strictly matching role permissions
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
    [fetchFundSummary, fetchStudentsForCr, profile, resetProtectedData],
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

  const handleTogglePaid = async (student: StudentRecord) => {
    if (!supabase || !isStrictCr(profile)) return
    const nextPaid = !student.has_paid
    const id = student.student_id

    setStudentsError(null)
    setSavingIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })

    // Optimistic UI update + live summary recalculation
    const prevStudents = students
    const optimisticList = students.map((row) =>
      row.student_id === id
        ? { ...row, has_paid: nextPaid, updated_at: new Date().toISOString() }
        : row,
    )
    const optimisticPaidCount = optimisticList.filter((row) => row.has_paid).length
    setStudents(optimisticList)
    setSummary({
      total_students: optimisticList.length,
      paid_count: optimisticPaidCount,
      total_collected: optimisticPaidCount * CONTRIBUTION_AMOUNT_INR,
    })

    try {
      const { error } = await supabase
        .from('students')
        .update({ has_paid: nextPaid, updated_at: new Date().toISOString() })
        .eq('student_id', id)

      if (error) throw error
    } catch (err) {
      // Roll back on failure
      const prevPaidCount = prevStudents.filter((row) => row.has_paid).length
      setStudents(prevStudents)
      setSummary({
        total_students: prevStudents.length,
        paid_count: prevPaidCount,
        total_collected: prevPaidCount * CONTRIBUTION_AMOUNT_INR,
      })
      setStudentsError(
        err instanceof Error
          ? `Failed to update ${id}: ${err.message}`
          : `Failed to update ${id}. Please try again.`,
      )
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const showCrPanel = authStatus === 'authenticated' && isStrictCr(profile)

  return (
    <div id="top" className="relative flex min-h-svh flex-col">
      <FestiveBackdrop />

      <div className="relative z-10 flex min-h-svh flex-col">
        <Navbar profile={profile} onSignOut={() => void handleSignOut()} signingOut={signingOut} />

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pt-2 pb-16 sm:gap-12 sm:px-6 sm:pt-4 sm:pb-20">
          {authStatus === 'access_denied' ? (
            <AccessDeniedCard attemptedEmail={attemptedEmail} onRetry={handleRetryFromDenied} />
          ) : (
            <>
              {/* Central Countdown Hero */}
              <CountdownHero />

              {/* Auth-specific Content */}
              {authStatus === 'loading' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mx-auto flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 text-sm text-slate-200 backdrop-blur-md"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  Verifying your N23 class access…
                </motion.div>
              )}

              {authStatus === 'unauthenticated' && (
                <LoginCard
                  onSignIn={() => void handleGoogleSignIn()}
                  loading={signingIn}
                  error={authError}
                  isConfigured={isSupabaseConfigured}
                />
              )}

              {authStatus === 'authenticated' && profile && (
                <div className="flex flex-col gap-8">
                  {/* Welcome Banner */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs backdrop-blur-md sm:px-5 sm:text-sm"
                  >
                    <div className="flex items-center gap-2 text-slate-200">
                      <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        Welcome,{' '}
                        <strong className="font-semibold text-white">
                          {profile.name ?? profile.student_id}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 sm:text-xs">
                      <span className="font-mono-num rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-slate-200">
                        Roll {profile.roll_no}
                      </span>
                      <span className="font-mono-num text-cyan-200/90">{profile.student_id}</span>
                    </div>
                  </motion.div>

                  {/* Aggregate Fund Tracker (Students + CR) */}
                  <FundTracker
                    summary={summary}
                    loading={showCrPanel ? studentsLoading : summaryLoading}
                    error={showCrPanel ? null : summaryError}
                    onRefresh={
                      showCrPanel
                        ? () => void fetchStudentsForCr(profile)
                        : () => void fetchFundSummary()
                    }
                    isCr={showCrPanel}
                  />

                  {/* Exclusive CR Fund Management Checklist (Strictly N230121 ONLY) */}
                  {showCrPanel && (
                    <CrFundManager
                      students={students}
                      loading={studentsLoading}
                      error={studentsError}
                      savingIds={savingIds}
                      onTogglePaid={handleTogglePaid}
                      onRefresh={() => void fetchStudentsForCr(profile)}
                    />
                  )}
                </div>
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
    </div>
  )
}

export default App
