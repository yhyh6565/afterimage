# Technical steering

- React 19, TypeScript strict, Vite.
- Browser-only processing. No backend and no analytics.
- Detector outputs use `Echo` from `src/types/scan.ts`.
- Image coordinates are normalized from 0 to 1.
- Revoke every object URL when its image leaves state.
- Run heavy detection in workers when practical.
- Do not log image pixels, OCR text, EXIF values, or exported blobs.
- Tests cover pure transforms and detector patterns before UI snapshots.
