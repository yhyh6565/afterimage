import { ScanLine, Upload } from 'lucide-react'
import { useRef, type DragEvent, type ChangeEvent, type ClipboardEvent } from 'react'

interface FileInputProps {
  onFile: (file: File) => void
}

const MAX_SIZE = 20 * 1024 * 1024
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']

export function FileInput({ onFile }: FileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File | null) => {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      alert('Please choose a PNG, JPEG, or WebP image.')
      return
    }
    if (file.size > MAX_SIZE) {
      alert('File is too large. Maximum size is 20 MB.')
      return
    }
    onFile(file)
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0] ?? null)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    handleFile(e.dataTransfer.files[0] ?? null)
  }

  const handlePaste = (e: ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items)
    const imageItem = items.find((item) => item.type.startsWith('image/'))
    if (imageItem) {
      const file = imageItem.getAsFile()
      handleFile(file)
    }
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="eyebrow">Screenshot privacy check</p>
      <h1 id="hero-title">Your picture remembers.</h1>
      <p>Find the private traces before someone else does.</p>
      <div
        className="dropzone"
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onPaste={handlePaste}
        tabIndex={0}
        role="button"
        aria-label="Drop, paste, or choose an image"
      >
        <Upload aria-hidden="true" />
        <p>
          <strong>Drop an image here</strong> or paste from clipboard
        </p>
        <button
          className="primary"
          type="button"
          onClick={() => inputRef.current?.click()}
        >
          <ScanLine aria-hidden="true" /> Choose a picture
        </button>
        <p className="formats">PNG, JPEG, or WebP · 20 MB max</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleChange}
          className="visually-hidden"
          aria-label="Choose image file"
        />
      </div>
    </section>
  )
}
