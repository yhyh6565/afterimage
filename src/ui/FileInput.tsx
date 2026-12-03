import { useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent } from 'react'
import { LockKeyhole, ScanLine, Upload } from 'lucide-react'

interface FileInputProps { onFile: (file: File) => void }

const MAX_SIZE = 20 * 1024 * 1024
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']

export function FileInput({ onFile }: FileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = (file: File | null) => {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP picture.')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('That picture is over 20 MB. Choose a smaller copy.')
      return
    }
    setError(null)
    onFile(file)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => handleFile(event.target.files?.[0] ?? null)
  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    handleFile(event.dataTransfer.files[0] ?? null)
  }
  const handlePaste = (event: ClipboardEvent) => {
    const imageItem = Array.from(event.clipboardData.items).find((item) => item.type.startsWith('image/'))
    if (imageItem) handleFile(imageItem.getAsFile())
    else setError('The clipboard does not contain a picture.')
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="eyebrow">Screenshot privacy check</p>
      <h1 id="hero-title">Your picture remembers.</h1>
      <p>Find emails, phone numbers, locations, and hidden codes before sharing.</p>
      <p className="privacy-promise"><LockKeyhole aria-hidden="true" /> No upload. Everything stays in this tab.</p>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <div
        className="dropzone"
        onDrop={handleDrop}
        onDragOver={(event) => event.preventDefault()}
        onPaste={handlePaste}
        tabIndex={0}
        role="button"
        aria-label="Drop, paste, or choose a picture"
      >
        <Upload aria-hidden="true" />
        <p><strong>Drop a picture here</strong> or paste from clipboard</p>
        <button className="primary" type="button" onClick={() => inputRef.current?.click()}>
          <ScanLine aria-hidden="true" /> Choose a picture
        </button>
        <p className="formats">PNG, JPEG, or WebP · 20 MB max</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleChange}
          className="visually-hidden"
          aria-label="Choose picture file"
        />
      </div>
    </section>
  )
}
