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

export async function readOcrEchoes(file: Blob): Promise<Echo[]> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng')
  try {
    const { data } = await worker.recognize(file, {}, { blocks: true })
    const lines: OcrLine[] = []
    for (const block of data.blocks ?? []) {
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
