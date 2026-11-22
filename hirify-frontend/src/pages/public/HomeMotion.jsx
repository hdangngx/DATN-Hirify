import { useEffect, useRef, useState } from 'react'

/**
 * Progressive, decorative scroll reveals for the public homepage only.
 * The DOM is fully visible when JS is disabled, reduced motion is requested,
 * or IntersectionObserver isn't available. No scroll listeners or React state.
 */
export function useHomeReveal(jobs, companies, loading) {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const elements = Array.from(root.querySelectorAll('[data-home-reveal]'))
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const reveal = (element) => {
      element.classList.add('home-revealed')
    }

    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      elements.forEach(reveal)
      return undefined
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal(entry.target)
          observer.unobserve(entry.target)
        }
      })
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -5% 0px',
    })

    elements.forEach((element) => {
      if (element.classList.contains('home-revealed')) return

      const box = element.getBoundingClientRect()
      // Never conceal content that is already visible or above the viewport.
      if (box.top <= window.innerHeight * 0.87 || box.bottom <= 0) {
        reveal(element)
        return
      }

      element.classList.add('home-reveal-pending')
      observer.observe(element)
    })

    const onMotionPreferenceChange = () => {
      if (reduceMotion.matches) {
        elements.forEach(reveal)
        observer.disconnect()
      }
    }

    reduceMotion.addEventListener('change', onMotionPreferenceChange)

    return () => {
      observer.disconnect()
      reduceMotion.removeEventListener('change', onMotionPreferenceChange)
    }
  }, [jobs, companies, loading])

  return rootRef
}

/** Values are announced at their final value, not every animation frame. */
export function AnimatedStat({ value }) {
  const numeric = Number(value)
  const target = Number.isFinite(numeric) ? Math.max(0, numeric) : 0
  const [display, setDisplay] = useState(target)
  const previous = useRef(target)

  useEffect(() => {
    const from = previous.current
    previous.current = target
    if (target === from) {
      setDisplay(target)
      return undefined
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
      setDisplay(target)
      return undefined
    }

    let frameId = 0
    let startTime
    let lastPaint = -Infinity

    const tick = (now) => {
      if (startTime === undefined) startTime = now
      const progress = Math.min((now - startTime) / 950, 1)
      const eased = 1 - Math.pow(1 - progress, 3)

      // Avoid 60 React state updates per second for each statistic.
      if (now - lastPaint >= 33 || progress === 1) {
        setDisplay(Math.round(from + (target - from) * eased))
        lastPaint = now
      }

      if (progress < 1) frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [target])

  return (
    <span className="market-home-stat-value" role="text" aria-label={Math.round(target).toLocaleString('vi-VN')}>
      <span aria-hidden="true">{Math.round(display).toLocaleString('vi-VN')}</span>
    </span>
  )
}
