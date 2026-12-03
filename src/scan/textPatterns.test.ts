import { describe, expect, it } from 'vitest'
import { detectSensitiveText } from './textPatterns'

describe('detectSensitiveText', () => {
  it('finds common private text in reading order', () => {
    const findings = detectSensitiveText('Mail me at jamie@example.com or +1 415-555-0198. Key sk-abcdefghijklmnop.')
    expect(findings.map((finding) => finding.kind)).toEqual(['email', 'phone', 'secret'])
  })

  it('finds coordinates without treating dates as places', () => {
    expect(detectSensitiveText('37.5665, 126.9780').map((finding) => finding.kind)).toEqual(['location'])
    expect(detectSensitiveText('2026-12-05')).toEqual([])
  })

  it('does not return short ordinary numbers', () => {
    expect(detectSensitiveText('Order 1234, room 12.')).toEqual([])
  })
})
