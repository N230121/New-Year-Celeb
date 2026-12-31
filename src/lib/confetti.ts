import confetti from 'canvas-confetti'

const FESTIVE_COLORS = ['#f5d07a', '#fde68a', '#d4a346', '#22d3ee', '#67e8f9', '#ffffff']

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function fireCelebrationBurst(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return

  const originY = 0.56
  confetti({
    particleCount: 70,
    spread: 78,
    startVelocity: 40,
    origin: { x: 0.5, y: originY },
    colors: FESTIVE_COLORS,
    ticks: 220,
    zIndex: 60,
  })

  window.setTimeout(() => {
    confetti({
      particleCount: 40,
      angle: 60,
      spread: 58,
      startVelocity: 38,
      origin: { x: 0.08, y: 0.68 },
      colors: FESTIVE_COLORS,
      ticks: 200,
      zIndex: 60,
    })
    confetti({
      particleCount: 40,
      angle: 120,
      spread: 58,
      startVelocity: 38,
      origin: { x: 0.92, y: 0.68 },
      colors: FESTIVE_COLORS,
      ticks: 200,
      zIndex: 60,
    })
  }, 180)
}

export function fireCountdownZeroFireworks(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return () => {}

  const end = Date.now() + 3600
  let cancelled = false
  let timerId = 0

  const frame = () => {
    if (cancelled) return
    confetti({
      particleCount: 28,
      spread: 95,
      startVelocity: 42,
      origin: { x: Math.random() * 0.6 + 0.2, y: Math.random() * 0.3 + 0.25 },
      colors: FESTIVE_COLORS,
      ticks: 230,
      zIndex: 60,
    })
    if (Date.now() < end) {
      timerId = window.setTimeout(frame, 420)
    }
  }

  frame()

  return () => {
    cancelled = true
    window.clearTimeout(timerId)
  }
}

export function fireSubtleSparkle(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return

  confetti({
    particleCount: 34,
    spread: 62,
    startVelocity: 26,
    scalar: 0.85,
    origin: { x: 0.5, y: 0.32 },
    colors: ['#f5d07a', '#fde68a', '#22d3ee', '#ffffff'],
    ticks: 150,
    zIndex: 60,
  })
}
