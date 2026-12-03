import { describe, expect, it } from 'vitest'
import { metadataToEchoes } from './metadata'

describe('metadataToEchoes', () => {
  it('reports categories without copying private values', () => {
    const echoes = metadataToEchoes({ latitude: 37.5, longitude: 127, Model: 'Private Phone', DateTimeOriginal: '2026:12:03' })
    expect(echoes.map((echo) => echo.id)).toEqual(['metadata-location', 'metadata-device', 'metadata-time'])
    expect(JSON.stringify(echoes)).not.toContain('Private Phone')
    expect(JSON.stringify(echoes)).not.toContain('37.5')
  })

  it('returns no findings for empty metadata', () => {
    expect(metadataToEchoes({})).toEqual([])
  })
})
