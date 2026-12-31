import { useEffect, useMemo, useState } from 'react'
import { Particles, ParticlesProvider } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'
import type { Engine, ISourceOptions } from '@tsparticles/engine'

const initParticles = async (engine: Engine) => {
  await loadSlim(engine)
}

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function FestiveBackdrop() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    mq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
    }
  }, [])

  const options: ISourceOptions = useMemo(
    () => ({
      fullScreen: { enable: false },
      background: { color: { value: 'transparent' } },
      fpsLimit: 60,
      detectRetina: true,
      particles: {
        number: {
          value: 46,
          density: { enable: true, width: 900, height: 900 },
        },
        color: {
          value: ['#f5d07a', '#fde68a', '#22d3ee', '#e2e8f0'],
        },
        shape: { type: 'circle' },
        opacity: {
          value: { min: 0.14, max: 0.68 },
          animation: {
            enable: !reducedMotion,
            speed: 0.55,
            sync: false,
          },
        },
        size: {
          value: { min: 0.9, max: 2.8 },
          animation: {
            enable: !reducedMotion,
            speed: 1.2,
            sync: false,
          },
        },
        move: {
          enable: !reducedMotion,
          speed: 0.28,
          direction: 'top',
          random: true,
          straight: false,
          outModes: { default: 'out' },
        },
      },
      interactivity: {
        events: {
          onHover: { enable: false },
          onClick: { enable: false },
        },
      },
    }),
    [reducedMotion],
  )

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Ambient New Year Aurora Orbs */}
      <div className="aurora-drift absolute -top-28 left-1/2 h-[28rem] w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-amber-300/20 via-yellow-500/10 to-cyan-400/15 blur-[110px]" />
      <div className="aurora-drift-slow absolute top-1/3 -right-32 h-[24rem] w-[24rem] rounded-full bg-cyan-400/12 blur-[100px]" />
      <div className="aurora-drift absolute -bottom-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-indigo-500/15 blur-[110px]" />

      {/* Subtle architectural grid veil */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 72%)',
        }}
      />

      <ParticlesProvider init={initParticles}>
        <Particles
          id="t5-festive-particles"
          options={options}
          className="absolute inset-0 h-full w-full"
        />
      </ParticlesProvider>
    </div>
  )
}
