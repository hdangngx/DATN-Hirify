import { useEffect, useState } from 'react'
import publicService from '../services/publicService'

const metrics = [
  { key: 'openJobs', label: 'Việc làm' },
  { key: 'companies', label: 'Công ty' },
  { key: 'candidates', label: 'Ứng viên' },
]

const numberFormat = new Intl.NumberFormat('vi-VN')

export default function AuthStats() {
  const [state, setState] = useState({ status: 'loading', stats: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading', stats: null })

    async function loadStats() {
      try {
        const stats = await publicService.getHomeStats({ signal: controller.signal })
        const valid = metrics.every(({ key }) =>
          Number.isSafeInteger(stats?.[key]) && stats[key] >= 0,
        )

        if (!valid) throw new Error('Invalid platform statistics')

        if (!controller.signal.aborted) {
          setState({ status: 'success', stats })
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ status: 'error', stats: null })
        }
      }
    }

    loadStats()
    return () => controller.abort()
  }, [attempt])

  return (
    <section
      className="mt-8"
      aria-label="Thống kê Hirify"
      aria-live="polite"
      aria-busy={state.status === 'loading'}
    >
      {state.status === 'error' ? (
        <div className="rounded-xl bg-white/70 p-4">
          <p className="text-sm text-muted">Tạm thời chưa tải được số liệu.</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-2 rounded text-sm font-semibold text-jade-700 underline underline-offset-4 hover:text-jade-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jade-700"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          {state.status === 'loading' && (
            <span className="sr-only">Đang tải số liệu.</span>
          )}
          <div className="grid grid-cols-3 gap-3">
            {metrics.map(({ key, label }) => (
              <div key={key} className="min-w-0 rounded-xl bg-white/70 p-4">
                <p className="text-lg font-semibold tabular-nums text-ink [overflow-wrap:anywhere]">
                  {state.status === 'success' ? numberFormat.format(state.stats[key]) : '—'}
                </p>
                <p className="mt-1 text-sm text-muted">{label}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
