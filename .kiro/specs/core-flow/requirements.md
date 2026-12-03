# Core flow requirements

## Upload

- Accept PNG, JPEG, and WebP files up to 20 MB.
- Reject other files with one plain error.
- Support picker, drag and drop, and clipboard paste.

## Scan

- Show each detector stage and one total progress value.
- Keep all processing on the device.
- Let the person stop a scan.
- Return useful partial findings if one detector fails.

## Review

- Link each visual mark and list row in both directions.
- State what was found and why sharing it can be risky.
- Support keyboard focus and screen-reader summaries.

## Clear

- Offer solid cover, blur, and pixels.
- Allow manual rectangles.
- Preserve the source aspect ratio at every viewport size.

## Export

- Re-scan before export.
- Export PNG at source dimensions.
- Never include the source filename, metadata, or detector text.
