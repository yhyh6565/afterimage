import { describe, expect, it, vi } from 'vitest'
import { runScanPipeline, type Detector, type ScanContext } from './pipeline'

const context = { file: new File(['x'], 'x.png'), width: 10, height: 10 } satisfies ScanContext

describe('runScanPipeline', () => {
  it('keeps partial results and hides detector errors', async () => {
    const result = await runScanPipeline(context, [
      { id: 'broken', run: vi.fn(() => { throw new Error('private content') }) },
      { id: 'ok', run: () => [{ id: 'b', kind: 'qr', label: 'QR', detail: 'Code', risk: 'medium', status: 'found', source: 'qr' }] },
    ])
    expect(result.result.echoes).toHaveLength(1)
    expect(result.warnings).toEqual([{ detectorId: 'broken', message: 'This check could not finish.' }])
    expect(JSON.stringify(result)).not.toContain('private content')
  })

  it('orders findings the same way each time', async () => {
    const detector: Detector = { id: 'mixed', run: () => [
      { id: 'z', kind: 'qr', label: 'QR', detail: 'Code', risk: 'low', status: 'found', source: 'qr' },
      { id: 'a', kind: 'email', label: 'Email', detail: 'Mail', risk: 'high', status: 'found', source: 'text' },
    ] }
    const first = await runScanPipeline(context, [detector])
    const second = await runScanPipeline(context, [detector])
    expect(first.result.echoes.map((echo) => echo.id)).toEqual(['a', 'z'])
    expect(second.result.echoes.map((echo) => echo.id)).toEqual(['a', 'z'])
  })
})
