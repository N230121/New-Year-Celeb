import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, HeartHandshake, Loader2, ReceiptText, X } from 'lucide-react'
import { formatInr } from '../lib/auth'
import type { FundTransactionType } from '../types/app'

interface FundTransactionModalProps {
  mode: FundTransactionType
  currentRemaining: number
  saving: boolean
  error: string | null
  onClose: () => void
  onSubmit: (payload: {
    entry_type: FundTransactionType
    title: string
    amount: number
  }) => Promise<boolean>
}

export function FundTransactionModal({
  mode,
  currentRemaining,
  saving,
  error,
  onClose,
  onSubmit,
}: FundTransactionModalProps) {
  const [title, setTitle] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const isExpense = mode === 'EXPENSE'

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const parsedAmount = amountInput === '' ? 0 : Number.parseInt(amountInput, 10)
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0
  const projectedRemaining = isExpense
    ? currentRemaining - (validAmount ? parsedAmount : 0)
    : currentRemaining + (validAmount ? parsedAmount : 0)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanTitle = title.trim()

    if (!cleanTitle) {
      setValidationError(
        isExpense
          ? 'Please enter what the money was expended for.'
          : 'Please enter the sponsor name or source of funds.',
      )
      return
    }
    if (!validAmount) {
      setValidationError('Please enter a valid amount greater than ₹0.')
      return
    }

    setValidationError(null)
    const ok = await onSubmit({
      entry_type: mode,
      title: cleanTitle,
      amount: parsedAmount,
    })
    if (ok) {
      onClose()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030612]/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fund-tx-modal-title"
      onClick={() => {
        if (!saving) onClose()
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className={`glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.9)] sm:p-7 ${
          isExpense ? 'border-rose-300/25' : 'border-emerald-300/25'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
            isExpense ? 'via-rose-300/80' : 'via-emerald-300/80'
          }`}
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                isExpense
                  ? 'border-rose-300/35 bg-rose-400/12 text-rose-200'
                  : 'border-emerald-300/35 bg-emerald-400/12 text-emerald-200'
              }`}
            >
              {isExpense ? (
                <ReceiptText className="h-5 w-5" />
              ) : (
                <HeartHandshake className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2
                id="fund-tx-modal-title"
                className="font-display text-xl font-bold text-white"
              >
                {isExpense ? 'Add Expenditure' : 'Add Funds / Sponsor'}
              </h2>
              <p className="text-xs text-slate-400">
                {isExpense
                  ? 'Log where class funds were spent.'
                  : 'Add own or sponsored money to the class fund.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="fund-tx-title"
              className="mb-1.5 block text-xs font-semibold text-slate-200"
            >
              {isExpense ? 'What expended for?' : 'Sponsored by / Source'}
            </label>
            <input
              id="fund-tx-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              autoFocus
              disabled={saving}
              placeholder={
                isExpense
                  ? 'e.g. Cake, candles, balloons, dinner at FC'
                  : 'e.g. Own funds, Rahul sponsor, faculty gift'
              }
              className="h-11 w-full rounded-xl border border-white/14 bg-slate-950/70 px-3.5 text-base text-white placeholder:text-slate-500 focus:border-amber-200/55 focus:ring-2 focus:ring-amber-300/25 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="fund-tx-amount"
              className="mb-1.5 block text-xs font-semibold text-slate-200"
            >
              {isExpense ? 'Money spent (₹)' : 'Amount added (₹)'}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-bold text-amber-200">
                ₹
              </span>
              <input
                id="fund-tx-amount"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                disabled={saving}
                placeholder="Enter amount"
                className="font-mono-num h-11 w-full rounded-xl border border-white/14 bg-slate-950/70 pr-12 pl-8 text-base font-semibold text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:border-amber-200/55 focus:ring-2 focus:ring-amber-300/25 focus:outline-none sm:text-sm"
              />
              <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                INR
              </span>
            </div>
          </div>

          {/* Live Balance Preview */}
          <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs">
            <span className="text-slate-400">
              {validAmount ? 'Remaining after submit' : 'Current remaining'}
            </span>
            <span
              className={`font-mono-num text-sm font-bold ${
                projectedRemaining < 0
                  ? 'text-rose-300'
                  : isExpense
                    ? 'text-amber-200'
                    : 'text-emerald-300'
              }`}
            >
              {formatInr(validAmount ? projectedRemaining : currentRemaining)}
            </span>
          </div>

          {(validationError || error) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{validationError ?? error}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-slate-950 transition hover:brightness-105 disabled:opacity-60 ${
                isExpense
                  ? 'bg-gradient-to-r from-amber-300 via-orange-200 to-rose-300 shadow-[0_10px_28px_-8px_rgba(251,113,133,0.45)]'
                  : 'bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-200 shadow-[0_10px_28px_-8px_rgba(52,211,153,0.45)]'
              }`}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                'Submit'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
