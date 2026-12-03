import type { Echo } from '../types/scan'

export const DEMO_ECHOES: Echo[] = [
  {
    id: 'demo-email',
    kind: 'email',
    label: 'Email address',
    detail: 'jamie.park@example.com',
    risk: 'high',
    status: 'found',
    bounds: { x: 0.12, y: 0.18, width: 0.29, height: 0.06 },
    source: 'text',
  },
  {
    id: 'demo-qr',
    kind: 'qr',
    label: 'QR code',
    detail: 'A code can hide a private link.',
    risk: 'medium',
    status: 'found',
    bounds: { x: 0.74, y: 0.63, width: 0.16, height: 0.22 },
    source: 'qr',
  },
  {
    id: 'demo-face',
    kind: 'face',
    label: 'Face',
    detail: 'A person can be identified.',
    risk: 'high',
    status: 'found',
    bounds: { x: 0.55, y: 0.14, width: 0.18, height: 0.29 },
    source: 'vision',
  },
]
