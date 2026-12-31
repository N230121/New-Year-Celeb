import { motion } from 'framer-motion'
import { CakeSlice, Camera, MapPin, UtensilsCrossed } from 'lucide-react'
import { EVENT_SCHEDULE, type ScheduleItem } from '../lib/constants'

const ICONS: Record<ScheduleItem['id'], typeof Camera> = {
  photoshoot: Camera,
  cake: CakeSlice,
  dinner: UtensilsCrossed,
}

const ACCENT_STYLES: Record<
  ScheduleItem['accent'],
  { badge: string; iconWrap: string; ring: string; dot: string }
> = {
  gold: {
    badge: 'text-amber-200 bg-amber-300/10 border-amber-200/25',
    iconWrap: 'bg-amber-300/12 text-amber-200 border-amber-200/30',
    ring: 'hover:border-amber-200/40',
    dot: 'bg-amber-300 shadow-[0_0_12px_rgba(245,208,122,0.85)]',
  },
  cyan: {
    badge: 'text-cyan-200 bg-cyan-400/10 border-cyan-300/25',
    iconWrap: 'bg-cyan-400/12 text-cyan-200 border-cyan-300/30',
    ring: 'hover:border-cyan-300/40',
    dot: 'bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.85)]',
  },
  violet: {
    badge: 'text-indigo-200 bg-indigo-400/10 border-indigo-300/25',
    iconWrap: 'bg-indigo-400/12 text-indigo-200 border-indigo-300/30',
    ring: 'hover:border-indigo-300/40',
    dot: 'bg-indigo-300 shadow-[0_0_12px_rgba(165,180,252,0.85)]',
  },
}

export function EventTimeline() {
  return (
    <section
      aria-label="Event Schedule"
      className="mx-auto w-full max-w-5xl"
    >
      <div className="mb-5 flex flex-col items-center text-center sm:mb-7">
        <span className="text-[11px] font-semibold tracking-[0.22em] text-amber-200/80 uppercase">
          The Evening Flow
        </span>
        <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          January 1st Schedule
        </h2>
      </div>

      {/* Desktop Timeline Rail Above Cards */}
      <div
        aria-hidden="true"
        className="relative mb-5 hidden grid-cols-3 items-center md:grid"
      >
        <div className="pointer-events-none absolute top-1/2 right-[16.666%] left-[16.666%] h-px -translate-y-1/2 bg-gradient-to-r from-amber-300/60 via-cyan-300/60 to-indigo-300/60" />
        {EVENT_SCHEDULE.map((item) => {
          const styles = ACCENT_STYLES[item.accent]
          return (
            <div key={item.id} className="relative z-10 flex justify-center">
              <span
                className={`h-3 w-3 rounded-full ring-4 ring-[#050816] ${styles.dot}`}
              />
            </div>
          )
        })}
      </div>

      <div className="relative grid gap-4 md:grid-cols-3 md:gap-5">
        {EVENT_SCHEDULE.map((item, idx) => {
          const Icon = ICONS[item.id] ?? Camera
          const styles = ACCENT_STYLES[item.accent]

          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 + idx * 0.08, ease: 'easeOut' }}
              className={`glass-panel group relative flex flex-col rounded-2xl p-5 transition duration-300 ${styles.ring}`}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${styles.iconWrap}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${styles.badge}`}
                  >
                    {item.time}
                  </span>
                </div>
                <span className={`h-2 w-2 rounded-full ${styles.dot}`} />
              </div>

              <h3 className="font-display text-lg font-semibold text-white">
                {item.title}
              </h3>

              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300/85">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-200/80" />
                {item.location}
              </p>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                {item.description}
              </p>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}
