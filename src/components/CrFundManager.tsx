import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  Lock,
  MoreVertical,
  PencilLine,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react'
import { formatInr } from '../lib/auth'
import { CONTRIBUTION_AMOUNT_INR } from '../lib/constants'
import type { PaymentFilter, StudentRecord } from '../types/app'

export interface PaymentUpdate {
  student_id: string
  has_paid: boolean
}

interface CrFundManagerProps {
  students: StudentRecord[]
  loading: boolean
  saving: boolean
  error: string | null
  onSaveChanges: (updates: PaymentUpdate[]) => Promise<boolean>
  onRefresh: () => void
}

const FILTER_OPTIONS: { key: PaymentFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'UNPAID', label: 'Unpaid' },
]

export function CrFundManager({
  students,
  loading,
  saving,
  error,
  onSaveChanges,
  onRefresh,
}: CrFundManagerProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PaymentFilter>('ALL')
  const [isEditing, setIsEditing] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [draftChanges, setDraftChanges] = useState<Map<string, boolean>>(() => new Map())
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const menuRef = useRef<HTMLDivElement | null>(null)

  // Close three-dots menu when clicking outside or pressing Escape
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

  // Clear saved banner after 4 seconds
  useEffect(() => {
    if (!savedNotice) return
    const id = window.setTimeout(() => setSavedNotice(null), 4000)
    return () => window.clearTimeout(id)
  }, [savedNotice])

  const getEffectivePaid = (student: StudentRecord): boolean => {
    return draftChanges.has(student.student_id)
      ? (draftChanges.get(student.student_id) ?? student.has_paid)
      : student.has_paid
  }

  const stats = useMemo(() => {
    const total = students.length
    let paid = 0
    for (const student of students) {
      const val = draftChanges.has(student.student_id)
        ? (draftChanges.get(student.student_id) ?? student.has_paid)
        : student.has_paid
      if (val) paid += 1
    }
    const unpaid = total - paid
    return {
      total,
      paid,
      unpaid,
      collected: paid * CONTRIBUTION_AMOUNT_INR,
      remaining: unpaid * CONTRIBUTION_AMOUNT_INR,
    }
  }, [students, draftChanges])

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((student) => {
      const effectivePaid = draftChanges.has(student.student_id)
        ? (draftChanges.get(student.student_id) ?? student.has_paid)
        : student.has_paid
      if (filter === 'PAID' && !effectivePaid) return false
      if (filter === 'UNPAID' && effectivePaid) return false
      if (!q) return true
      return (
        student.roll_no.toLowerCase().includes(q) ||
        student.student_id.toLowerCase().includes(q) ||
        (student.name ?? '').toLowerCase().includes(q)
      )
    })
  }, [students, filter, query, draftChanges])

  const handleToggleDraft = (student: StudentRecord) => {
    if (!isEditing || saving) return
    const currentEffective = getEffectivePaid(student)
    const nextValue = !currentEffective
    setDraftChanges((prev) => {
      const next = new Map(prev)
      if (nextValue === student.has_paid) {
        next.delete(student.student_id)
      } else {
        next.set(student.student_id, nextValue)
      }
      return next
    })
  }

  const handleStartEditing = () => {
    setMenuOpen(false)
    setSavedNotice(null)
    setDraftChanges(new Map())
    setIsEditing(true)
  }

  const handleCancelEditing = () => {
    if (saving) return
    setDraftChanges(new Map())
    setIsEditing(false)
  }

  const handleSubmit = async () => {
    if (saving) return
    const updates: PaymentUpdate[] = Array.from(draftChanges.entries()).map(
      ([student_id, has_paid]) => ({ student_id, has_paid }),
    )

    if (updates.length === 0) {
      setIsEditing(false)
      setSavedNotice('List locked. No changes were made.')
      return
    }

    const ok = await onSaveChanges(updates)
    if (ok) {
      setDraftChanges(new Map())
      setIsEditing(false)
      setSavedNotice(
        `Updated ${updates.length} student${updates.length === 1 ? '' : 's'}! List is now locked.`,
      )
    }
  }

  const pendingCount = draftChanges.size

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      aria-label="CR Fund Management Panel"
      className="mx-auto w-full max-w-5xl"
    >
      <div className="glass-panel relative overflow-visible rounded-3xl border-amber-200/20 p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent"
        />

        {/* Panel Heading + Three Dots Menu */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-amber-200 uppercase">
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
                ? `Tap classmates to toggle their ₹${CONTRIBUTION_AMOUNT_INR} payment, then tap Submit at the bottom.`
                : 'List is locked to prevent accidental changes. Tap the three dots (⋮) → Edit list to update.'}
            </p>
          </div>

          {/* Three Dots Dropdown Menu */}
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
                  className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#0b122b]/95 p-1.5 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl"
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
                    disabled={loading || isEditing}
                    onClick={() => {
                      setMenuOpen(false)
                      onRefresh()
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RefreshCw className={`h-4 w-4 text-cyan-300 ${loading ? 'animate-spin' : ''}`} />
                    Sync list
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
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

        {/* Quick Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
            <span className="text-[11px] font-medium text-slate-400">Paid</span>
            <p className="font-mono-num mt-0.5 text-xl font-bold text-emerald-300">
              {stats.paid}
              <span className="ml-1 text-xs font-normal text-slate-400">/ {stats.total}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
            <span className="text-[11px] font-medium text-slate-400">Unpaid</span>
            <p className="font-mono-num mt-0.5 text-xl font-bold text-rose-300">{stats.unpaid}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
            <span className="text-[11px] font-medium text-slate-400">Collected</span>
            <p className="font-mono-num mt-0.5 text-xl font-bold text-amber-200">
              {formatInr(stats.collected)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
            <span className="text-[11px] font-medium text-slate-400">Remaining</span>
            <p className="font-mono-num mt-0.5 text-xl font-bold text-slate-200">
              {formatInr(stats.remaining)}
            </p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roll no, student ID, or name…"
              aria-label="Search students by roll number, student ID, or name"
              className="h-11 w-full rounded-xl border border-white/12 bg-slate-950/60 pr-9 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-amber-200/50 focus:ring-2 focus:ring-amber-300/25 focus:outline-none"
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
                  onClick={() => setFilter(option.key)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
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
                No classmates match &ldquo;{query}&rdquo; in {filter.toLowerCase()} view.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setFilter('ALL')
                }}
                className="mt-3 text-xs font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2" role="list">
              {filteredStudents.map((student) => {
                const paid = getEffectivePaid(student)
                const isModified = draftChanges.has(student.student_id)

                return (
                  <li key={student.student_id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={paid}
                      aria-disabled={!isEditing || saving}
                      disabled={!isEditing || saving}
                      onClick={() => handleToggleDraft(student)}
                      className={`group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none sm:p-4 ${
                        isEditing ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                      } ${
                        isModified
                          ? 'border-amber-300/60 bg-amber-300/[0.09] shadow-[0_0_24px_-12px_rgba(245,208,122,0.5)]'
                          : paid
                            ? 'border-emerald-300/35 bg-emerald-400/[0.08] shadow-[0_0_24px_-12px_rgba(52,211,153,0.4)]'
                            : 'border-white/[0.09] bg-white/[0.03]'
                      } ${
                        isEditing && !isModified && !paid
                          ? 'hover:border-amber-200/35 hover:bg-white/[0.06]'
                          : ''
                      } ${!isEditing ? 'opacity-90' : ''}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {/* Roll Number Pill */}
                        <span
                          className={`font-mono-num flex h-10 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-bold ${
                            paid
                              ? 'border-emerald-300/40 bg-emerald-400/15 text-emerald-200'
                              : 'border-white/12 bg-slate-900/70 text-slate-200'
                          }`}
                        >
                          {student.roll_no}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num truncate text-sm font-bold text-white">
                              {student.student_id}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                paid
                                  ? 'bg-emerald-400/15 text-emerald-200'
                                  : 'bg-slate-700/60 text-slate-300'
                              }`}
                            >
                              {paid ? `₹${CONTRIBUTION_AMOUNT_INR} Paid` : 'Unpaid'}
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

                      {/* Checkbox (Locked vs Interactive) */}
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                          paid
                            ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_16px_-2px_rgba(52,211,153,0.65)]'
                            : isEditing
                              ? 'border-slate-500 bg-slate-900/70 text-transparent group-hover:border-amber-200/70'
                              : 'border-slate-600/70 bg-slate-900/50 text-slate-500'
                        }`}
                      >
                        {paid ? (
                          <Check className="h-4 w-4 stroke-[3]" />
                        ) : !isEditing ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <Check className="h-4 w-4 stroke-[3]" />
                        )}
                      </span>
                    </button>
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
                List is locked. To check or uncheck students, tap{' '}
                <strong className="font-semibold text-slate-200">⋮ → Edit list</strong> above.
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}
