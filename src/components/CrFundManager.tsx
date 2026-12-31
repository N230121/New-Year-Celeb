import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Check,
  Crown,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { formatInr } from '../lib/auth'
import { CONTRIBUTION_AMOUNT_INR } from '../lib/constants'
import type { PaymentFilter, StudentRecord } from '../types/app'

interface CrFundManagerProps {
  students: StudentRecord[]
  loading: boolean
  error: string | null
  savingIds: Set<string>
  onTogglePaid: (student: StudentRecord) => Promise<void>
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
  error,
  savingIds,
  onTogglePaid,
  onRefresh,
}: CrFundManagerProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PaymentFilter>('ALL')

  const stats = useMemo(() => {
    const total = students.length
    const paid = students.filter((s) => s.has_paid).length
    const unpaid = total - paid
    return {
      total,
      paid,
      unpaid,
      collected: paid * CONTRIBUTION_AMOUNT_INR,
      remaining: unpaid * CONTRIBUTION_AMOUNT_INR,
    }
  }, [students])

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((student) => {
      if (filter === 'PAID' && !student.has_paid) return false
      if (filter === 'UNPAID' && student.has_paid) return false
      if (!q) return true
      return (
        student.roll_no.toLowerCase().includes(q) ||
        student.student_id.toLowerCase().includes(q) ||
        (student.name ?? '').toLowerCase().includes(q)
      )
    })
  }, [students, filter, query])

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
      aria-label="CR Fund Management Panel"
      className="mx-auto w-full max-w-5xl"
    >
      <div className="glass-panel relative overflow-hidden rounded-3xl border-amber-200/20 p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent"
        />

        {/* Panel Heading */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-amber-200 uppercase">
              <Crown className="h-3 w-3" />
              CR Exclusive • N230121
            </div>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Fund Management
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Tap any student card to toggle their ₹{CONTRIBUTION_AMOUNT_INR} payment status. Changes
              save instantly to Supabase.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 text-xs font-medium text-slate-200 transition hover:border-amber-200/40 hover:bg-white/[0.09] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync List
          </button>
        </div>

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
                Seed the <code className="font-mono text-amber-200">students</code> table in
                Supabase using <code className="font-mono text-amber-200">supabase/seed.example.sql</code>{' '}
                or <code className="font-mono text-amber-200">scripts/generate-seed.mjs</code>.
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
                const isSaving = savingIds.has(student.student_id)
                const paid = student.has_paid

                return (
                  <li key={student.student_id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={paid}
                      disabled={isSaving}
                      onClick={() => void onTogglePaid(student)}
                      className={`group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none disabled:opacity-75 sm:p-4 ${
                        paid
                          ? 'border-emerald-300/35 bg-emerald-400/[0.08] shadow-[0_0_24px_-12px_rgba(52,211,153,0.45)] hover:border-emerald-300/55'
                          : 'border-white/[0.09] bg-white/[0.03] hover:border-amber-200/35 hover:bg-white/[0.06]'
                      }`}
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
                          <div className="flex items-center gap-2">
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
                          </div>
                          {student.name && (
                            <p className="mt-0.5 truncate text-xs text-slate-400">{student.name}</p>
                          )}
                        </div>
                      </div>

                      {/* Touch-friendly Animated Checkbox */}
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                          paid
                            ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_16px_-2px_rgba(52,211,153,0.7)]'
                            : 'border-slate-500 bg-slate-900/70 text-transparent group-hover:border-amber-200/70'
                        }`}
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-200" />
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
      </div>
    </motion.section>
  )
}
