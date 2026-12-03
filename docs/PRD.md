# Afterimage — Product brief

## Outcome

Afterimage helps people remove private details from screenshots before sharing them.

**Hook:** Your picture remembers. Afterimage shows every trace, then clears it.

The product is a browser app. A person drops an image, watches a local scan, reviews each privacy leak, removes them, and exports a safe copy. The image never leaves the device.

## Why it can win Costume Contest

The eerie design is the function. Every “echo” is a real detected leak. The spectral sweep is the scan progress. The fading ghost marks show what was removed. If the spooky layer is removed, the app loses its main way of explaining risk.

It targets all five judging areas:

| Area | Proof |
|---|---|
| Impact | Prevents accidental sharing of faces, contact details, QR links, secrets, and metadata |
| Kiro | Specs, steering, hooks, agents, and property tests live in `/.kiro` |
| Design | One clear flow with a finished, accessible visual system |
| Idea | Privacy leaks become visible “afterimages” that can be cleared |
| Presentation | The full before-to-safe-copy story fits under three minutes |

## User

Someone about to share a screenshot in chat, a ticket, social media, or a document.

## Core flow

1. **Drop** — choose, paste, or drop PNG, JPEG, or WebP.
2. **Witness** — a sweep checks the picture locally.
3. **Review** — each detected leak appears as an echo on the image and in a short list.
4. **Clear** — choose blur, pixels, or a solid cover. Add a manual area when detection misses one.
5. **Verify** — the image scans again. Remaining echoes stay visible.
6. **Export** — download a safe PNG. The app forgets the source on refresh.

## Detection

| Detector | Finds | Method |
|---|---|---|
| Text | email, phone, token-like strings, coordinates | Tesseract.js OCR plus strict patterns |
| Face | faces | MediaPipe face detector |
| Code | QR codes | jsQR |
| File | GPS and device metadata | exifr |
| Person | anything missed | manual rectangle tool |

No image or detected text is sent to a server.

## Visual rule

The chosen direction is **Evidence Table**.

- Deep blue-green work surface, bone text, spectral mint, warning amber.
- No glass cards, purple gradients, fake terminal, red horror wash, or Halloween clip art.
- The source image is always the largest object.
- Echo marks breathe only while unresolved.
- Cleared marks collapse into a thin ring, then stop moving.
- Reduced-motion mode replaces sweeps and breathing with fixed states.

## Completion rules

- A first-time user can export a redacted image without instructions.
- The scan finds the seeded email, phone, QR code, face, and GPS metadata samples.
- Every finding maps to one image area or one file fact.
- Exported pixels match the selected cover mode.
- The app works without sign-in or a backend.
- Keyboard and screen-reader users can complete the whole flow.
- Contrast meets WCAG AA.
- The main flow works at 360 px and 1440 px widths.
- Tests cover patterns, coordinate transforms, redaction pixels, and file limits.

## Scope

### In

Local image scan, findings list, canvas marks, three cover modes, manual marks, re-scan, PNG export, demo sample, privacy note, responsive and accessible states.

### Out

Accounts, cloud storage, batch files, video, PDF, browser extension, generative AI, remote APIs, and collaboration.

## Submission

- New public GitHub repository with MIT license.
- Root `/.kiro` directory committed.
- Live public app.
- Public YouTube demo under three minutes.
- English Devpost text and Kiro build story.

## Deadline

Official deadline: 2026-12-05 07:00 KST. Freeze the product before recording.
