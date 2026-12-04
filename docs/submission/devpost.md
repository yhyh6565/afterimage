# Afterimage — Devpost submission

## Project name

Afterimage

## Tagline

Your picture remembers. Find and clear private traces before sharing.

## Category

Costume Contest

## Elevator pitch

Afterimage is a local screenshot privacy scanner. Drop a PNG, JPEG, or WebP and it checks for faces, email addresses, phone numbers, coordinates, secret-like text, QR codes, and hidden photo metadata. Each finding appears as an eerie “afterimage” over the exact source area. Cover it with a solid block, blur, or pixels, verify the safe copy, and download a metadata-free PNG. Images and detected values never leave the device.

## Inspiration

Screenshots escape their original context easily. A support ticket can expose an email address. A shared event pass can reveal a phone number and QR code. A photo can keep GPS coordinates and device details after the visible content looks harmless.

Most redaction tools begin after the user already knows what to hide. Afterimage begins one step earlier: it helps people notice what the picture still remembers.

The Costume Contest theme shaped the interface itself. The eerie layer is not decoration. Every glowing outline maps to a real privacy finding, the sweep shows real scan progress, and a mark becomes quiet only after the source pixels are covered.

## What it does

1. Choose, paste, or drop a PNG, JPEG, or WebP up to 20 MB and 24 megapixels.
2. Afterimage checks the file locally for:
   - faces with MediaPipe BlazeFace;
   - email, phone, coordinate, and token-like text with Tesseract OCR and strict patterns;
   - QR codes with jsQR;
   - GPS, device, software, owner, serial, and capture-time metadata with exifr.
3. Findings appear as “echoes” on the picture and in an ordered review list.
4. Pick solid, blur, or pixelate for each area, cover all findings at once, or draw a manual area.
5. Re-scan the edited pixels to check the safe copy.
6. Download a source-size PNG. Re-encoding through Canvas strips the original EXIF metadata.

There is no account, backend, analytics service, or upload endpoint. OCR language data, WebAssembly, and the face model ship from the same origin as the app.

## How we built it

Afterimage is a static React 19 and TypeScript app built with Vite. The scan engine and editor are separate:

- `src/scan/` contains deterministic text matching, OCR coordinate mapping, QR detection, metadata conversion, face detection, and partial-result handling.
- `src/editor/` owns normalized geometry, letterbox-aware manual selection, stable redaction order, Canvas rendering, and PNG export.
- `src/workflow/` validates files, manages object URLs, joins detectors, sanitizes errors, enforces deadlines, and preserves partial results.
- `src/ui/` renders the Evidence Table interface.

All coordinates are normalized from 0 to 1, so a finding can move between OCR pixels, responsive previews, manual pointer input, and source-size export without losing alignment.

Long-running checks are independent. A stalled face or OCR model does not block metadata, QR, manual coverage, or export. A bundled sample pass provides truthful known annotations so judges can test the complete editing flow immediately; real uploads run through the local detector pipeline.

## How Kiro was used

Kiro was part of the whole build process, not a final code-completion step.

### Specs and steering

The root `/.kiro` directory contains the product and technical rules plus the core-flow requirements. Steering kept every agent aligned on three invariants:

- the image is always the main object;
- eerie effects must communicate real state;
- image pixels, OCR text, QR payloads, and metadata values must never enter logs or remote services.

### Kiro Crew

Kiro Crew split independent work into isolated git worktrees. One agent built the scan engine while another built source-size redaction and export. Later, separate agents built the workflow and the complete UI. Shared types and product rules were written first, so the branches joined cleanly.

### Context-free reviews

Fresh agents received no project memory or design rationale. A first-time user review examined discoverability and plain language. A separate privacy review attacked network requests, cancellation, object URL cleanup, metadata stripping, and redaction strength. Their findings led to bundled OCR assets, stronger blur, a 24-megapixel cap, visible download confirmation, better narrow-screen copy, and bounded partial results.

### Iteration from real evidence

Kiro then drove the live GitHub Pages build through real Chrome. Video recording exposed hangs that unit tests did not: duplicate image decoding, model startup, and OCR asset naming. Each finding became a small tested pull request. The final repository has 20 merged pull requests and 85 passing tests.

## Challenges

### Keeping “local” honest

Tesseract and MediaPipe default to remote model paths. That would not upload the image, but it would still make network calls during a scan. We bundled the OCR worker, core, English data, vision WebAssembly, and BlazeFace model and verified their final Vite asset paths.

### Hiding pixels rather than drawing a preview

A CSS overlay can look redacted while the downloaded source still contains the secret. Afterimage renders every selected area onto a source-size Canvas, then creates a new PNG from those pixels. The editor rounds bounds outward so a cover never shrinks during coordinate conversion.

### Failure without a dead end

Browser ML can be slow or unsupported. Detector failures become generic warnings, never user data. Other checks continue, and manual coverage remains available. Object URLs and workers are cleaned up when the user resets or cancels.

## Accomplishments

- A coherent privacy tool where the Costume Contest design carries function.
- Local OCR, QR, metadata, face detection, and source-size redaction.
- No account, backend, analytics, image upload, or detected-value logging.
- Responsive desktop and mobile layouts.
- Keyboard labels, live status text, focus states, and reduced-motion support.
- 85 automated tests across 16 test files.
- A reproducible Chrome recording script and a 24.8-second final demo video.
- Automatic test, build, and GitHub Pages deployment on every main-branch change.

## What we learned

A privacy promise covers more than API calls. Model downloads, logging, object URLs, generated filenames, screenshots, and demo fixtures all belong to the threat model.

We also learned that a passing test suite is not enough for browser ML. Real recordings revealed timing and decode behavior that jsdom could not. The most useful design decision was to make partial results and manual coverage first-class, rather than treating detector failure as a blank error page.

## What’s next

- Add more OCR language packs without changing the local-only model.
- Add a browser extension for one-click checks before pasting into tickets and chats.
- Add optional redaction presets for support, recruiting, education, and event operations.
- Measure detector latency and memory on a wider set of phones.

## Built with

React 19, TypeScript, Vite, Canvas 2D, Tesseract.js, MediaPipe Tasks Vision, BlazeFace, exifr, jsQR, Vitest, Testing Library, Playwright, GitHub Actions, GitHub Pages, Kiro, and Kiro Crew.

## Links

- Live app: https://yhyh6565.github.io/afterimage/
- GitHub: https://github.com/yhyh6565/afterimage
- Demo video: [ADD PUBLIC YOUTUBE URL]
- Build article: [ADD PUBLISHED BLOG URL]
