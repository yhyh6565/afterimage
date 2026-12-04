# Afterimage

**Your picture remembers. Afterimage shows every trace, then clears it.**

[Try Afterimage](https://yhyh6565.github.io/afterimage/) · Built for the Kiroween 2026 Costume Contest with Kiro

![Afterimage scan results](docs/submission/images/demo-results.png)

Afterimage is a local screenshot privacy scanner. It finds faces, email addresses, phone numbers, coordinates, secret-like text, QR codes, and hidden photo metadata before a picture is shared. Each finding appears over the exact source area. Cover it with a solid block, blur, or pixels, verify the edited copy, and download a metadata-free PNG.

## Privacy

- No backend, account, analytics, or upload endpoint.
- Image pixels and detected values stay in the browser.
- OCR language data, WebAssembly, and the face model are bundled and served from the app origin.
- QR payloads and metadata values never enter UI text or logs.
- Export re-encodes source-size pixels into a new PNG, stripping original EXIF metadata.

## Checks

| Check | Local tool |
|---|---|
| Faces | MediaPipe BlazeFace |
| Email, phone, coordinates, secret-like text | Tesseract OCR + strict patterns |
| QR location | jsQR |
| GPS, device, software, owner, serial, time | exifr |
| Anything missed | Manual area tool |

## Run

```bash
npm install
npm run dev
```

## Verify

```bash
npm test
npm run typecheck
npm run build
```

The current suite has 85 tests across scanner, workflow, geometry, editor, export, and first-screen behavior.

## Record the live demo

```bash
npm run record:demo
```

The Playwright script records the deployed app’s demo, cover, verification, and download flow in real Chrome.

## Kiro workflow

The root `/.kiro` directory contains the product steering, technical steering, and core-flow requirements. Kiro Crew agents worked in isolated git worktrees on scan and editor code, then context-free agents reviewed first-use behavior and privacy promises. Findings were fixed through small tested pull requests.

Submission copy, the blog article, screenshots, and the final checklist live in [`docs/submission/`](docs/submission/README.md).

## License

MIT. Third-party notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
