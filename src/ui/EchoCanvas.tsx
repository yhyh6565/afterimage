import { useRef, useEffect, useState, type MouseEvent } from 'react'
import type { Echo, Bounds, Redaction } from '../types/scan'

interface EchoCanvasProps {
  imageUrl: string
  imageWidth: number
  imageHeight: number
  echoes: Echo[]
  redactions: Redaction[]
  manualMode: boolean
  onManualArea?: (bounds: Bounds) => void
  onEchoClick?: (echoId: string) => void
}

export function EchoCanvas({
  imageUrl,
  imageWidth,
  imageHeight,
  echoes,
  redactions,
  manualMode,
  onManualArea,
  onEchoClick,
}: EchoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [drawing, setDrawing] = useState<Bounds | null>(null)
  const [displayScale, setDisplayScale] = useState(1)

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return
      const containerWidth = containerRef.current.clientWidth
      const scale = Math.min(containerWidth / imageWidth, 1)
      setDisplayScale(scale)
    }
    updateScale()
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [imageWidth])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      canvas.width = imageWidth
      canvas.height = imageHeight
      ctx.drawImage(img, 0, 0)

      // Apply redactions
      redactions.forEach((r) => {
        const x = r.bounds.x * imageWidth
        const y = r.bounds.y * imageHeight
        const w = r.bounds.width * imageWidth
        const h = r.bounds.height * imageHeight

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
    }
    img.src = imageUrl
  }, [imageUrl, imageWidth, imageHeight, redactions])

  const handleMouseDown = (e: MouseEvent) => {
    if (!manualMode || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / (imageWidth * displayScale)
    const y = (e.clientY - rect.top) / (imageHeight * displayScale)
    setDrawing({ x, y, width: 0, height: 0 })
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (!drawing || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / (imageWidth * displayScale)
    const y = (e.clientY - rect.top) / (imageHeight * displayScale)
    setDrawing({
      x: Math.min(drawing.x, x),
      y: Math.min(drawing.y, y),
      width: Math.abs(x - drawing.x),
      height: Math.abs(y - drawing.y),
    })
  }

  const handleMouseUp = () => {
    if (drawing && onManualArea && drawing.width > 0.01 && drawing.height > 0.01) {
      onManualArea(drawing)
    }
    setDrawing(null)
  }

  const handleEchoClick = (echoId: string) => {
    if (!manualMode && onEchoClick) {
      onEchoClick(echoId)
    }
  }

  return (
    <div
      ref={containerRef}
      className="canvas-container"
      style={{ cursor: manualMode ? 'crosshair' : 'default' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <canvas
        ref={canvasRef}
        className="result-canvas"
        style={{
          width: `${imageWidth * displayScale}px`,
          height: `${imageHeight * displayScale}px`,
        }}
      />
      {echoes
        .filter((e) => e.bounds)
        .map((echo) => {
          const isCleared = redactions.some((r) => r.echoId === echo.id)
          return (
            <button
              key={echo.id}
              className={`echo-mark ${isCleared ? 'echo-mark--cleared' : ''} echo-mark--${echo.risk}`}
              style={{
                left: `${echo.bounds!.x * 100}%`,
                top: `${echo.bounds!.y * 100}%`,
                width: `${echo.bounds!.width * 100}%`,
                height: `${echo.bounds!.height * 100}%`,
              }}
              onClick={() => handleEchoClick(echo.id)}
              aria-label={`${echo.label}: ${echo.detail}`}
              disabled={manualMode}
            />
          )
        })}
      {drawing && (
        <div
          className="drawing-rect"
          style={{
            left: `${drawing.x * 100}%`,
            top: `${drawing.y * 100}%`,
            width: `${drawing.width * 100}%`,
            height: `${drawing.height * 100}%`,
          }}
        />
      )}
    </div>
  )
}
