import { motion } from 'framer-motion'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { ACCESS_DENIED_MESSAGE } from '../lib/constants'

interface AccessDeniedCardProps {
  attemptedEmail: string | null
  onRetry: () => void
}

export function AccessDeniedCard({ attemptedEmail, onRetry }: AccessDeniedCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="mx-auto my-8 w-full max-w-lg px-2"
      role="alert"
    >
      <div className="glass-panel relative overflow-hidden rounded-3xl border-rose-400/30 p-7 text-center sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/70 to-transparent"
        />

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/12 text-rose-300 shadow-[0_0_32px_-8px_rgba(251,113,133,0.55)]">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Access Restricted
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-rose-100/90 sm:text-base">
          {ACCESS_DENIED_MESSAGE}
        </p>

        {attemptedEmail && (
          <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-slate-300">
            <span className="truncate font-mono">{attemptedEmail}</span>
            <span className="shrink-0 text-rose-300">not authorized</span>
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          Please sign out and log back in with a verified{' '}
          <span className="font-mono text-slate-200">@rguktn.ac.in</span> university account
          belonging to the T5 class list.
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-amber-200/40 hover:bg-white/[0.12]"
        >
          <ArrowLeft className="h-4 w-4" />
          Try Another Account
        </button>
      </div>
    </motion.section>
  )
}
