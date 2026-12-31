import { Crown, LogOut, ShieldCheck, Sparkles, Users, Wallet } from 'lucide-react'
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
  const totalCollected = summary?.total_collected ?? 0

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#050816]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="group flex min-w-0 shrink-0 items-center gap-2 focus-visible:outline-none sm:gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200/35 bg-gradient-to-br from-amber-300/20 to-cyan-400/15 shadow-[0_0_20px_-6px_rgba(245,208,122,0.55)] sm:h-9 sm:w-9">
            <Sparkles className="h-4 w-4 text-amber-200 transition group-hover:rotate-12" />
          </span>
          <div className="hidden min-w-0 sm:block">
            <p className="font-display truncate text-base font-bold tracking-tight text-white">
              {APP_TITLE}
            </p>
            <p className="truncate text-[10px] font-medium tracking-[0.16em] text-slate-400 uppercase">
              N23 • Jan 1
            </p>
          </div>
        </a>

        {/* Live Students Count & Fund Amount in Navbar (Authenticated Users) */}
        {profile && (
          <div
            aria-label="Class fund and student count"
            className="flex items-center gap-1.5 sm:gap-2"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-400/[0.08] px-2.5 py-1.5 text-xs font-semibold text-cyan-100 sm:px-3">
              <Users className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span className="font-mono-num">
                {summaryLoading && !summary ? '…' : `${paidCount}/${totalStudents}`}
              </span>
              <span className="hidden text-[10px] font-medium text-cyan-200/80 uppercase md:inline">
                Students
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-300/[0.1] px-2.5 py-1.5 text-xs font-bold text-amber-100 sm:px-3">
              <Wallet className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="font-mono-num text-champagne-gradient">
                {summaryLoading && !summary ? '…' : formatInr(totalCollected)}
              </span>
              <span className="hidden text-[10px] font-medium text-amber-200/80 uppercase md:inline">
                Fund
              </span>
            </div>
          </div>
        )}

        {/* Auth Status / Actions */}
        {profile ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5 lg:flex">
              {profile.role === 'CR' ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-200 uppercase">
                  <Crown className="h-3 w-3" />
                  CR
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-200 uppercase">
                  <ShieldCheck className="h-3 w-3" />
                  Student
                </span>
              )}
              <span className="font-mono-num text-xs font-semibold text-slate-100">
                {profile.student_id}
              </span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-200 transition hover:border-rose-300/40 hover:bg-rose-400/10 hover:text-rose-100 disabled:opacity-50 sm:px-3"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(245,208,122,0.9)]" />
            Private Class Portal
          </span>
        )}
      </div>
    </header>
  )
}
