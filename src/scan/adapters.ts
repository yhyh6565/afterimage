import workerPath from '../../node_modules/tesseract.js/dist/worker.min.js?url'
import corePath from '../../node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import englishModelPath from '../../node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import type { Echo } from '../types/scan'
import { metadataToEchoes } from './metadata'
import { ocrLinesToEchoes, type OcrLine } from './ocr'
import { detectQrCode } from './qr'

export async function readImageData(file: Blob): Promise<ImageData> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Canvas 2D is not available')
    context.drawImage(bitmap, 0, 0)
    return context.getImageData(0, 0, bitmap.width, bitmap.height)
  } finally {
    bitmap.close()
  }
}

export async function readMetadataEchoes(file: Blob): Promise<Echo[]> {
  const exifr = (await import('exifr')).default
  const metadata = await exifr.parse(file, { gps: true, tiff: true, exif: true })
  return metadataToEchoes(metadata ?? {})
}

export async function readQrEchoes(file: Blob): Promise<Echo[]> {
  return detectQrCode(await readImageData(file))
}

export async function readOcrEchoes(file: Blob, signal?: AbortSignal): Promise<Echo[]> {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return []
  const [{ createWorker, OEM }, modelResponse] = await Promise.all([
    import('tesseract.js'),
    fetch(englishModelPath),
  ])
  if (!modelResponse.ok) throw new Error('The local text reader could not start.')
  const model = new Uint8Array(await modelResponse.arrayBuffer())
  const worker = await createWorker([{ code: 'eng', data: model }], OEM.LSTM_ONLY, { workerPath, corePath })

  try {
    if (signal?.aborted) throw new Error('scan_cancelled')
    const recognition = worker.recognize(file, {}, { blocks: true })
    const result = signal
      ? await Promise.race([
          recognition,
          new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Error('scan_cancelled')), { once: true })),
        ])
      : await recognition

    const lines: OcrLine[] = []
    for (const block of result.data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) lines.push({ text: line.text, bbox: line.bbox })
      }
    }
    const image = await createImageBitmap(file)
    try {
      return ocrLinesToEchoes(lines, image.width, image.height)
    } finally {
      image.close()
    }
  } finally {
    await worker.terminate()
  }
}
