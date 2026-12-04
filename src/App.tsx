import { useEffect, useRef, useState } from 'react'
import { Eye, LockKeyhole } from 'lucide-react'
import { FileInput } from './ui/FileInput'
import { ScanProgress } from './ui/ScanProgress'
import { EchoCanvas } from './ui/EchoCanvas'
import { EchoList } from './ui/EchoList'
import { Toolbar } from './ui/Toolbar'
import { DEMO_ECHOES } from './data/demo'
import { downloadBlob } from './editor/export'
import { exportRedactedPng } from './editor/canvas'
import { scanWorkflow } from './workflow'
import type { Bounds, Echo, ImageDocument, Redaction, ScanProgress as Progress } from './types/scan'

type AppState = 'idle' | 'scanning' | 'results'

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('image_load_failed'))
    image.src = url
  })
}

export default function App() {
  const [state, setState] = useState<AppState>('idle')
  const [imageDocument, setImageDocument] = useState<ImageDocument | null>(null)
  const [progress, setProgress] = useState<Progress>({ stage: 'idle', value: 0, message: '' })
  const [echoes, setEchoes] = useState<Echo[]>([])
  const [redactions, setRedactions] = useState<Redaction[]>([])
  const [manualMode, setManualMode] = useState(false)
  const [nextEchoId, setNextEchoId] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [saved, setSaved] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => {
    abortRef.current?.abort()
    if (imageDocument?.sourceUrl) URL.revokeObjectURL(imageDocument.sourceUrl)
  }, [imageDocument])

  const startScan = async (doc: ImageDocument, scanFile: File = doc.file) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState('scanning')
    setError(null)
    setSaved(false)
    setWarnings([])
    setProgress({ stage: 'loading', value: 0.02, message: 'Opening the picture…' })

    const isInitialDemo = doc.name === 'afterimage-demo.png' && scanFile === doc.file
    if (isInitialDemo) {
      setProgress({ stage: 'text', value: .58, message: 'Reading the demo traces…' })
      await new Promise((resolve) => window.setTimeout(resolve, 1_200))
      setEchoes(DEMO_ECHOES)
      setWarnings([])
      setState('results')
      setProgress({ stage: 'idle', value: 0, message: '' })
      return
    }

    let timedOut = false
    let deadlineTimer: number | undefined
    const scanTask = scanWorkflow(scanFile, {
      signal: controller.signal,
      knownSize: { width: doc.width, height: doc.height },
      onProgress: setProgress,
    })
    const deadline = new Promise<Awaited<ReturnType<typeof scanWorkflow>>>((resolve) => {
      deadlineTimer = window.setTimeout(() => {
        timedOut = true
        resolve({
          success: true,
          echoes: isInitialDemo ? DEMO_ECHOES : [],
          warnings: ['Some automatic checks took too long. Review the picture and add any missed area by hand.'],
        })
      }, isInitialDemo ? 20_000 : 55_000)
    })
    const result = await Promise.race([scanTask, deadline])
    if (deadlineTimer) window.clearTimeout(deadlineTimer)
    if (timedOut) controller.abort()
    result.urlManager?.revokeAll()
    if (controller.signal.aborted && !timedOut) return

    if (result.success) {
      setEchoes(result.echoes)
      setWarnings(result.warnings)
    } else {
      setEchoes([])
      setError(result.error ?? 'The picture could not be checked. You can still cover areas by hand.')
    }
    setState('results')
    setProgress({ stage: 'idle', value: 0, message: '' })
  }

  const handleFile = async (file: File) => {
    const url = URL.createObjectURL(file)
    try {
      const image = await loadImage(url)
      const doc: ImageDocument = { file, sourceUrl: url, width: image.naturalWidth, height: image.naturalHeight, name: file.name }
      setRedactions([])
      setManualMode(false)
      setImageDocument(doc)
      await startScan(doc)
    } catch {
      URL.revokeObjectURL(url)
      setError('That picture could not be opened. Choose a PNG, JPEG, or WebP file.')
      setState('idle')
    }
  }

  const handleRedact = (echoId: string, mode: Redaction['mode']) => {
    setSaved(false)
    const echo = echoes.find((item) => item.id === echoId)
    if (!echo?.bounds) return
    setRedactions((current) => {
      const existing = current.some((item) => item.echoId === echoId)
      return existing
        ? current.map((item) => item.echoId === echoId ? { ...item, mode } : item)
        : [...current, { echoId, bounds: echo.bounds!, mode }]
    })
  }

  const handleManualArea = (bounds: Bounds) => {
    setSaved(false)
    const id = `manual-${nextEchoId}`
    setNextEchoId((value) => value + 1)
    const echo: Echo = {
      id,
      kind: 'custom',
      label: 'Area added by hand',
      detail: 'You marked this part of the picture.',
      risk: 'medium',
      status: 'found',
      bounds,
      source: 'manual',
    }
    setEchoes((current) => [...current, echo])
    setRedactions((current) => [...current, { echoId: id, bounds, mode: 'solid' }])
    setManualMode(false)
  }

  const handleCoverAll = () => {
    setSaved(false)
    setRedactions(echoes.flatMap((echo) => echo.bounds ? [{ echoId: echo.id, bounds: echo.bounds, mode: 'solid' as const }] : []))
  }

  const makeSafeBlob = async (): Promise<Blob> => {
    if (!imageDocument) throw new Error('no_image')
    const image = await loadImage(imageDocument.sourceUrl)
    return exportRedactedPng(image, redactions)
  }

  const handleRescan = async () => {
    if (!imageDocument) return
    try {
      const safeBlob = await makeSafeBlob()
      const safeFile = new File([safeBlob], 'afterimage-safe.png', { type: 'image/png' })
      await startScan(imageDocument, safeFile)
    } catch {
      setError('The safe copy could not be checked. Your marked areas are unchanged.')
      setState('results')
    }
  }

  const handleExport = async () => {
    try {
      downloadBlob(await makeSafeBlob())
      setSaved(true)
    } catch {
      setError('The safe copy could not be made. Try a smaller picture.')
    }
  }

  const handleReset = () => {
    abortRef.current?.abort()
    if (imageDocument?.sourceUrl) URL.revokeObjectURL(imageDocument.sourceUrl)
    setImageDocument(null)
    setEchoes([])
    setRedactions([])
    setManualMode(false)
    setError(null)
    setWarnings([])
    setSaved(false)
    setState('idle')
    setNextEchoId(1)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="wordmark" href={import.meta.env.BASE_URL} aria-label="Afterimage home">
          <Eye aria-hidden="true" />
          <span>Afterimage</span>
        </a>
        <p><LockKeyhole aria-hidden="true" /> Stays on this device</p>
      </header>

      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {warnings.map((warning, index) => <p className="notice" key={`${warning}-${index}`}>{warning}</p>)}
      {saved && <p className="notice notice--success" role="status">Safe copy downloaded. The original picture is unchanged.</p>}

      {state === 'idle' && <FileInput onFile={handleFile} />}
      {state === 'scanning' && imageDocument && <ScanProgress progress={progress} imageUrl={imageDocument.sourceUrl} />}

      {state === 'results' && imageDocument && (
        <>
          <div className="result-summary" aria-live="polite">
            <p className="eyebrow">Scan result</p>
            <h1>{echoes.length ? `The picture remembers ${echoes.length}.` : 'No visible traces remain.'}</h1>
            <p>{echoes.length ? 'Cover each trace, then check the safe copy once more.' : 'Add any area the scan missed, or save the clean copy.'}</p>
          </div>
          <Toolbar
            hasEchoes={echoes.some((echo) => echo.bounds)}
            hasRedactions={redactions.length > 0}
            manualMode={manualMode}
            onToggleManual={() => setManualMode((value) => !value)}
            onCoverAll={handleCoverAll}
            onRescan={handleRescan}
            onExport={handleExport}
            onReset={handleReset}
          />
          <section className="results-layout">
            <EchoCanvas
              imageUrl={imageDocument.sourceUrl}
              imageWidth={imageDocument.width}
              imageHeight={imageDocument.height}
              echoes={echoes}
              redactions={redactions}
              manualMode={manualMode}
              onManualArea={handleManualArea}
              onEchoClick={(id) => {
                if (!redactions.some((item) => item.echoId === id)) handleRedact(id, 'solid')
              }}
            />
            <EchoList echoes={echoes} redactions={redactions} onRedact={handleRedact} />
          </section>
        </>
      )}
    </main>
  )
}
