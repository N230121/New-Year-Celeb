import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Crown,
  HeartHandshake,
  Loader2,
  Plus,
  ReceiptText,
  Trash2,
} from 'lucide-react'
import { formatInr } from '../lib/auth'
import type { FundTransaction, FundTransactionType } from '../types/app'

interface FundLedgerSectionProps {
  transactions: FundTransaction[]
  collectedFromStudents: number
  extraFunds: number
  totalSpent: number
  remainingFunds: number
  loading: boolean
  saving: boolean
  error: string | null
  onOpenModal: (mode: FundTransactionType) => void
  onDelete: (id: string) => Promise<boolean>
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function FundLedgerSection({
  transactions,
  collectedFromStudents,
  extraFunds,
  totalSpent,
  remainingFunds,
  loading,
  saving,
  error,
  onOpenModal,
  onDelete,
}: FundLedgerSectionProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id)
    try {
      const ok = await onDelete(id)
      if (ok) setConfirmDeleteId(null)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <motion.section
      id="expenditure"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      aria-label="CR Expenditure and Extra Funds"
      className="mx-auto w-full max-w-5xl min-w-0 scroll-mt-40"
    >
      <div className="glass-panel relative min-w-0 overflow-hidden rounded-3xl border-amber-200/20 p-4 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-rose-300/65 to-transparent"
        />

        {/* Header + Action Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-amber-200 uppercase">
                <Crown className="h-3 w-3" />
                CR Exclusive • N230121
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/30 bg-rose-400/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-rose-200 uppercase">
                <ReceiptText className="h-3 w-3" />
                Private Ledger
              </span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Expenditure
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
              Only CR can view and edit expenses or add own/sponsored funds. Remaining balance is calculated automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('FUND')}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-300/35 bg-emerald-400/12 px-3.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-400/20 disabled:opacity-50"
            >
              <HeartHandshake className="h-4 w-4 text-emerald-300" />
              Add Funds
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('EXPENSE')}
              disabled={saving}
              aria-label="Add expenditure"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-orange-200 to-rose-300 px-3.5 text-xs font-bold text-slate-950 shadow-[0_8px_22px_-8px_rgba(251,113,133,0.5)] transition hover:brightness-105 disabled:opacity-50"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Expenditure
            </button>
          </div>
        </div>

        {/* Balance Formula Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 sm:px-3.5 sm:py-3">
            <span className="text-[11px] font-medium text-slate-400">Collected</span>
            <p className="font-mono-num mt-0.5 text-lg font-bold text-amber-200 sm:text-xl">
              {formatInr(collectedFromStudents)}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.05] px-3 py-2.5 sm:px-3.5 sm:py-3">
            <span className="text-[11px] font-medium text-emerald-200/80">+ Extra / Sponsor</span>
            <p className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300 sm:text-xl">
              {formatInr(extraFunds)}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] px-3 py-2.5 sm:px-3.5 sm:py-3">
            <span className="text-[11px] font-medium text-rose-200/80">− Spent</span>
            <p className="font-mono-num mt-0.5 text-lg font-bold text-rose-300 sm:text-xl">
              {formatInr(totalSpent)}
            </p>
          </div>
          <div
            className={`rounded-2xl border px-3 py-2.5 sm:px-3.5 sm:py-3 ${
              remainingFunds < 0
                ? 'border-rose-400/40 bg-rose-500/12'
                : 'border-cyan-300/30 bg-cyan-400/[0.07]'
            }`}
          >
            <span className="text-[11px] font-medium text-slate-200">= Remaining</span>
            <p
              className={`font-mono-num mt-0.5 text-lg font-bold sm:text-xl ${
                remainingFunds < 0 ? 'text-rose-200' : 'text-cyan-200'
              }`}
            >
              {formatInr(remainingFunds)}
            </p>
          </div>
        </div>

        {/* Inline Error */}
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

        {/* Transactions List */}
        <div className="mt-5">
          {loading && transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] py-10 text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-amber-300" />
              <p className="text-xs sm:text-sm">Loading fund ledger…</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-9 text-center">
              <p className="text-sm font-medium text-slate-200">
                No expenditures or extra funds logged yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tap <strong className="text-amber-200">+ Expenditure</strong> to record spending or{' '}
                <strong className="text-emerald-200">Add Funds</strong> for own/sponsored money.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5" role="list">
              {transactions.map((tx) => {
                const isExpense = tx.entry_type === 'EXPENSE'
                const isConfirming = confirmDeleteId === tx.id
                const isDeleting = deletingId === tx.id

                return (
                  <li
                    key={tx.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition sm:flex-nowrap sm:px-4 ${
                      isExpense
                        ? 'border-rose-300/20 bg-rose-400/[0.04]'
                        : 'border-emerald-300/20 bg-emerald-400/[0.04]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                          isExpense
                            ? 'border-rose-300/30 bg-rose-400/12 text-rose-200'
                            : 'border-emerald-300/30 bg-emerald-400/12 text-emerald-200'
                        }`}
                      >
                        {isExpense ? (
                          <ReceiptText className="h-4 w-4" />
                        ) : (
                          <HeartHandshake className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{tx.title}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              isExpense
                                ? 'bg-rose-400/15 text-rose-200'
                                : 'bg-emerald-400/15 text-emerald-200'
                            }`}
                          >
                            {isExpense ? 'Spent' : 'Sponsored / Added'}
                          </span>
                          <span>{formatTimestamp(tx.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`font-mono-num text-sm font-bold sm:text-base ${
                          isExpense ? 'text-rose-200' : 'text-emerald-200'
                        }`}
                      >
                        {isExpense ? '−' : '+'}
                        {formatInr(tx.amount)}
                      </span>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleConfirmDelete(tx.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-300/50 bg-rose-500/25 px-2.5 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/35 disabled:opacity-50"
                          >
                            {isDeleting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Delete'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex h-8 items-center rounded-lg border border-white/12 bg-white/[0.05] px-2 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.1]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tx.id)}
                          aria-label={`Delete ${tx.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-rose-300/40 hover:bg-rose-400/12 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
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
