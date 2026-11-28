import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const finePointer = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches

/* ─────────────────────────────────────────────────────────────────────────────
   Preloader — a short counter-to-100 intro that wipes upward to reveal the
   hero. Shown once per browser session; skipped for reduced motion. While it
   runs, <html> carries .is-loading so the hero entrance waits for it.
───────────────────────────────────────────────────────────────────────────── */
const PRELOADER_KEY = 'pk-intro-seen'

function shouldShowPreloader() {
  if (typeof window === 'undefined' || reducedMotion()) return false
  try { return !sessionStorage.getItem(PRELOADER_KEY) } catch { return true }
}

export function Preloader() {
  const [show] = useState(shouldShowPreloader)
  const [count, setCount] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(!show)

  useLayoutEffect(() => {
    if (!show) return
    const html = document.documentElement
    html.classList.add('is-loading')
    try { sessionStorage.setItem(PRELOADER_KEY, '1') } catch { /* private mode */ }

    const DURATION = 1300
    const start = performance.now()
    let raf
    const step = (now) => {
      const p = Math.min(1, (now - start) / DURATION)
      // ease-in-out so it lingers at the start and the end
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      setCount(Math.round(eased * 100))
      if (p < 1) raf = requestAnimationFrame(step)
      else {
        setLeaving(true)
        // Let the hero start its entrance as the curtain lifts
        setTimeout(() => html.classList.remove('is-loading'), 250)
        setTimeout(() => setGone(true), 1000)
      }
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); html.classList.remove('is-loading') }
  }, [show])

  if (gone) return null
  return (
    <div className={`preloader ${leaving ? 'is-leaving' : ''}`} aria-hidden="true">
      <div className="preloader-top">
        <span>Praveena Kiran</span>
        <span>Portfolio — {new Date().getFullYear()}</span>
      </div>
      <div className="preloader-count">
        {String(count).padStart(3, '0')}
      </div>
      <div className="preloader-bar">
        <span style={{ transform: `scaleX(${count / 100})` }} />
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   CursorRing — a ring that trails the native cursor. Grows over anything
   clickable, and shows a short label over elements with data-cursor="…".
───────────────────────────────────────────────────────────────────────────── */
export function CursorRing() {
  const ref = useRef(null)
  const [label, setLabel] = useState('')
  const [mode, setMode] = useState('') // '', 'link', 'label'
  const [enabled] = useState(() => finePointer() && !reducedMotion())

  useEffect(() => {
    if (!enabled) return
    const el = ref.current
    let tx = -100, ty = -100, x = -100, y = -100, raf = null

    const tick = () => {
      x += (tx - x) * 0.2
      y += (ty - y) * 0.2
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(tick) : null
    }
    const onMove = (e) => {
      tx = e.clientX; ty = e.clientY
      el.classList.add('is-visible')
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const onOver = (e) => {
      const labelled = e.target.closest('[data-cursor]')
      if (labelled) { setMode('label'); setLabel(labelled.getAttribute('data-cursor')); return }
      const link = e.target.closest('a, button, [role="button"], input, label, .tech-pill')
      setMode(link ? 'link' : '')
      setLabel('')
    }
    const onDown = () => el.classList.add('is-down')
    const onUp = () => el.classList.remove('is-down')
    const onLeave = () => el.classList.remove('is-visible')

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointerleave', onLeave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={ref} className="cursor-ring" aria-hidden="true">
      <span className={`cursor-ring-inner ${mode ? `is-${mode}` : ''}`}>
        <span className="cursor-ring-label">{label}</span>
      </span>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   usePointerEffects — one set of delegated listeners for:
   • .magnetic   — element leans toward the cursor while hovered
   • .spot-card  — border + inner glow track the cursor position
   Delegation keeps it working across re-renders (e.g. language switch).
───────────────────────────────────────────────────────────────────────────── */
export function usePointerEffects() {
  useEffect(() => {
    if (!finePointer()) return
    const motion = !reducedMotion()
    let magnet = null

    const release = () => {
      if (magnet) { magnet.style.transform = ''; magnet = null }
    }
    const onMove = (e) => {
      const spot = e.target.closest('.spot-card')
      if (spot) {
        const r = spot.getBoundingClientRect()
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`)
        spot.style.setProperty('--my', `${e.clientY - r.top}px`)
      }
      if (!motion) return
      const m = e.target.closest('.magnetic')
      if (m !== magnet) release()
      if (m) {
        magnet = m
        const r = m.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        m.style.transform = `translate(${dx * 0.28}px, ${dy * 0.4}px)`
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', release)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', release)
      release()
    }
  }, [])
}

/* ─────────────────────────────────────────────────────────────────────────────
   ScrambleText — text "decodes" from random glyphs, left to right, the first
   time it scrolls into view (and again when the text changes, e.g. language
   switch). Screen readers get the real text throughout.
───────────────────────────────────────────────────────────────────────────── */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>=?'

export function ScrambleText({ text, className = '', duration = 750 }) {
  const ref = useRef(null)
  const [display, setDisplay] = useState(text)
  const seen = useRef(false)

  useEffect(() => {
    if (reducedMotion()) { setDisplay(text); return }
    let raf = null
    const run = () => {
      const chars = [...text]
      const start = performance.now()
      const step = (now) => {
        const p = Math.min(1, (now - start) / duration)
        const resolved = Math.floor(p * chars.length)
        setDisplay(chars.map((ch, i) =>
          i < resolved || ch === ' ' || ch === '/'
            ? ch
            : GLYPHS[(Math.random() * GLYPHS.length) | 0]
        ).join(''))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }

    if (seen.current) { run(); return () => cancelAnimationFrame(raf) }

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      seen.current = true
      run()
    }, { threshold: 0.6 })
    io.observe(ref.current)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [text, duration])

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{display}</span>
    </span>
  )
}
