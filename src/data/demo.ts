import type { Echo } from '../types/scan'

export const DEMO_ECHOES: Echo[] = [
  {
    id: 'demo-email', kind: 'email', label: 'Email address',
    detail: 'An email can identify or contact someone.', risk: 'high', status: 'found', source: 'text',
    bounds: { x: .045, y: .295, width: .36, height: .055 },
  },
  {
    id: 'demo-phone', kind: 'phone', label: 'Phone number',
    detail: 'A phone number can identify or contact someone.', risk: 'high', status: 'found', source: 'text',
    bounds: { x: .045, y: .36, width: .27, height: .055 },
  },
  {
    id: 'demo-location', kind: 'location', label: 'Coordinates',
    detail: 'Coordinates can reveal an exact place.', risk: 'high', status: 'found', source: 'text',
    bounds: { x: .045, y: .64, width: .39, height: .055 },
  },
  {
    id: 'demo-secret', kind: 'secret', label: 'Secret-like text',
    detail: 'This text looks like a private access key.', risk: 'high', status: 'found', source: 'text',
    bounds: { x: .045, y: .755, width: .48, height: .055 },
  },
  {
    id: 'demo-qr', kind: 'qr', label: 'QR code',
    detail: 'A code can hide a private link or account.', risk: 'medium', status: 'found', source: 'qr',
    bounds: { x: .68, y: .235, width: .255, height: .38 },
  },
]
