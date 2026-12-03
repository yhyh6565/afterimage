import type { ScanProgress as Progress } from '../types/scan'

interface ScanProgressProps {
  progress: Progress
  imageUrl: string
}

export function ScanProgress({ progress, imageUrl }: ScanProgressProps) {
  const percent = Math.round(progress.value * 100)

  return (
    <section className="scan-stage" aria-label="Scanning image">
      <div className="scan-container">
        <div className="scan-image-wrapper">
          <img src={imageUrl} alt="Image being scanned" className="scan-image" />
          <div
            className="scan-sweep"
            style={{ left: `${percent}%` }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Scan progress"
          />
        </div>
        <div className="scan-status">
          <p className="scan-message">{progress.message}</p>
          <p className="scan-percent" aria-live="polite">
            {percent}%
          </p>
        </div>
      </div>
    </section>
  )
}
