import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Crown,
  HeartHandshake,
  Loader2,
  Lock,
  MoreVertical,
  PencilLine,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { formatInr } from '../lib/auth'
import { CONTRIBUTION_AMOUNT_INR, PRESET_AMOUNTS } from '../lib/constants'
import type { AmountFilter, GenderFilter, PaymentFilter, StudentRecord } from '../types/app'

export interface PaymentUpdate {
  student_id: string
  has_paid: boolean
  amount_paid: number
}

interface CrFundManagerProps {
  students: StudentRecord[]
  extraFunds: number
  totalSpent: number
  loading: boolean
  saving: boolean
  error: string | null
  onSaveChanges: (updates: PaymentUpdate[]) => Promise<boolean>
  onRefresh: () => void
  onOpenExpenditureModal: () => void
  onOpenAddFundsModal: () => void
  onViewExpenditure: () => void
}

const FILTER_OPTIONS: { key: PaymentFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'UNPAID', label: 'Unpaid' },
]

const GENDER_FILTER_OPTIONS: { key: GenderFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'M', label: 'Boys' },
  { key: 'F', label: 'Girls' },
]

function isPresetAmount(amount: number): boolean {
  return (PRESET_AMOUNTS as readonly number[]).includes(amount)
}

export function CrFundManager({
  students,
  extraFunds,
  totalSpent,
  loading,
  saving,
  error,
  onSaveChanges,
  onRefresh,
  onOpenExpenditureModal,
  onOpenAddFundsModal,
  onViewExpenditure,
}: CrFundManagerProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PaymentFilter>('ALL')
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('ALL')
  const [amountFilter, setAmountFilter] = useState<AmountFilter>('ALL')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [draftAmounts, setDraftAmounts] = useState<Map<string, number>>(() => new Map())
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [customOpenIds, setCustomOpenIds] = useState<Set<string>>(() => new Set())
  const [customInputs, setCustomInputs] = useState<Map<string, string>>(() => new Map())
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKey)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!savedNotice) return
    const id = window.setTimeout(() => setSavedNotice(null), 4000)
    return () => window.clearTimeout(id)
  }, [savedNotice])

  const getEffectiveAmount = (student: StudentRecord): number => {
    if (draftAmounts.has(student.student_id)) {
      return draftAmounts.get(student.student_id) ?? 0
    }
    return student.amount_paid
  }

  const setStudentAmount = (student: StudentRecord, nextAmountRaw: number) => {
    const nextAmount = Number.isFinite(nextAmountRaw) ? Math.max(0, Math.floor(nextAmountRaw)) : 0
    setDraftAmounts((prev) => {
      const next = new Map(prev)
      if (nextAmount === student.amount_paid) {
        next.delete(student.student_id)
      } else {
        next.set(student.student_id, nextAmount)
      }
      return next
    })
  }

  const stats = useMemo(() => {
    const total = students.length
    let paid = 0
    let collected = 0
    let boysTotal = 0
    let boysPaid = 0
    let girlsTotal = 0
    let girlsPaid = 0

    for (const student of students) {
      const amount = draftAmounts.has(student.student_id)
        ? (draftAmounts.get(student.student_id) ?? 0)
        : student.amount_paid
      const isPaid = amount > 0
      if (isPaid) {
        paid += 1
        collected += amount
      }
      if (student.gender === 'M') {
        boysTotal += 1
        if (isPaid) boysPaid += 1
      } else {
        girlsTotal += 1
        if (isPaid) girlsPaid += 1
      }
    }

    return {
      total,
      paid,
      unpaid: total - paid,
      collected,
      boysTotal,
      boysPaid,
      girlsTotal,
      girlsPaid,
    }
  }, [students, draftAmounts])

  const amountOptions = useMemo(() => {
    const counts = new Map<number, number>()
    for (const preset of PRESET_AMOUNTS) {
      counts.set(preset, 0)
    }
    for (const student of students) {
      const amount = draftAmounts.has(student.student_id)
        ? (draftAmounts.get(student.student_id) ?? 0)
        : student.amount_paid
      if (amount > 0) {
        counts.set(amount, (counts.get(amount) ?? 0) + 1)
      }
    }
    if (typeof amountFilter === 'number' && !counts.has(amountFilter)) {
      counts.set(amountFilter, 0)
    }

    const customAmounts = Array.from(counts.keys())
      .filter((amount) => !isPresetAmount(amount))
      .sort((a, b) => b - a)

    return [...PRESET_AMOUNTS, ...customAmounts].map((amount) => ({
      amount,
      count: counts.get(amount) ?? 0,
    }))
  }, [students, draftAmounts, amountFilter])

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((student) => {
      const amount = draftAmounts.has(student.student_id)
        ? (draftAmounts.get(student.student_id) ?? 0)
        : student.amount_paid
      const isPaid = amount > 0
      if (filter === 'PAID' && !isPaid) return false
      if (filter === 'UNPAID' && isPaid) return false
      if (genderFilter !== 'ALL' && student.gender !== genderFilter) return false
      if (typeof amountFilter === 'number' && amount !== amountFilter) return false
      if (!q) return true
      return (
        student.roll_no.toLowerCase().includes(q) ||
        student.student_id.toLowerCase().includes(q) ||
        (student.name ?? '').toLowerCase().includes(q)
      )
    })
  }, [students, filter, genderFilter, amountFilter, query, draftAmounts])

  const activeExtraFilterCount =
    (genderFilter !== 'ALL' ? 1 : 0) + (amountFilter !== 'ALL' ? 1 : 0)
  const hasAnyFilter =
    Boolean(query.trim()) || filter !== 'ALL' || activeExtraFilterCount > 0

  const handlePaymentFilterChange = (next: PaymentFilter) => {
    setFilter(next)
    if (next === 'UNPAID') {
      setAmountFilter('ALL')
    }
  }

  const handleAmountFilterChange = (next: AmountFilter) => {
    setAmountFilter(next)
    if (next !== 'ALL' && filter === 'UNPAID') {
      setFilter('PAID')
    }
  }

  const resetAllFilters = () => {
    setQuery('')
    setFilter('ALL')
    setGenderFilter('ALL')
    setAmountFilter('ALL')
  }

  const handleCardToggle = (student: StudentRecord) => {
    if (!isEditing || saving) return
    const currentAmount = getEffectiveAmount(student)
    if (expandedId !== student.student_id) {
      setExpandedId(student.student_id)
      // Default to 100 INR when selecting an unpaid student
      if (currentAmount === 0) {
        setStudentAmount(student, CONTRIBUTION_AMOUNT_INR)
      }
      return
    }
    // Tapping an already-expanded card closes it cleanly
    setExpandedId(null)
  }

  const handleCheckboxToggle = (student: StudentRecord) => {
    if (!isEditing || saving) return
    const currentAmount = getEffectiveAmount(student)
    if (currentAmount > 0) {
      setStudentAmount(student, 0)
      setCustomOpenIds((prev) => {
        const next = new Set(prev)
        next.delete(student.student_id)
        return next
      })
      if (expandedId === student.student_id) setExpandedId(null)
    } else {
      setStudentAmount(student, CONTRIBUTION_AMOUNT_INR)
      setExpandedId(student.student_id)
    }
  }

  const handleSelectPreset = (student: StudentRecord, amount: number) => {
    if (!isEditing || saving) return
    setStudentAmount(student, amount)
    setCustomOpenIds((prev) => {
      const next = new Set(prev)
      next.delete(student.student_id)
      return next
    })
  }

  const handleOpenCustom = (student: StudentRecord) => {
    if (!isEditing || saving) return
    const current = getEffectiveAmount(student)
    setCustomOpenIds((prev) => {
      const next = new Set(prev)
      next.add(student.student_id)
      return next
    })
    setCustomInputs((prev) => {
      const next = new Map(prev)
      next.set(student.student_id, current > 0 ? String(current) : '')
      return next
    })
  }

  const handleCustomInputChange = (student: StudentRecord, rawValue: string) => {
    if (!isEditing || saving) return
    const cleaned = rawValue.replace(/[^\d]/g, '')
    setCustomInputs((prev) => {
      const next = new Map(prev)
      next.set(student.student_id, cleaned)
      return next
    })
    const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 10)
    setStudentAmount(student, Number.isNaN(parsed) ? 0 : parsed)
  }

  const handleStartEditing = () => {
    setMenuOpen(false)
    setSavedNotice(null)
    setDraftAmounts(new Map())
    setExpandedId(null)
    setCustomOpenIds(new Set())
    setCustomInputs(new Map())
    setIsEditing(true)
  }

  const handleCancelEditing = () => {
    if (saving) return
    setDraftAmounts(new Map())
    setExpandedId(null)
    setCustomOpenIds(new Set())
    setCustomInputs(new Map())
    setIsEditing(false)
  }

  const handleSubmit = async () => {
    if (saving) return
    const updates: PaymentUpdate[] = Array.from(draftAmounts.entries()).map(
      ([student_id, amount_paid]) => ({
        student_id,
        has_paid: amount_paid > 0,
        amount_paid,
      }),
    )

    if (updates.length === 0) {
      setIsEditing(false)
      setExpandedId(null)
      setSavedNotice('List locked. No changes were made.')
      return
    }

    const ok = await onSaveChanges(updates)
    if (ok) {
      setDraftAmounts(new Map())
      setExpandedId(null)
      setCustomOpenIds(new Set())
      setCustomInputs(new Map())
      setIsEditing(false)
      setSavedNotice(
        `Updated ${updates.length} student${updates.length === 1 ? '' : 's'}! List is now locked.`,
      )
    }
  }

  const pendingCount = draftAmounts.size

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      aria-label="CR Fund Management Panel"
      className="mx-auto w-full max-w-5xl min-w-0"
    >
      <div className="glass-panel relative min-w-0 overflow-visible rounded-3xl border-amber-200/20 p-4 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent"
        />

        {/* Panel Heading + Three Dots Menu */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-amber-200 uppercase">
                <Crown className="h-3 w-3" />
                CR Exclusive • N230121
              </span>
              {isEditing ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/35 bg-cyan-400/12 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-cyan-200 uppercase">
                  <PencilLine className="h-3 w-3" />
                  Editing List
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>

            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Fund Management
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {isEditing
                ? 'Tap a name card to pick ₹100 (default), ₹40, ₹20, or Custom amount, then tap Submit.'
                : 'List is locked to prevent accidental changes. Tap the three dots (⋮) → Edit list to update.'}
            </p>
          </div>

          {/* Quick Expenditure (+) Button + Three Dots Menu */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenExpenditureModal}
              title="Add expenditure"
              aria-label="Add expenditure"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-300/14 text-amber-200 transition hover:border-amber-200/70 hover:bg-amber-300/24 hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/50 focus-visible:outline-none"
            >
              <Plus className="h-5 w-5 stroke-[2.4]" />
            </button>

            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="List options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-slate-200 transition hover:border-amber-200/45 hover:bg-white/[0.1] hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/50 focus-visible:outline-none"
              >
                <MoreVertical className="h-5 w-5" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#0b122b]/95 p-1.5 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl"
                  >
                    {!isEditing ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleStartEditing}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-amber-200 transition hover:bg-amber-300/12"
                      >
                        <PencilLine className="h-4 w-4" />
                        Edit list
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          handleCancelEditing()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]"
                      >
                        <Lock className="h-4 w-4 text-slate-400" />
                        Cancel &amp; lock
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onViewExpenditure()
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-200 transition hover:bg-rose-400/12"
                    >
                      <ReceiptText className="h-4 w-4" />
                      Expenditure
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenAddFundsModal()
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-emerald-200 transition hover:bg-emerald-400/12"
                    >
                      <HeartHandshake className="h-4 w-4" />
                      Add funds (Sponsor)
                    </button>

                    <div className="my-1 border-t border-white/[0.08]" />

                    <button
                      type="button"
                      role="menuitem"
                      disabled={loading || isEditing}
                      onClick={() => {
                        setMenuOpen(false)
                        onRefresh()
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <RefreshCw
                        className={`h-4 w-4 text-cyan-300 ${loading ? 'animate-spin' : ''}`}
                      />
                      Sync list
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Saved Success Notice */}
        <AnimatePresence>
          {savedNotice && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-300/35 bg-emerald-400/12 px-4 py-3 text-xs font-medium text-emerald-100 sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>{savedNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Summary Strip Including Remaining Funds & Boys/Girls Breakdown */}
        {(() => {
          const remaining = stats.collected + extraFunds - totalSpent
          return (
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-3">
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 sm:px-3.5 sm:py-3">
                <span className="text-[11px] font-medium text-slate-400">Paid</span>
                <p className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300 sm:text-xl">
                  {stats.paid}
                  <span className="ml-1 text-xs font-normal text-slate-400">/ {stats.total}</span>
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 sm:px-3.5 sm:py-3">
                <span className="text-[11px] font-medium text-slate-400">Still to give</span>
                <p className="font-mono-num mt-0.5 text-lg font-bold text-rose-300 sm:text-xl">
                  {stats.unpaid}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 sm:px-3.5 sm:py-3">
                <span className="text-[11px] font-medium text-slate-400">Collected</span>
                <p className="font-mono-num mt-0.5 text-lg font-bold text-amber-200 sm:text-xl">
                  {formatInr(stats.collected)}
                </p>
                {extraFunds > 0 && (
                  <p className="font-mono-num mt-0.5 text-[10px] text-emerald-300/90">
                    +{formatInr(extraFunds)} extra
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onViewExpenditure}
                className={`rounded-2xl border px-3 py-2.5 text-left transition hover:brightness-110 sm:px-3.5 sm:py-3 ${
                  remaining < 0
                    ? 'border-rose-400/35 bg-rose-500/12'
                    : 'border-cyan-300/25 bg-cyan-400/[0.06]'
                }`}
              >
                <span className="text-[11px] font-medium text-cyan-100/85">Remaining</span>
                <p
                  className={`font-mono-num mt-0.5 text-lg font-bold sm:text-xl ${
                    remaining < 0 ? 'text-rose-200' : 'text-cyan-200'
                  }`}
                >
                  {formatInr(remaining)}
                </p>
                {totalSpent > 0 && (
                  <p className="font-mono-num mt-0.5 text-[10px] text-rose-300/90">
                    −{formatInr(totalSpent)} spent
                  </p>
                )}
              </button>
              <div className="rounded-2xl border border-sky-300/20 bg-sky-400/[0.05] px-3 py-2.5 sm:px-3.5 sm:py-3">
                <span className="text-[11px] font-medium text-sky-200/80">Boys gave</span>
                <p className="font-mono-num mt-0.5 text-lg font-bold text-sky-200 sm:text-xl">
                  {stats.boysPaid}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    / {stats.boysTotal}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-pink-300/20 bg-pink-400/[0.05] px-3 py-2.5 sm:px-3.5 sm:py-3">
                <span className="text-[11px] font-medium text-pink-200/80">Girls gave</span>
                <p className="font-mono-num mt-0.5 text-lg font-bold text-pink-200 sm:text-xl">
                  {stats.girlsPaid}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    / {stats.girlsTotal}
                  </span>
                </p>
              </div>
            </div>
          )
        })()}

        {/* Search & Filter Controls (text-base on mobile prevents iOS/Android auto-zoom!) */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roll no, student ID, or name…"
                aria-label="Search students by roll number, student ID, or name"
                className="h-11 w-full rounded-xl border border-white/12 bg-slate-950/60 pr-9 pl-10 text-base text-white placeholder:text-slate-500 focus:border-amber-200/50 focus:ring-2 focus:ring-amber-300/25 focus:outline-none sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              aria-controls="cr-extra-filters"
              aria-label="Toggle gender and amount filters"
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-amber-300/40 focus-visible:outline-none sm:px-3.5 ${
                filtersOpen || activeExtraFilterCount > 0
                  ? 'border-amber-300/45 bg-amber-300/12 text-amber-200 hover:bg-amber-300/18'
                  : 'border-white/12 bg-slate-950/60 text-slate-200 hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filter</span>
              {activeExtraFilterCount > 0 && (
                <span className="font-mono-num flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-slate-950">
                  {activeExtraFilterCount}
                </span>
              )}
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter students by payment status"
            className="grid grid-cols-3 rounded-xl border border-white/10 bg-slate-950/60 p-1 sm:inline-flex"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.key
              const count =
                option.key === 'ALL'
                  ? stats.total
                  : option.key === 'PAID'
                    ? stats.paid
                    : stats.unpaid
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handlePaymentFilterChange(option.key)}
                  className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-3.5 ${
                    active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cr-filter-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-amber-300 to-yellow-200"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1.5">
                    {option.label}
                    <span
                      className={`font-mono-num text-[10px] ${
                        active ? 'text-slate-800' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Collapsible Gender & Money Paid Filter Panel */}
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              id="cr-extra-filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="mt-3 rounded-2xl border border-white/10 bg-slate-950/55 p-3.5 sm:p-4">
                <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  {/* Boys / Girls Filter */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      Girls / Boys
                    </p>
                    <div
                      role="group"
                      aria-label="Filter by boys or girls"
                      className="flex flex-wrap gap-1.5"
                    >
                      {GENDER_FILTER_OPTIONS.map((option) => {
                        const active = genderFilter === option.key
                        const count =
                          option.key === 'ALL'
                            ? stats.total
                            : option.key === 'M'
                              ? stats.boysTotal
                              : stats.girlsTotal
                        const activeClass =
                          option.key === 'M'
                            ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
                            : option.key === 'F'
                              ? 'border-pink-300/60 bg-pink-400/20 text-pink-100'
                              : 'border-amber-200/70 bg-amber-300/20 text-amber-100'
                        return (
                          <button
                            key={option.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setGenderFilter(option.key)}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                              active
                                ? activeClass
                                : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            {option.key === 'M' && (
                              <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                            )}
                            {option.key === 'F' && (
                              <span className="h-1.5 w-1.5 rounded-full bg-pink-300" />
                            )}
                            <span>{option.label}</span>
                            <span
                              className={`font-mono-num text-[10px] ${
                                active ? 'opacity-90' : 'text-slate-400'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Money Paid Filter */}
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      Money Paid
                    </p>
                    <div
                      role="group"
                      aria-label="Filter by money paid"
                      className="flex flex-wrap gap-1.5"
                    >
                      <button
                        type="button"
                        aria-pressed={amountFilter === 'ALL'}
                        onClick={() => handleAmountFilterChange('ALL')}
                        className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                          amountFilter === 'ALL'
                            ? 'border-amber-200/70 bg-amber-300/20 text-amber-100'
                            : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        Any amount
                      </button>

                      {amountOptions.map(({ amount, count }) => {
                        const active = amountFilter === amount
                        return (
                          <button
                            key={amount}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleAmountFilterChange(active ? 'ALL' : amount)}
                            className={`font-mono-num inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                              active
                                ? 'border-emerald-300/60 bg-emerald-400/20 text-emerald-100'
                                : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-emerald-300/35 hover:text-white'
                            }`}
                          >
                            <span>₹{amount}</span>
                            <span
                              className={`text-[10px] ${
                                active ? 'text-emerald-200' : 'text-slate-400'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {activeExtraFilterCount > 0 && (
                  <div className="mt-3 flex justify-end border-t border-white/[0.07] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGenderFilter('ALL')
                        setAmountFilter('ALL')
                      }}
                      className="text-xs font-semibold text-amber-200 underline underline-offset-4 transition hover:text-amber-100"
                    >
                      Clear gender &amp; amount filters
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Extra Filter Chips (when panel is collapsed) & Filtered Count */}
        {students.length > 0 && (hasAnyFilter || (!filtersOpen && activeExtraFilterCount > 0)) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>
                Showing{' '}
                <strong className="font-mono-num text-slate-200">{filteredStudents.length}</strong>{' '}
                of <strong className="font-mono-num text-slate-200">{stats.total}</strong>
              </span>

              {!filtersOpen && genderFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setGenderFilter('ALL')}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition hover:brightness-110 ${
                    genderFilter === 'M'
                      ? 'border-sky-300/35 bg-sky-400/12 text-sky-200'
                      : 'border-pink-300/35 bg-pink-400/12 text-pink-200'
                  }`}
                >
                  {genderFilter === 'M' ? 'Boys' : 'Girls'}
                  <X className="h-3 w-3" />
                </button>
              )}

              {!filtersOpen && typeof amountFilter === 'number' && (
                <button
                  type="button"
                  onClick={() => setAmountFilter('ALL')}
                  className="font-mono-num inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-200 transition hover:brightness-110"
                >
                  ₹{amountFilter} paid
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-semibold text-amber-200/90 transition hover:text-amber-100"
              >
                Reset all
              </button>
            )}
          </div>
        )}

        {/* Inline Error Toast */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-xs text-rose-100 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Student Checklist */}
        <div className="mt-5">
          {loading && students.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] py-14 text-slate-300">
              <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
              <p className="text-sm">Loading class roster…</p>
            </div>
          ) : students.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-12 text-center">
              <p className="font-display text-base font-semibold text-white">
                No students found in the database yet
              </p>
              <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
                Run <code className="font-mono text-amber-200">supabase/seed.sql</code> in Supabase
                SQL Editor to load the class roster.
              </p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-300">
                {query.trim()
                  ? `No classmates match “${query.trim()}” with the active filters.`
                  : 'No classmates match the selected filters.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-3 text-xs font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2" role="list">
              {filteredStudents.map((student) => {
                const amount = getEffectiveAmount(student)
                const paid = amount > 0
                const isModified = draftAmounts.has(student.student_id)
                const isExpanded = isEditing && expandedId === student.student_id
                const isCustomOpen =
                  customOpenIds.has(student.student_id) || (paid && !isPresetAmount(amount))

                return (
                  <li
                    key={student.student_id}
                    className={`min-w-0 overflow-hidden rounded-2xl border transition ${
                      isModified
                        ? 'border-amber-300/60 bg-amber-300/[0.09] shadow-[0_0_24px_-12px_rgba(245,208,122,0.5)]'
                        : paid
                          ? 'border-emerald-300/35 bg-emerald-400/[0.08] shadow-[0_0_24px_-12px_rgba(52,211,153,0.4)]'
                          : 'border-white/[0.09] bg-white/[0.03]'
                    } ${!isEditing ? 'opacity-90' : ''}`}
                  >
                    {/* Main Card Row */}
                    <div
                      className={`flex min-h-[68px] w-full items-center justify-between gap-2.5 p-3 sm:gap-3 sm:p-4 ${
                        isEditing ? 'cursor-pointer hover:bg-white/[0.03]' : 'cursor-default'
                      }`}
                      onClick={() => handleCardToggle(student)}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                        {/* Roll Number Pill */}
                        <span
                          className={`font-mono-num flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-bold sm:w-11 ${
                            paid
                              ? 'border-emerald-300/40 bg-emerald-400/15 text-emerald-200'
                              : 'border-white/12 bg-slate-900/70 text-slate-200'
                          }`}
                        >
                          {student.roll_no}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num text-sm font-bold text-white">
                              {student.student_id}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                paid
                                  ? 'bg-emerald-400/15 text-emerald-200'
                                  : 'bg-slate-700/60 text-slate-300'
                              }`}
                            >
                              {paid ? `₹${amount} Paid` : 'Unpaid'}
                            </span>
                            {isModified && (
                              <span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-200 uppercase">
                                Unsaved
                              </span>
                            )}
                          </div>
                          {student.name && (
                            <p className="mt-0.5 truncate text-xs text-slate-400">{student.name}</p>
                          )}
                        </div>
                      </div>

                      {/* Checkbox Toggle Button */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={paid}
                        aria-label={`Toggle payment for ${student.student_id}`}
                        disabled={!isEditing || saving}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCheckboxToggle(student)
                        }}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none ${
                          paid
                            ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_16px_-2px_rgba(52,211,153,0.65)]'
                            : isEditing
                              ? 'border-slate-500 bg-slate-900/70 text-transparent hover:border-amber-200/70'
                              : 'border-slate-600/70 bg-slate-900/50 text-slate-500'
                        }`}
                      >
                        {paid ? (
                          <Check className="h-4 w-4 stroke-[3]" />
                        ) : !isEditing ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <Check className="h-4 w-4 stroke-[3]" />
                        )}
                      </button>
                    </div>

                    {/* Inline Amount Picker (100 / 40 / 20 / Custom) in Edit Mode */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-white/[0.08] bg-slate-950/45 px-3 py-3 sm:px-4">
                            <p className="mb-2 text-[11px] font-medium text-slate-300">
                              Select amount given:
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {PRESET_AMOUNTS.map((preset) => {
                                const selected = amount === preset && !customOpenIds.has(student.student_id)
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleSelectPreset(student, preset)}
                                    className={`font-mono-num min-h-9 rounded-xl border px-3 text-xs font-bold transition ${
                                      selected
                                        ? 'border-amber-200 bg-amber-300 text-slate-950 shadow-[0_0_16px_-4px_rgba(245,208,122,0.6)]'
                                        : 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-amber-200/50 hover:bg-white/[0.1]'
                                    }`}
                                  >
                                    ₹{preset}
                                  </button>
                                )
                              })}

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleOpenCustom(student)}
                                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                                  isCustomOpen
                                    ? 'border-cyan-300 bg-cyan-300/20 text-cyan-100'
                                    : 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-cyan-300/50 hover:bg-white/[0.1]'
                                }`}
                              >
                                Custom
                              </button>

                              {paid && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => {
                                    setStudentAmount(student, 0)
                                    setCustomOpenIds((prev) => {
                                      const next = new Set(prev)
                                      next.delete(student.student_id)
                                      return next
                                    })
                                  }}
                                  className="min-h-9 rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20"
                                >
                                  Clear
                                </button>
                              )}
                            </div>

                            {isCustomOpen && (
                              <div className="mt-2.5 flex items-center gap-2">
                                <span className="text-sm font-semibold text-amber-200">₹</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  value={
                                    customInputs.has(student.student_id)
                                      ? (customInputs.get(student.student_id) ?? '')
                                      : amount > 0
                                        ? String(amount)
                                        : ''
                                  }
                                  onChange={(e) => handleCustomInputChange(student, e.target.value)}
                                  placeholder="Enter amount"
                                  aria-label={`Custom amount for ${student.student_id}`}
                                  autoFocus
                                  className="font-mono-num h-10 w-36 rounded-xl border border-cyan-300/40 bg-slate-900/90 px-3 text-base font-semibold text-white placeholder:text-slate-500 focus:border-amber-300 focus:ring-2 focus:ring-amber-300/30 focus:outline-none sm:text-sm"
                                />
                                <span className="text-xs text-slate-400">INR</span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Bottom Submit / Lock Footer */}
        <AnimatePresence mode="wait">
          {isEditing ? (
            <motion.div
              key="submit-bar"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="sticky bottom-3 z-20 mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200/35 bg-[#091029]/95 p-4 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="text-xs sm:text-sm">
                <p className="font-semibold text-white">
                  {pendingCount === 0
                    ? 'No changes selected yet'
                    : `${pendingCount} unsaved change${pendingCount === 1 ? '' : 's'}`}
                </p>
                <p className="text-[11px] text-slate-400">
                  Submitting saves to Supabase and locks the list again.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelEditing}
                  disabled={saving}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1] disabled:opacity-50 sm:flex-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={saving}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-200 px-5 text-sm font-bold text-slate-950 shadow-[0_10px_28px_-8px_rgba(245,208,122,0.55)] transition hover:brightness-105 disabled:opacity-60 sm:flex-none"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Updates
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="locked-bar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-200/80" />
                List is locked. To check/uncheck or change amounts, tap{' '}
                <strong className="font-semibold text-slate-200">⋮ → Edit list</strong> above.
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}
