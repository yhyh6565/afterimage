import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { renderRedacted } from '../editor/canvas'
import { dragToBounds, type Point } from '../editor/geometry'
import type { Bounds, Echo, Redaction } from '../types/scan'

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

export function EchoCanvas({ imageUrl, imageWidth, imageHeight, echoes, redactions, manualMode, onManualArea, onEchoClick }: EchoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const startRef = useRef<Point | null>(null)
  const [drawing, setDrawing] = useState<Bounds | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const image = new Image()
    image.onload = () => {
      image.width = imageWidth
      image.height = imageHeight
      const redacted = renderRedacted(image, redactions)
      canvas.width = imageWidth
      canvas.height = imageHeight
      context.clearRect(0, 0, imageWidth, imageHeight)
      context.drawImage(redacted, 0, 0)
    }
    image.src = imageUrl
  }, [imageUrl, imageWidth, imageHeight, redactions])

  const pointFromEvent = (event: PointerEvent): Point | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const boundsBetween = (start: Point, end: Point): Bounds | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return dragToBounds(start, end, { width: rect.width, height: rect.height }, { width: imageWidth, height: imageHeight })
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!manualMode) return
    const point = pointFromEvent(event)
    if (!point) return
    event.currentTarget.setPointerCapture(event.pointerId)
    startRef.current = point
    setDrawing(null)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!manualMode || !startRef.current) return
    const point = pointFromEvent(event)
    if (point) setDrawing(boundsBetween(startRef.current, point))
  }

  const finishDrawing = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (drawing && drawing.width > .01 && drawing.height > .01) onManualArea?.(drawing)
    startRef.current = null
    setDrawing(null)
  }

  return (
    <div
      className={`canvas-container ${manualMode ? 'canvas-container--drawing' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrawing}
      onPointerCancel={finishDrawing}
    >
      <canvas ref={canvasRef} className="result-canvas" aria-label="Picture with privacy covers" />
      {echoes.filter((echo) => echo.bounds).map((echo) => {
        const cleared = redactions.some((redaction) => redaction.echoId === echo.id)
        return (
          <button
            key={echo.id}
            className={`echo-mark ${cleared ? 'echo-mark--cleared' : ''} echo-mark--${echo.risk}`}
            style={{ left: `${echo.bounds!.x * 100}%`, top: `${echo.bounds!.y * 100}%`, width: `${echo.bounds!.width * 100}%`, height: `${echo.bounds!.height * 100}%` }}
            onClick={() => !manualMode && onEchoClick?.(echo.id)}
            aria-label={`${echo.label}. ${echo.detail}`}
            disabled={manualMode}
          />
        )
      })}
      {drawing && <div className="drawing-rect" style={{ left: `${drawing.x * 100}%`, top: `${drawing.y * 100}%`, width: `${drawing.width * 100}%`, height: `${drawing.height * 100}%` }} />}
    </div>
  )
}
