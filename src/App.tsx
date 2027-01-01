import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { AccessDeniedCard } from './components/AccessDeniedCard'
import { CountdownHero } from './components/CountdownHero'
import { CrFundManager, type PaymentUpdate } from './components/CrFundManager'
import { EventTimeline } from './components/EventTimeline'
import { FestiveBackdrop } from './components/FestiveBackdrop'
import { FundLedgerSection } from './components/FundLedgerSection'
import { FundTransactionModal } from './components/FundTransactionModal'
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
  BOY_ROLL_NUMBERS,
  CONTRIBUTION_AMOUNT_INR,
  CR_EMAIL,
  CR_STUDENT_ID,
} from './lib/constants'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import type {
  AuthStatus,
  FundSummary,
  FundTransaction,
  FundTransactionType,
  StudentGender,
  StudentRecord,
  UserProfile,
} from './types/app'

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

function computeLedgerTotals(txList: FundTransaction[]): {
  extraFunds: number
  totalSpent: number
} {
  let extraFunds = 0
  let totalSpent = 0
  for (const tx of txList) {
    if (tx.entry_type === 'FUND') {
      extraFunds += tx.amount
    } else {
      totalSpent += tx.amount
    }
  }
  return { extraFunds, totalSpent }
}

function deriveSummaryFromStudents(
  list: StudentRecord[],
  txList: FundTransaction[] = [],
): FundSummary {
  let paidCount = 0
  let totalCollected = 0
  let boysTotal = 0
  let boysPaid = 0
  let girlsTotal = 0
  let girlsPaid = 0

  for (const s of list) {
    const isPaid = s.amount_paid > 0 || s.has_paid
    if (isPaid) {
      paidCount += 1
      totalCollected += s.amount_paid > 0 ? s.amount_paid : CONTRIBUTION_AMOUNT_INR
    }
    if (s.gender === 'M') {
      boysTotal += 1
      if (isPaid) boysPaid += 1
    } else {
      girlsTotal += 1
      if (isPaid) girlsPaid += 1
    }
  }

  const { extraFunds, totalSpent } = computeLedgerTotals(txList)

  return {
    total_students: list.length,
    paid_count: paidCount,
    total_collected: totalCollected,
    boys_total: boysTotal,
    boys_paid: boysPaid,
    girls_total: girlsTotal,
    girls_paid: girlsPaid,
    extra_funds: extraFunds,
    total_spent: totalSpent,
    remaining_funds: totalCollected + extraFunds - totalSpent,
  }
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

  const [transactions, setTransactions] = useState<FundTransaction[]>([])
  const [txLoading, setTxLoading] = useState(false)
  const [txSaving, setTxSaving] = useState(false)
  const [txError, setTxError] = useState<string | null>(null)
  const [txModalMode, setTxModalMode] = useState<FundTransactionType | null>(null)

  const verifiedEmailRef = useRef<string | null>(null)
  const studentsRef = useRef<StudentRecord[]>([])
  const transactionsRef = useRef<FundTransaction[]>([])

  useEffect(() => {
    studentsRef.current = students
  }, [students])

  useEffect(() => {
    transactionsRef.current = transactions
  }, [transactions])

  const resetProtectedData = useCallback(() => {
    setProfile(null)
    setShowWelcome(false)
    setSummary(null)
    setStudents([])
    setStudentsError(null)
    setStudentsSaving(false)
    setTransactions([])
    setTxError(null)
    setTxSaving(false)
    setTxModalMode(null)
    studentsRef.current = []
    transactionsRef.current = []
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
      const totalStudents = Number(payload.total_students)
      const totalCollected = Number(payload.total_collected ?? paidCount * CONTRIBUTION_AMOUNT_INR)
      const extraFunds = Number(payload.extra_funds ?? 0)
      const totalSpent = Number(payload.total_spent ?? 0)
      setSummary({
        total_students: totalStudents,
        paid_count: paidCount,
        total_collected: totalCollected,
        boys_total: Number(payload.boys_total ?? BOY_ROLL_NUMBERS.size),
        boys_paid: Number(payload.boys_paid ?? 0),
        girls_total: Number(
          payload.girls_total ?? Math.max(0, totalStudents - BOY_ROLL_NUMBERS.size),
        ),
        girls_paid: Number(payload.girls_paid ?? 0),
        extra_funds: extraFunds,
        total_spent: totalSpent,
        remaining_funds: Number(
          payload.remaining_funds ?? totalCollected + extraFunds - totalSpent,
        ),
      })
    } finally {
      setSummaryLoading(false)
    }
  }, [])

  const fetchStudentsForCr = useCallback(async (verifiedProfile: UserProfile) => {
    if (!supabase || !isStrictCr(verifiedProfile)) return
    setStudentsLoading(true)
    setTxLoading(true)
    setSummaryLoading(true)
    setStudentsError(null)
    setTxError(null)

    try {
      const [studentsRes, txRes] = await Promise.all([
        supabase
          .from('students')
          .select('student_id, roll_no, email, name, gender, has_paid, amount_paid, updated_at')
          .order('roll_no', { ascending: true }),
        supabase
          .from('fund_transactions')
          .select('id, entry_type, title, amount, created_by, created_at')
          .order('created_at', { ascending: false }),
      ])

      let nextStudents = studentsRef.current
      if (studentsRes.error) {
        setStudentsError(
          `${studentsRes.error.message} (Tip: re-run updated supabase/schema.sql if amount_paid/gender columns are missing.)`,
        )
      } else {
        const normalizedRows: StudentRecord[] = (
          (studentsRes.data ?? []) as Array<Partial<StudentRecord>>
        ).map((row) => {
          const rollNo = String(row.roll_no ?? '')
          const hasPaid = Boolean(row.has_paid)
          const rawAmount = Number(row.amount_paid ?? (hasPaid ? CONTRIBUTION_AMOUNT_INR : 0))
          const amountPaid = Number.isFinite(rawAmount) ? Math.max(0, rawAmount) : 0
          const gender: StudentGender =
            row.gender === 'M' || row.gender === 'F'
              ? row.gender
              : BOY_ROLL_NUMBERS.has(rollNo)
                ? 'M'
                : 'F'
          return {
            student_id: String(row.student_id ?? ''),
            roll_no: rollNo,
            email: String(row.email ?? ''),
            name: row.name ?? null,
            gender,
            has_paid: hasPaid || amountPaid > 0,
            amount_paid: amountPaid,
            updated_at: String(row.updated_at ?? new Date().toISOString()),
          }
        })
        nextStudents = sortStudentsNaturally(normalizedRows)
        studentsRef.current = nextStudents
        setStudents(nextStudents)
      }

      let nextTx = transactionsRef.current
      if (txRes.error) {
        setTxError(
          `${txRes.error.message} (Tip: re-run updated supabase/schema.sql to create the fund_transactions table.)`,
        )
      } else {
        nextTx = ((txRes.data ?? []) as Array<Partial<FundTransaction>>).map((row) => ({
          id: String(row.id ?? ''),
          entry_type: row.entry_type === 'FUND' ? 'FUND' : 'EXPENSE',
          title: String(row.title ?? ''),
          amount: Math.max(0, Number(row.amount ?? 0)),
          created_by: String(row.created_by ?? ''),
          created_at: String(row.created_at ?? new Date().toISOString()),
        }))
        transactionsRef.current = nextTx
        setTransactions(nextTx)
      }

      if (!studentsRes.error) {
        setSummary(deriveSummaryFromStudents(nextStudents, nextTx))
      }
    } catch (err) {
      setStudentsError(
        err instanceof Error ? err.message : 'Unable to load the class roster right now.',
      )
    } finally {
      setStudentsLoading(false)
      setTxLoading(false)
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
        updates.map(({ student_id, has_paid, amount_paid }) =>
          client
            .from('students')
            .update({ has_paid, amount_paid, updated_at: nowIso })
            .eq('student_id', student_id),
        ),
      )

      const firstFailure = results.find((res) => res.error)
      if (firstFailure?.error) {
        throw firstFailure.error
      }

      const updateMap = new Map(updates.map((u) => [u.student_id, u]))
      const nextList = students.map((row) => {
        const change = updateMap.get(row.student_id)
        if (!change) return row
        return {
          ...row,
          has_paid: change.has_paid,
          amount_paid: change.amount_paid,
          updated_at: nowIso,
        }
      })
      setStudents(nextList)
      studentsRef.current = nextList
      setSummary(deriveSummaryFromStudents(nextList, transactionsRef.current))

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

  const handleAddTransaction = async (payload: {
    entry_type: FundTransactionType
    title: string
    amount: number
  }): Promise<boolean> => {
    const client = supabase
    if (!client || !isStrictCr(profile)) return false
    setTxSaving(true)
    setTxError(null)
    try {
      const { data, error } = await client
        .from('fund_transactions')
        .insert({
          entry_type: payload.entry_type,
          title: payload.title,
          amount: payload.amount,
          created_by: CR_EMAIL,
        })
        .select('id, entry_type, title, amount, created_by, created_at')
        .single()

      if (error) throw error
      const row = data as Partial<FundTransaction>
      const created: FundTransaction = {
        id: String(row.id ?? ''),
        entry_type: row.entry_type === 'FUND' ? 'FUND' : 'EXPENSE',
        title: String(row.title ?? payload.title),
        amount: Math.max(0, Number(row.amount ?? payload.amount)),
        created_by: String(row.created_by ?? CR_EMAIL),
        created_at: String(row.created_at ?? new Date().toISOString()),
      }
      const nextTx = [created, ...transactionsRef.current]
      transactionsRef.current = nextTx
      setTransactions(nextTx)
      setSummary(deriveSummaryFromStudents(studentsRef.current, nextTx))
      return true
    } catch (err) {
      setTxError(
        err instanceof Error
          ? `${err.message} (Tip: re-run updated supabase/schema.sql to enable fund_transactions.)`
          : 'Unable to save this entry. Please try again.',
      )
      return false
    } finally {
      setTxSaving(false)
    }
  }

  const handleDeleteTransaction = async (id: string): Promise<boolean> => {
    const client = supabase
    if (!client || !isStrictCr(profile)) return false
    setTxSaving(true)
    setTxError(null)
    try {
      const { error } = await client.from('fund_transactions').delete().eq('id', id)
      if (error) throw error
      const nextTx = transactionsRef.current.filter((item) => item.id !== id)
      transactionsRef.current = nextTx
      setTransactions(nextTx)
      setSummary(deriveSummaryFromStudents(studentsRef.current, nextTx))
      return true
    } catch (err) {
      setTxError(
        err instanceof Error ? `Failed to delete entry: ${err.message}` : 'Failed to delete entry.',
      )
      return false
    } finally {
      setTxSaving(false)
    }
  }

  const scrollToExpenditure = () => {
    document.getElementById('cr-expenditure')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const showCrPanel = authStatus === 'authenticated' && isStrictCr(profile)
  const { extraFunds, totalSpent } = computeLedgerTotals(transactions)
  const collectedFromStudents = summary?.total_collected ?? 0
  const remainingFunds = collectedFromStudents + extraFunds - totalSpent

  return (
    <div id="top" className="relative flex min-h-svh w-full max-w-full flex-col overflow-x-clip">
      <FestiveBackdrop />

      <div className="relative z-10 flex min-h-svh w-full flex-col">
        <Navbar
          profile={profile}
          summary={summary}
          summaryLoading={summaryLoading}
          onSignOut={() => void handleSignOut()}
          signingOut={signingOut}
        />

        <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-8 px-3 pt-2 pb-16 sm:gap-12 sm:px-6 sm:pt-4 sm:pb-20">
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
                <>
                  <CrFundManager
                    students={students}
                    extraFunds={extraFunds}
                    totalSpent={totalSpent}
                    loading={studentsLoading}
                    saving={studentsSaving}
                    error={studentsError}
                    onSaveChanges={handleSaveChanges}
                    onRefresh={() => void fetchStudentsForCr(profile)}
                    onOpenExpenditureModal={() => {
                      setTxError(null)
                      setTxModalMode('EXPENSE')
                    }}
                    onOpenAddFundsModal={() => {
                      setTxError(null)
                      setTxModalMode('FUND')
                    }}
                    onViewExpenditure={scrollToExpenditure}
                  />

                  <FundLedgerSection
                    transactions={transactions}
                    collectedFromStudents={collectedFromStudents}
                    extraFunds={extraFunds}
                    totalSpent={totalSpent}
                    remainingFunds={remainingFunds}
                    loading={txLoading}
                    saving={txSaving}
                    error={txError}
                    onOpenModal={(mode) => {
                      setTxError(null)
                      setTxModalMode(mode)
                    }}
                    onDelete={handleDeleteTransaction}
                  />
                </>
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

      {/* CR Add Expenditure / Add Sponsored Funds Modal */}
      <AnimatePresence>
        {showCrPanel && txModalMode && (
          <FundTransactionModal
            mode={txModalMode}
            currentRemaining={remainingFunds}
            saving={txSaving}
            error={txError}
            onClose={() => {
              if (!txSaving) {
                setTxModalMode(null)
                setTxError(null)
              }
            }}
            onSubmit={handleAddTransaction}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
