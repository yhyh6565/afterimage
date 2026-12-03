import { Download, RotateCcw, Square, ScanLine } from 'lucide-react'

interface ToolbarProps {
  hasEchoes: boolean
  hasRedactions: boolean
  manualMode: boolean
  onToggleManual: () => void
  onCoverAll: () => void
  onRescan: () => void
  onExport: () => void
  onReset: () => void
}

export function Toolbar({
  hasEchoes,
  hasRedactions,
  manualMode,
  onToggleManual,
  onCoverAll,
  onRescan,
  onExport,
  onReset,
}: ToolbarProps) {
  return (
    <nav className="toolbar" aria-label="Image tools">
      <button
        className={`tool-btn ${manualMode ? 'tool-btn--active' : ''}`}
        onClick={onToggleManual}
        aria-pressed={manualMode}
        aria-label="Toggle manual area drawing"
      >
        <Square aria-hidden="true" />
        {manualMode ? 'Drawing mode' : 'Manual area'}
      </button>
      <button
        className="tool-btn"
        onClick={onCoverAll}
        disabled={!hasEchoes || hasRedactions}
        aria-label="Cover all traces with solid color"
      >
        Cover all
      </button>
      <button
        className="tool-btn"
        onClick={onRescan}
        disabled={!hasRedactions}
        aria-label="Re-scan the image"
      >
        <ScanLine aria-hidden="true" />
        Re-scan
      </button>
      <button
        className="tool-btn tool-btn--primary"
        onClick={onExport}
        disabled={!hasRedactions}
        aria-label="Download safe copy"
      >
        <Download aria-hidden="true" />
        Safe copy
      </button>
      <button className="tool-btn" onClick={onReset} aria-label="Start with new image">
        <RotateCcw aria-hidden="true" />
        New image
      </button>
    </nav>
  )
}
