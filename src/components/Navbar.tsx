import { Clock, Crown, LogOut, ShieldCheck, Sparkles, Users, Wallet } from 'lucide-react'
import { formatInr } from '../lib/auth'
import { APP_TITLE } from '../lib/constants'
import type { FundSummary, UserProfile } from '../types/app'

interface NavbarProps {
  profile: UserProfile | null
  summary: FundSummary | null
  summaryLoading: boolean
  onSignOut: () => void
  signingOut: boolean
}

export function Navbar({
  profile,
  summary,
  summaryLoading,
  onSignOut,
  signingOut,
}: NavbarProps) {
  const paidCount = summary?.paid_count ?? 0
  const totalStudents = summary?.total_students ?? 0
  const remainingCount = Math.max(0, totalStudents - paidCount)
  const totalCollected = summary?.total_collected ?? 0
  const extraFunds = summary?.extra_funds ?? 0
  const totalSpent = summary?.total_spent ?? 0
  const remainingFunds = summary?.remaining_funds ?? totalCollected + extraFunds - totalSpent
  const showLedgerStats = totalSpent > 0 || extraFunds > 0
  const boysPaid = summary?.boys_paid ?? 0
  const boysTotal = summary?.boys_total ?? 0
  const girlsPaid = summary?.girls_paid ?? 0
  const girlsTotal = summary?.girls_total ?? 0
  const isInitialLoading = summaryLoading && !summary

  return (
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip border-b border-white/[0.08] bg-[#050816]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="group flex min-w-0 items-center gap-2 focus-visible:outline-none sm:gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200/35 bg-gradient-to-br from-amber-300/20 to-cyan-400/15 shadow-[0_0_20px_-6px_rgba(245,208,122,0.55)] sm:h-9 sm:w-9">
            <Sparkles className="h-4 w-4 text-amber-200 transition group-hover:rotate-12" />
          </span>
          <div className="min-w-0">
            <p className="font-display truncate text-sm font-bold tracking-tight text-white sm:text-base">
              {APP_TITLE}
            </p>
            <p className="truncate text-[9px] font-medium tracking-[0.14em] text-slate-400 uppercase sm:text-[10px] sm:tracking-[0.16em]">
              N23 • Jan 1
            </p>
          </div>
        </a>

        {/* Auth Status / Actions */}
        {profile ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 sm:gap-2 sm:px-3 sm:py-1.5">
              {profile.role === 'CR' ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-200 uppercase sm:px-2 sm:text-[10px]">
                  <Crown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  CR
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-cyan-200 uppercase sm:px-2 sm:text-[10px]">
                  <ShieldCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  Student
                </span>
              )}
              <span className="font-mono-num text-[11px] font-semibold text-slate-100 sm:text-xs">
                {profile.student_id}
              </span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-slate-200 transition hover:border-rose-300/40 hover:bg-rose-400/10 hover:text-rose-100 disabled:opacity-50 sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3 sm:text-xs sm:font-medium"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-medium text-slate-300 sm:px-3 sm:py-1.5 sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(245,208,122,0.9)]" />
            Private Portal
          </span>
        )}
      </div>

      {/* Live Class Fund & Gender Summary Strip (Visible to Everybody Logged In) */}
      {profile && (
        <div
          aria-label="Live class fund summary"
          className="border-t border-white/[0.06] bg-white/[0.025]"
        >
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 px-2 py-2 text-[11px] sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-4 sm:gap-y-1 sm:px-6 sm:text-[13px]">
            {/* Row 1: Given, Collected, Still to give */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 sm:gap-x-4">
              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-emerald-200">
                <Users className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span className="font-mono-num font-bold text-white">
                  {isInitialLoading ? '…' : paidCount}
                </span>
                <span className="text-emerald-200/85">given</span>
              </span>

              <span aria-hidden="true" className="text-slate-600">
                •
              </span>

              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-amber-200">
                <Wallet className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="font-mono-num text-champagne-gradient font-bold">
                  {isInitialLoading ? '…' : formatInr(totalCollected)}
                </span>
                <span className="text-amber-200/85">collected</span>
              </span>

              <span aria-hidden="true" className="text-slate-600">
                •
              </span>

              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-rose-200">
                <Clock className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span className="font-mono-num font-bold text-white">
                  {isInitialLoading ? '…' : remainingCount}
                </span>
                <span className="text-rose-200/85">still to give</span>
              </span>
            </div>

            <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
              •
            </span>

            {/* Row 2 on mobile (inline on desktop): Boys, Girls & optional Spent/Remaining */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] sm:gap-x-4 sm:text-[13px]">
              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-sky-200">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                <span className="font-mono-num font-bold text-white">
                  {isInitialLoading ? '…' : `${boysPaid}/${boysTotal}`}
                </span>
                <span className="text-sky-200/85">boys</span>
              </span>

              <span aria-hidden="true" className="text-slate-600">
                •
              </span>

              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-pink-200">
                <span className="h-1.5 w-1.5 rounded-full bg-pink-300" />
                <span className="font-mono-num font-bold text-white">
                  {isInitialLoading ? '…' : `${girlsPaid}/${girlsTotal}`}
                </span>
                <span className="text-pink-200/85">girls</span>
              </span>

              {showLedgerStats && !isInitialLoading && (
                <>
                  {totalSpent > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">
                        •
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-rose-200">
                        <span className="font-mono-num font-bold text-rose-100">
                          {formatInr(totalSpent)}
                        </span>
                        <span className="text-rose-200/80">spent</span>
                      </span>
                    </>
                  )}

                  <span aria-hidden="true" className="text-slate-600">
                    •
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                      remainingFunds < 0 ? 'text-rose-200' : 'text-cyan-200'
                    }`}
                  >
                    <span className="font-mono-num font-bold text-white">
                      {formatInr(remainingFunds)}
                    </span>
                    <span className={remainingFunds < 0 ? 'text-rose-200/85' : 'text-cyan-200/85'}>
                      left
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
