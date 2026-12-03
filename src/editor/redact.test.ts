import { describe, expect, it } from 'vitest'
import { stableRedactions } from './redact'

describe('stableRedactions', () => {
  it('uses a stable order without changing the source array', () => {
    const input = [
      { echoId: 'z', bounds: { x: 0, y: 0, width: .1, height: .1 }, mode: 'solid' as const },
      { echoId: 'a', bounds: { x: 0, y: 0, width: .1, height: .1 }, mode: 'blur' as const },
    ]
    expect(stableRedactions(input).map((item) => item.echoId)).toEqual(['a', 'z'])
    expect(input.map((item) => item.echoId)).toEqual(['z', 'a'])
  })
})
