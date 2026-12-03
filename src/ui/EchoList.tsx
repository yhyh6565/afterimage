import type { Echo, Redaction } from '../types/scan'
import { Check } from 'lucide-react'

interface EchoListProps {
  echoes: Echo[]
  redactions: Redaction[]
  onRedact: (echoId: string, mode: 'solid' | 'blur' | 'pixelate') => void
}

export function EchoList({ echoes, redactions, onRedact }: EchoListProps) {
  if (echoes.length === 0) {
    return (
      <aside className="echo-panel">
        <p className="no-echoes">No traces found. The picture looks safe.</p>
      </aside>
    )
  }

  return (
    <aside className="echo-panel">
      <h2 className="panel-title">
        {echoes.length === 1
          ? 'The picture remembers 1 thing.'
          : `The picture remembers ${echoes.length} things.`}
      </h2>
      <ol className="echo-list">
        {echoes.map((echo, index) => {
          const redaction = redactions.find((r) => r.echoId === echo.id)
          return (
            <li key={echo.id} className={redaction ? 'echo-item--cleared' : ''}>
              <span className="echo-number">{String(index + 1).padStart(2, '0')}</span>
              <div className="echo-info">
                <strong>{echo.label}</strong>
                <p>{echo.detail}</p>
                <div className="echo-actions">
                  <button
                    className={`mode-btn ${redaction?.mode === 'solid' ? 'mode-btn--active' : ''}`}
                    onClick={() => onRedact(echo.id, 'solid')}
                    aria-label="Cover with solid color"
                  >
                    {redaction?.mode === 'solid' && <Check size={14} aria-hidden="true" />}
                    Solid
                  </button>
                  <button
                    className={`mode-btn ${redaction?.mode === 'blur' ? 'mode-btn--active' : ''}`}
                    onClick={() => onRedact(echo.id, 'blur')}
                    aria-label="Blur this area"
                  >
                    {redaction?.mode === 'blur' && <Check size={14} aria-hidden="true" />}
                    Blur
                  </button>
                  <button
                    className={`mode-btn ${redaction?.mode === 'pixelate' ? 'mode-btn--active' : ''}`}
                    onClick={() => onRedact(echo.id, 'pixelate')}
                    aria-label="Pixelate this area"
                  >
                    {redaction?.mode === 'pixelate' && <Check size={14} aria-hidden="true" />}
                    Pixelate
                  </button>
                </div>
              </div>
              <small className={`risk-badge risk-badge--${echo.risk}`}>{echo.risk}</small>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
