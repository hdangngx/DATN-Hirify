import { Pause, Play } from 'lucide-react'
import { useState } from 'react'

// A decorative career map: CSS transforms only, no canvas, RAF loop or WebGL.
export default function CareerNetwork() {
  const [paused, setPaused] = useState(false)
  return (
    <div className={`career-network ${paused ? 'is-paused' : ''}`}>
      <svg className="career-network-art" viewBox="0 0 600 500" fill="none" aria-hidden="true">
        <g className="career-network-rings">
          {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={i} cx="320" cy="250" rx={100 + i * 37} ry={58 + i * 26} transform={`rotate(-32 320 250)`} />)}
        </g>
        <path d="M55 375C140 390 168 196 315 226S442 98 560 107" className="career-network-path" />
        <g className="career-network-points">
          <circle cx="55" cy="375" r="6" /><circle cx="205" cy="248" r="7" />
          <circle cx="362" cy="222" r="9" /><circle cx="488" cy="125" r="6" /><circle cx="560" cy="107" r="5" />
        </g>
        <g className="career-network-signal"><circle cx="362" cy="222" r="22" /><circle cx="362" cy="222" r="40" /></g>
      </svg>
      <span className="career-network-label">Kỹ năng kết nối cơ hội</span>
      <button type="button" className="career-motion-toggle" onClick={() => setPaused(!paused)} aria-label={paused ? 'Bật chuyển động nền' : 'Tạm dừng chuyển động nền'}>
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      </button>
    </div>
  )
}
