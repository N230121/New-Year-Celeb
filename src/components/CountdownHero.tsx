import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Clock, PartyPopper, Sparkles } from 'lucide-react'
import {
  APP_SUBTITLE,
  APP_TITLE,
  EVENT_DATE_LABEL,
  EVENT_END_ISO,
  EVENT_START_ISO,
  EVENT_TIME_LABEL,
} from '../lib/constants'
import { fireCelebrationBurst, fireCountdownZeroFireworks } from '../lib/confetti'

type EventPhase = 'countdown' | 'live' | 'ended'

interface TimeRemaining {
  days: number
  hours: number
  minutes: number
  seconds: number
  phase: EventPhase
}

const START_MS = new Date(EVENT_START_ISO).getTime()
const END_MS = new Date(EVENT_END_ISO).getTime()

function computeTimeRemaining(nowMs: number): TimeRemaining {
  if (nowMs >= END_MS) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'ended' }
  }
  if (nowMs >= START_MS) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'live' }
  }

  const diff = Math.max(0, START_MS - nowMs)
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return { days, hours, minutes, seconds, phase: 'countdown' }
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

interface CountdownUnitProps {
  label: string
  value: number
  accentClass: string
}

function CountdownUnit({ label, value, accentClass }: CountdownUnitProps) {
  const formatted = padTwo(value)

  return (
    <div className="glass-tile group relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl px-1 py-3 sm:rounded-3xl sm:px-4 sm:py-6">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px opacity-75 ${accentClass}`}
      />
      <div className="relative flex h-10 w-full items-center justify-center overflow-hidden sm:h-16 md:h-20">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={formatted}
            initial={{ y: 20, opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: -20, opacity: 0, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.7 }}
            className="font-mono-num text-champagne-gradient text-[1.65rem] font-bold tracking-tight sm:text-5xl md:text-6xl"
          >
            {formatted}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-[9px] font-semibold tracking-[0.1em] text-slate-300/80 uppercase sm:mt-2 sm:text-xs sm:tracking-[0.22em]">
        {label}
      </span>
    </div>
  )
}

export function CountdownHero() {
  const [time, setTime] = useState<TimeRemaining>(() => computeTimeRemaining(Date.now()))
  const celebratedRef = useRef(false)

  useEffect(() => {
    const tick = () => setTime(computeTimeRemaining(Date.now()))
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (time.phase !== 'countdown' && !celebratedRef.current) {
      celebratedRef.current = true
      return fireCountdownZeroFireworks()
    }
  }, [time.phase])

  return (
    <section
      aria-label="Event Countdown"
      className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-1 pt-6 pb-4 text-center sm:pt-10 sm:pb-6"
    >
      {/* Top Year Pill */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-300/[0.07] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-amber-200 uppercase backdrop-blur-md sm:text-xs"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
        New Year Celebration • Batch N23
      </motion.div>

      {/* Main Title */}
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}
        className="font-display text-4xl font-bold tracking-tight text-white sm:text-6xl md:text-7xl"
      >
        <span className="text-champagne-gradient">{APP_TITLE}</span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.16, ease: 'easeOut' }}
        className="font-display mt-1.5 text-base font-medium tracking-[0.14em] text-cyan-200/90 uppercase sm:mt-2 sm:text-2xl"
      >
        {APP_SUBTITLE}
      </motion.p>

      {/* Date & Time Meta Chips */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.22, ease: 'easeOut' }}
        className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-slate-200/90 sm:gap-3 sm:text-sm"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 backdrop-blur-md">
          <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
          {EVENT_DATE_LABEL}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 backdrop-blur-md">
          <Clock className="h-3.5 w-3.5 text-cyan-300" />
          {EVENT_TIME_LABEL}
        </span>
      </motion.div>

      {/* Phase Banner */}
      {time.phase !== 'countdown' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-400/10 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)] sm:text-sm"
        >
          <PartyPopper className="h-4 w-4 text-amber-300" />
          {time.phase === 'live'
            ? 'It’s Showtime! Class Photo Shoot is live now!'
            : 'Happy New Year N23! Time for Cake & Dinner at FC!'}
        </motion.div>
      )}

      {/* Centered Countdown Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, delay: 0.28, ease: 'easeOut' }}
        className="mt-7 grid w-full max-w-2xl grid-cols-4 gap-2 sm:mt-10 sm:gap-4"
        aria-live="polite"
      >
        <CountdownUnit
          label="Days"
          value={time.days}
          accentClass="bg-gradient-to-r from-transparent via-amber-300 to-transparent"
        />
        <CountdownUnit
          label="Hours"
          value={time.hours}
          accentClass="bg-gradient-to-r from-transparent via-yellow-200 to-transparent"
        />
        <CountdownUnit
          label="Minutes"
          value={time.minutes}
          accentClass="bg-gradient-to-r from-transparent via-cyan-300 to-transparent"
        />
        <CountdownUnit
          label="Seconds"
          value={time.seconds}
          accentClass="bg-gradient-to-r from-transparent via-amber-300 to-transparent"
        />
      </motion.div>

      {/* Interactive Confetti Trigger */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.36, ease: 'easeOut' }}
        className="mt-6 flex items-center justify-center"
      >
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={fireCelebrationBurst}
          className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-white/[0.05] px-4 py-2 text-xs font-medium text-amber-100 transition hover:border-amber-200/60 hover:bg-amber-300/[0.12] hover:shadow-[0_0_24px_-6px_rgba(245,208,122,0.55)] focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none sm:text-sm"
        >
          <PartyPopper className="h-4 w-4 text-amber-300" />
          Spark Celebration
        </motion.button>
      </motion.div>
    </section>
  )
}
