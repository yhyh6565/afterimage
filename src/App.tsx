import { useState, useEffect } from 'react'
import { Eye, LockKeyhole } from 'lucide-react'
import { FileInput } from './ui/FileInput'
import { ScanProgress } from './ui/ScanProgress'
import { EchoCanvas } from './ui/EchoCanvas'
import { EchoList } from './ui/EchoList'
import { Toolbar } from './ui/Toolbar'
import type { Echo, ImageDocument, ScanProgress as Progress, Redaction, Bounds } from './types/scan'

type AppState = 'idle' | 'scanning' | 'results'

export default function App() {
  const [state, setState] = useState<AppState>('idle')
  const [document, setDocument] = useState<ImageDocument | null>(null)
  const [progress, setProgress] = useState<Progress>({
    stage: 'idle',
    value: 0,
    message: '',
  })
  const [echoes, setEchoes] = useState<Echo[]>([])
  const [redactions, setRedactions] = useState<Redaction[]>([])
  const [manualMode, setManualMode] = useState(false)
  const [nextEchoId, setNextEchoId] = useState(1)

  useEffect(() => {
    return () => {
      if (document?.sourceUrl) {
        URL.revokeObjectURL(document.sourceUrl)
      }
    }
  }, [document])

  const handleFile = async (file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const doc: ImageDocument = {
        file,
        sourceUrl: url,
        width: img.width,
        height: img.height,
        name: file.name,
      }
      setDocument(doc)
      setState('scanning')
      startScan(doc)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      alert('Could not load the image. Please try another file.')
    }
    img.src = url
  }

  const startScan = async (doc: ImageDocument) => {
    // Simulate scan stages
    const stages: Progress[] = [
      { stage: 'loading', value: 0.1, message: 'Loading image…' },
      { stage: 'vision', value: 0.3, message: 'Looking for faces…' },
      { stage: 'text', value: 0.5, message: 'Reading text…' },
      { stage: 'codes', value: 0.7, message: 'Checking codes…' },
      { stage: 'metadata', value: 0.9, message: 'Reading file data…' },
      { stage: 'complete', value: 1.0, message: 'Scan complete.' },
    ]

    for (const stage of stages) {
      setProgress(stage)
      await new Promise((resolve) => setTimeout(resolve, 400))
    }

    // Mock results - real scan would come from scan module
    const mockEchoes: Echo[] = [
      {
        id: 'echo-1',
        kind: 'email',
        label: 'Email address',
        detail: 'example@domain.com found in text',
        risk: 'high',
        status: 'found',
        bounds: { x: 0.15, y: 0.2, width: 0.25, height: 0.08 },
        source: 'text',
      },
      {
        id: 'echo-2',
        kind: 'face',
        label: 'Face',
        detail: 'A person can be identified',
        risk: 'high',
        status: 'found',
        bounds: { x: 0.6, y: 0.15, width: 0.18, height: 0.3 },
        source: 'vision',
      },
    ]

    setEchoes(mockEchoes)
    setState('results')
    setProgress({ stage: 'idle', value: 0, message: '' })
  }

  const handleRedact = (echoId: string, mode: 'solid' | 'blur' | 'pixelate') => {
    const echo = echoes.find((e) => e.id === echoId)
    if (!echo?.bounds) return

    setRedactions((prev) => {
      const existing = prev.find((r) => r.echoId === echoId)
      if (existing) {
        return prev.map((r) => (r.echoId === echoId ? { ...r, mode } : r))
      }
      return [...prev, { echoId, bounds: echo.bounds!, mode }]
    })
  }

  const handleManualArea = (bounds: Bounds) => {
    const id = `manual-${nextEchoId}`
    setNextEchoId((n) => n + 1)

    const newEcho: Echo = {
      id,
      kind: 'custom',
      label: 'Manual area',
      detail: 'Added by hand',
      risk: 'medium',
      status: 'found',
      bounds,
      source: 'manual',
    }

    setEchoes((prev) => [...prev, newEcho])
    setRedactions((prev) => [...prev, { echoId: id, bounds, mode: 'solid' }])
    setManualMode(false)
  }

  const handleCoverAll = () => {
    const newRedactions = echoes
      .filter((e) => e.bounds)
      .map((e) => ({
        echoId: e.id,
        bounds: e.bounds!,
        mode: 'solid' as const,
      }))
    setRedactions(newRedactions)
  }

  const handleRescan = () => {
    if (!document) return
    setState('scanning')
    startScan(document)
  }

  const handleExport = async () => {
    if (!document) return

    const canvas = window.document.createElement('canvas')
    canvas.width = document.width
    canvas.height = document.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0)

      // Apply all redactions
      redactions.forEach((r) => {
        const x = r.bounds.x * document.width
        const y = r.bounds.y * document.height
        const w = r.bounds.width * document.width
        const h = r.bounds.height * document.height

        if (r.mode === 'solid') {
          ctx.fillStyle = '#071413'
          ctx.fillRect(x, y, w, h)
        } else if (r.mode === 'blur') {
          ctx.filter = 'blur(20px)'
          ctx.drawImage(canvas, x, y, w, h, x, y, w, h)
          ctx.filter = 'none'
        } else if (r.mode === 'pixelate') {
          const pixelSize = 16
          ctx.imageSmoothingEnabled = false
          const small = Math.ceil(w / pixelSize)
          const smallH = Math.ceil(h / pixelSize)
          ctx.drawImage(canvas, x, y, w, h, x, y, small, smallH)
          ctx.drawImage(canvas, x, y, small, smallH, x, y, w, h)
          ctx.imageSmoothingEnabled = true
        }
      })

      canvas.toBlob((blob: Blob | null) => {
        if (!blob) return
        const url = URL.createObjectURL(blob)
        const a = window.document.createElement('a')
        a.href = url
        a.download = `afterimage-${document.name}`
        a.click()
        URL.revokeObjectURL(url)
      }, 'image/png')
    }
    img.src = document.sourceUrl
  }

  const handleReset = () => {
    if (document?.sourceUrl) {
      URL.revokeObjectURL(document.sourceUrl)
    }
    setDocument(null)
    setEchoes([])
    setRedactions([])
    setManualMode(false)
    setState('idle')
    setNextEchoId(1)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Afterimage home">
          <Eye aria-hidden="true" />
          <span>Afterimage</span>
        </a>
        <p>
          <LockKeyhole aria-hidden="true" /> Stays on this device
        </p>
      </header>

      {state === 'idle' && <FileInput onFile={handleFile} />}

      {state === 'scanning' && document && (
        <ScanProgress progress={progress} imageUrl={document.sourceUrl} />
      )}

      {state === 'results' && document && (
        <>
          <Toolbar
            hasEchoes={echoes.length > 0}
            hasRedactions={redactions.length > 0}
            manualMode={manualMode}
            onToggleManual={() => setManualMode(!manualMode)}
            onCoverAll={handleCoverAll}
            onRescan={handleRescan}
            onExport={handleExport}
            onReset={handleReset}
          />
          <section className="results-layout">
            <EchoCanvas
              imageUrl={document.sourceUrl}
              imageWidth={document.width}
              imageHeight={document.height}
              echoes={echoes}
              redactions={redactions}
              manualMode={manualMode}
              onManualArea={handleManualArea}
              onEchoClick={(id) => {
                const echo = echoes.find((e) => e.id === id)
                if (echo?.bounds && !redactions.find((r) => r.echoId === id)) {
                  handleRedact(id, 'solid')
                }
              }}
            />
            <EchoList echoes={echoes} redactions={redactions} onRedact={handleRedact} />
          </section>
        </>
      )}
    </main>
  )
}
