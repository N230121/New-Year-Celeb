import { motion } from 'framer-motion'
import { AlertCircle, Loader2, Lock, Sparkles } from 'lucide-react'
import { ALLOWED_DOMAIN, APP_SUBTITLE, APP_TITLE } from '../lib/constants'

interface LoginCardProps {
  onSignIn: () => void
  loading: boolean
  error: string | null
  isConfigured: boolean
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.3l3.2 2.3C7.7 7.4 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.8z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.5-1.8.9-3.3.9-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.5 3.1 4.7 5.3 8.6 5.3z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2.1 2.9l2.9 2.4c1.7-1.6 2.9-4 2.9-7.6z"
      />
    </svg>
  )
}

export function LoginCard({ onSignIn, loading, error, isConfigured }: LoginCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030612]/72 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.93, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="w-full max-w-md"
      >
        <div className="glass-panel relative overflow-hidden rounded-3xl border-amber-200/25 p-6 text-center shadow-[0_32px_90px_-18px_rgba(0,0,0,0.9)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/80 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-44 w-60 -translate-x-1/2 rounded-full bg-amber-300/16 blur-[70px]"
          />

          <div className="relative mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-300/[0.08] px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-amber-200 uppercase">
            <Sparkles className="h-3 w-3" />
            {APP_TITLE} • {APP_SUBTITLE}
          </div>

          <div className="relative mx-auto mb-3.5 flex h-13 w-13 items-center justify-center rounded-2xl border border-amber-200/30 bg-amber-300/12 text-amber-200 shadow-[0_0_24px_-6px_rgba(245,208,122,0.5)]">
            <Lock className="h-6 w-6" />
          </div>

          <h2
            id="login-modal-title"
            className="font-display relative text-2xl font-bold text-white"
          >
            Sign In Required
          </h2>
          <p className="relative mt-2 text-sm leading-relaxed text-slate-300/85">
            This portal is private to T5 classmates. Please sign in with your university Google
            account to continue.
          </p>

          <div className="relative mt-3.5 inline-flex items-center rounded-full border border-cyan-300/25 bg-cyan-400/[0.07] px-3.5 py-1 font-mono-num text-[11px] font-medium text-cyan-200">
            n23xxxx@{ALLOWED_DOMAIN} • T5 Roster
          </div>

          <motion.button
            type="button"
            whileHover={isConfigured && !loading ? { scale: 1.015 } : undefined}
            whileTap={isConfigured && !loading ? { scale: 0.985 } : undefined}
            onClick={onSignIn}
            disabled={loading || !isConfigured}
            className="relative mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-amber-200/40 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_14px_34px_-10px_rgba(245,208,122,0.5)] transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
                Redirecting to Google…
              </>
            ) : (
              <>
                <GoogleIcon />
                Continue with University Google
              </>
            )}
          </motion.button>

          {!isConfigured && (
            <div className="relative mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-400/[0.08] p-3 text-left text-xs leading-relaxed text-amber-100/90">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Supabase is not configured yet. Copy{' '}
                <code className="font-mono text-amber-200">.env.example</code> to{' '}
                <code className="font-mono text-amber-200">.env.local</code>, add your project URL
                &amp; anon key, and run{' '}
                <code className="font-mono text-amber-200">supabase/schema.sql</code> to enable
                login.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="relative mt-4 flex items-start gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3 text-left text-xs text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          <p className="relative mt-4 text-[11px] leading-relaxed text-slate-400">
            Strictly verified against the T5 class whitelist via Supabase Row Level Security.
          </p>
        </div>
      </motion.section>
    </motion.div>
  )
}
