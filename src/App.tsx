import { Eye, LockKeyhole, ScanLine } from 'lucide-react'
import { DEMO_ECHOES } from './data/demo'

export default function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Afterimage home">
          <Eye aria-hidden="true" />
          <span>Afterimage</span>
        </a>
        <p><LockKeyhole aria-hidden="true" /> Stays on this device</p>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">Screenshot privacy check</p>
        <h1 id="hero-title">Your picture remembers.</h1>
        <p>Find the private traces before someone else does.</p>
        <button className="primary" type="button">
          <ScanLine aria-hidden="true" /> Choose a picture
        </button>
        <p className="formats">PNG, JPEG, or WebP · 20 MB max</p>
      </section>

      <section className="preview" aria-label="Example scan result">
        <div className="specimen" aria-hidden="true">
          <span className="scanline" />
          {DEMO_ECHOES.map((echo) => (
            <span
              className={`echo echo--${echo.risk}`}
              key={echo.id}
              style={{
                left: `${(echo.bounds?.x ?? 0) * 100}%`,
                top: `${(echo.bounds?.y ?? 0) * 100}%`,
                width: `${(echo.bounds?.width ?? 0) * 100}%`,
                height: `${(echo.bounds?.height ?? 0) * 100}%`,
              }}
            />
          ))}
          <p>The picture remembers 3 things.</p>
        </div>
        <ol className="echo-list">
          {DEMO_ECHOES.map((echo, index) => (
            <li key={echo.id}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <strong>{echo.label}</strong>
                <p>{echo.detail}</p>
              </div>
              <small>{echo.risk}</small>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
