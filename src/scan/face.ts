import wasmLoaderPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'
import wasmBinaryPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import modelAssetPath from '../assets/blaze_face_short_range.tflite?url'
import type { Echo } from '../types/scan'

export interface FaceBox { originX: number; originY: number; width: number; height: number }

export function faceBoxesToEchoes(boxes: FaceBox[], image: { width: number; height: number }): Echo[] {
  if (image.width <= 0 || image.height <= 0) return []
  return boxes.flatMap((box, index) => {
    const left = Math.max(0, Math.min(image.width, box.originX))
    const top = Math.max(0, Math.min(image.height, box.originY))
    const right = Math.max(left, Math.min(image.width, box.originX + box.width))
    const bottom = Math.max(top, Math.min(image.height, box.originY + box.height))
    if (right <= left || bottom <= top) return []
    return [{
      id: `vision-face-${index + 1}`,
      kind: 'face' as const,
      label: 'Face',
      detail: 'A person can be identified from this picture.',
      risk: 'high' as const,
      status: 'found' as const,
      bounds: { x: left / image.width, y: top / image.height, width: (right - left) / image.width, height: (bottom - top) / image.height },
      source: 'vision' as const,
    }]
  })
}

export async function readFaceEchoes(file: Blob, signal?: AbortSignal): Promise<Echo[]> {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return []
  const bitmap = await createImageBitmap(file)
  let detector: { detect: (image: ImageBitmap) => { detections: Array<{ boundingBox?: FaceBox }> }; close: () => void } | undefined

  try {
    if (signal?.aborted) throw new Error('scan_cancelled')
    const { FaceDetector } = await import('@mediapipe/tasks-vision')
    const detectorPromise = FaceDetector.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      { baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', minDetectionConfidence: 0.5 },
    ).then((created) => {
      if (signal?.aborted) created.close()
      return created
    })
    detector = signal
      ? await Promise.race([
          detectorPromise,
          new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Error('scan_cancelled')), { once: true })),
        ])
      : await detectorPromise
    if (signal?.aborted) throw new Error('scan_cancelled')
    const boxes = detector.detect(bitmap).detections.flatMap((detection) => detection.boundingBox ? [detection.boundingBox] : [])
    return faceBoxesToEchoes(boxes, bitmap)
  } finally {
    detector?.close()
    bitmap.close()
  }
}
