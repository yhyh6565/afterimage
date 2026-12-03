export const SAFE_EXPORT_NAME = 'afterimage-safe.png'

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('The safe copy could not be made.'))
    }, 'image/png')
  })
}

export function downloadBlob(blob: Blob, filename = SAFE_EXPORT_NAME): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename === SAFE_EXPORT_NAME ? filename : SAFE_EXPORT_NAME
  link.click()
  URL.revokeObjectURL(url)
}
