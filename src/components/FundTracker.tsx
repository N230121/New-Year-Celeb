import { motion } from 'framer-motion'
import { IndianRupee, LockKeyhole, RefreshCw, TrendingUp, Users } from 'lucide-react'
import { formatInr } from '../lib/auth'
import { CONTRIBUTION_AMOUNT_INR } from '../lib/constants'
import type { FundSummary } from '../types/app'

interface FundTrackerProps {
  summary: FundSummary | null
  loading: boolean
  error: string | null
  onRefresh?: () => void
  isCr?: boolean
}

export function FundTracker({
  summary,
  loading,
  error,
  onRefresh,
  isCr = false,
}: FundTrackerProps) {
  const totalStudents = summary?.total_students ?? 0
  const paidCount = summary?.paid_count ?? 0
  const totalCollected = summary?.total_collected ?? paidCount * CONTRIBUTION_AMOUNT_INR
  const targetAmount = totalStudents * CONTRIBUTION_AMOUNT_INR
  const percentage =
    totalStudents > 0 ? Math.min(100, Math.round((paidCount / totalStudents) * 100)) : 0

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      aria-label="Celebration Fund Tracker"
      className="mx-auto w-full max-w-5xl"
    >
      <div className="glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full bg-amber-300/10 blur-[80px]"
        />

        {/* Header Row */}
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-amber-200/85 uppercase">
              <TrendingUp className="h-3.5 w-3.5" />
              Class Fund Tracker
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {loading && !summary ? (
                <span className="text-slate-400">Loading total…</span>
              ) : (
                <>
                  <span className="text-champagne-gradient font-mono-num">
                    {formatInr(totalCollected)}
                  </span>{' '}
                  <span className="text-lg font-medium text-slate-300 sm:text-xl">collected</span>
                </>
              )}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              ₹{CONTRIBUTION_AMOUNT_INR} per student contribution for Photo Shoot, Cake &amp; FC
              Dinner.
            </p>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 transition hover:border-amber-200/35 hover:bg-white/[0.08] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-100 sm:text-sm"
          >
            {error}
          </div>
        )}

        {/* Animated Progress Bar */}
        <div className="relative mt-6">
          <div className="mb-2 flex items-end justify-between gap-2 text-xs sm:text-sm">
            <span className="font-medium text-slate-200">
              <span className="font-mono-num font-bold text-amber-200">{paidCount}</span> of{' '}
              <span className="font-mono-num font-semibold text-white">{totalStudents}</span>{' '}
              students paid
            </span>
            <span className="font-mono-num font-semibold text-cyan-200">{percentage}%</span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fund collection progress"
            className="h-3.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950/75 p-0.5 sm:h-4"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              className="relative h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-cyan-300 shadow-[0_0_20px_rgba(245,208,122,0.45)]"
            >
              <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.4)_50%,transparent_75%)] opacity-60" />
            </motion.div>
          </div>
        </div>

        {/* Aggregate Stat Tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <Users className="h-3.5 w-3.5 text-cyan-300" />
              Class Size
            </div>
            <p className="font-mono-num mt-1 text-lg font-bold text-white sm:text-2xl">
              {totalStudents}
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <IndianRupee className="h-3.5 w-3.5 text-amber-300" />
              Goal Amount
            </div>
            <p className="font-mono-num mt-1 text-lg font-bold text-white sm:text-2xl">
              {formatInr(targetAmount)}
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
              Paid Count
            </div>
            <p className="font-mono-num mt-1 text-lg font-bold text-emerald-300 sm:text-2xl">
              {paidCount}
            </p>
          </div>
        </div>

        {/* Strict Privacy Notice for Regular Students */}
        {!isCr && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-cyan-300/15 bg-cyan-400/[0.05] px-3.5 py-2.5 text-xs text-slate-300/90 sm:items-center">
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300 sm:mt-0" />
            <span>
              Privacy protected: Only the aggregate total is shared with classmates. Individual
              payment statuses are accessible solely to the Class Representative.
            </span>
          </div>
        )}
      </div>
    </motion.section>
  )
}
