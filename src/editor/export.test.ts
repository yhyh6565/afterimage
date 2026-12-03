import { describe, expect, it } from 'vitest'
import { SAFE_EXPORT_NAME } from './export'

describe('safe export name', () => {
  it('does not reuse a source filename', () => {
    expect(SAFE_EXPORT_NAME).toBe('afterimage-safe.png')
  })
})
