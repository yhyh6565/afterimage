# The screenshot remembers: building a local privacy scanner with Kiro

*This article was written for the Kiroween 2026 hackathon, Costume Contest category.*

![Afterimage home screen](./images/home-desktop.png)

A screenshot feels temporary. It is usually made for one task: show a bug, share a receipt, send an event pass, or explain what happened on a screen.

The file is less temporary than the moment.

It can keep an email address in a corner, a phone number under a name, a QR code that still opens a private link, or GPS and device details that are not visible at all. Once the picture leaves its original chat or ticket, those details travel with it.

I built **Afterimage** to add one small pause before sharing.

> Your picture remembers. Afterimage shows every trace, then clears it.

Afterimage runs in the browser. You drop a PNG, JPEG, or WebP. It looks for private traces, marks each one on the source image, and lets you cover it with a solid block, blur, or pixels. You can add a manual area for anything automation misses, verify the edited copy, and download a new metadata-free PNG.

There is no account. There is no backend. The picture and the detected values never leave the device.

## The costume had to be the function

The Kiroween Costume Contest asks for a memorable eerie interface whose design improves the app’s function. That last part became the main product rule.

I did not want a normal utility with ghosts pasted around the edges. In Afterimage, the haunting is the information model:

- a glowing outline is a real detected leak;
- the moving sweep is real scan progress;
- the phrase “the picture remembers” is the number of unresolved findings;
- a mark becomes quiet only when the underlying pixels are covered;
- the final image is re-scanned before export.

Take away the eerie layer and the user loses the map of what needs attention. That made the visual direction easier to judge. If an effect could not name the state it represented, it did not ship.

![Demo scan results](./images/demo-results.png)

## What Afterimage checks

The scanner combines several local checks:

- **Faces:** MediaPipe BlazeFace returns face bounds.
- **Visible text:** Tesseract OCR returns words and pixel boxes. Strict patterns then find email addresses, phone numbers, coordinates, and token-like strings.
- **QR codes:** jsQR returns the code bounds. Afterimage deliberately discards the payload.
- **File metadata:** exifr checks for GPS, device, software, owner, serial, and capture-time fields. The UI reports the kind of metadata, never its private value.

Each detector returns the same `Echo` shape. Coordinates are normalized from 0 to 1. That lets OCR pixels, responsive browser previews, pointer drags, and full-size export use one shared geometry.

The editor maps each selected echo to a `Redaction`:

```ts
interface Redaction {
  echoId: string
  bounds: { x: number; y: number; width: number; height: number }
  mode: 'solid' | 'blur' | 'pixelate'
}
```

The final PNG is not the source file with decorations layered on top. Afterimage draws the source at its original dimensions, applies every redaction to those pixels, then asks Canvas for a new PNG blob. Re-encoding removes the original EXIF metadata.

## Local-first is more than “no upload API”

The first security review found a subtle problem. Tesseract and MediaPipe use remote model locations by default. The picture was not being uploaded, but a scan could still contact an external CDN to fetch language data or WebAssembly.

That did not match the promise.

The production build now serves all runtime pieces from the same origin:

- the Tesseract worker;
- the OCR WebAssembly core;
- compressed English language data;
- MediaPipe vision WebAssembly;
- the BlazeFace model.

The app also has no analytics, local storage, account system, or server endpoint. Errors contain generic detector names, not OCR text, QR contents, metadata values, image data, or blob URLs.

This changed how I thought about privacy. The question is not only “where does the image go?” It is also “what does the act of scanning reveal, what survives in logs, and what temporary files remain?”

## Building with Kiro

Kiro shaped both the product and the way it was built.

The repository started with product and technical steering in `/.kiro`. The rules were short and strict:

- keep the picture as the largest object;
- make every eerie effect carry real state;
- never upload or log image pixels and detected values;
- use normalized coordinates across detector, UI, and export code.

The core flow was written as a spec before the implementation split. That gave independent Kiro Crew agents one shared contract.

One agent owned `src/scan/`. Another owned `src/editor/`. They worked in separate git worktrees, so they could move in parallel without mixing commits. The scan agent built text patterns, OCR mapping, QR and metadata adapters, and partial-result behavior. The editor agent built geometry, manual drag conversion, three redaction modes, and PNG export.

A later pair built the workflow and the complete Evidence Table interface. The main session integrated them, ran the full suite, and fixed the gaps between their APIs.

## Reviews without the builder’s context

The most useful review agents were intentionally given less information.

A first-time user reviewer received only the live URL and one goal: upload a picture, hide the private traces, and save a safe PNG. A separate privacy reviewer received the product promise and the repository, but not the design rationale.

They returned different findings:

- a clean image still needed an enabled download button;
- blocking browser alerts should become inline errors;
- the local-only promise needed bundled model assets;
- OCR cancellation had to terminate its worker;
- blur needed a stronger source snapshot;
- decoded image dimensions needed a 24-megapixel cap;
- mobile helper text needed shorter lines;
- a completed download needed visible confirmation.

Each finding became a small pull request with a test or live check.

## The browser found what unit tests missed

The final test suite has 85 tests. It covers pattern matching, coordinate transforms, metadata value suppression, stable ordering, cancellation, URL cleanup, validation, partial results, and export naming.

The browser still found more.

A real Chrome recording exposed three failures that jsdom did not:

1. a valid PNG could load in an image element while `createImageBitmap` stayed pending;
2. model startup could outlive a scan cancellation;
3. Tesseract expected its language model at a stable filename, not a hashed imported asset name.

The fixes were not to add longer spinners. The app now reuses dimensions from the image that the user already sees, gives every long detector a deadline, preserves partial results, and keeps manual coverage available.

The bundled demo uses known annotations that match its fake data. It is not passed off as a detector benchmark. It exists so judges can test the complete editing flow immediately. Real uploads still use the local pipeline.

## A small product, finished end to end

Afterimage is intentionally narrow. It does not store a library, sync accounts, process video, or promise that automation catches every secret.

It does one thing:

1. show what the picture remembers;
2. let the person cover it at the source;
3. make a safer copy.

![Safe copy after redaction](./images/safe-copy.png)

The final app works on desktop and narrow screens, honors reduced motion, uses keyboard labels and live status text, and deploys through GitHub Actions to GitHub Pages. The build is open source under MIT.

The visual idea began as a spooky metaphor. The strongest version became a practical privacy rule: a leak should stay visible until the actual pixels are gone.

## Try it

- Live app: https://yhyh6565.github.io/afterimage/
- Source: https://github.com/yhyh6565/afterimage
- Demo: [ADD PUBLIC YOUTUBE URL]

Afterimage was built with Kiro and Kiro Crew for Kiroween 2026.
