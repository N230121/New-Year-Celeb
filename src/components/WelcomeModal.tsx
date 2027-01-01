import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Crown, Eye, PartyPopper, ShieldCheck, Sparkles } from 'lucide-react'
import { APP_TITLE, EVENT_DATE_LABEL, EVENT_TIME_LABEL } from '../lib/constants'
import type { UserProfile } from '../types/app'

interface WelcomeModalProps {
  profile: UserProfile
  onContinue: () => void
}

function toDisplayName(name: string | null, fallbackId: string): string {
  if (!name) return fallbackId
  return name
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((part) =>
      part
        .split('.')
        .map((seg) => (seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : ''))
        .join('.'),
    )
    .join(' ')
}

export function WelcomeModal({ profile, onContinue }: WelcomeModalProps) {
  const displayName = toDisplayName(profile.name, profile.student_id)
  const isCr = profile.role === 'CR'
  const isViewer = profile.role === 'VIEWER'

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        onContinue()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onContinue])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030612]/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={onContinue}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl border-amber-200/30 p-7 text-center shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/85 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-44 w-64 -translate-x-1/2 rounded-full bg-amber-300/18 blur-[70px]"
        />

        <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-200/35 bg-gradient-to-br from-amber-300/25 to-cyan-400/15 text-amber-200 shadow-[0_0_32px_-6px_rgba(245,208,122,0.55)]">
          <PartyPopper className="h-8 w-8" />
        </div>

        <div className="relative inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase">
          {isCr ? (
            <>
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-amber-200">Class Representative</span>
            </>
          ) : isViewer ? (
            <>
              <Eye className="h-3.5 w-3.5 text-sky-300" />
              <span className="text-sky-200">Fund Viewer • Read-Only</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
              <span className="text-cyan-200">T5 Member • N23</span>
            </>
          )}
        </div>

        <h2
          id="welcome-modal-title"
          className="font-display relative mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          Welcome, <span className="text-champagne-gradient">{displayName}</span>!
        </h2>

        <p className="relative mt-2.5 text-sm leading-relaxed text-slate-300/90">
          You&apos;re in! Get ready to celebrate <strong className="text-white">{APP_TITLE}</strong>{' '}
          with our T5 squad on {EVENT_DATE_LABEL} ({EVENT_TIME_LABEL}).
        </p>

        <div className="relative mt-5 flex items-center justify-center gap-2 text-xs">
          <span className="font-mono-num rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-slate-200">
            Roll {profile.roll_no}
          </span>
          <span className="font-mono-num rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-cyan-200">
            {profile.student_id}
          </span>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onContinue}
          className="relative mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-200 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_14px_34px_-10px_rgba(245,208,122,0.55)] transition hover:brightness-105 focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none"
        >
          <Sparkles className="h-4 w-4" />
          Enter Celebration
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
