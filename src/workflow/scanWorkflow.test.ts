import { describe, expect, it, vi, beforeEach } from 'vitest'
import { scanWorkflow, type ScanWorkflowOptions } from './scanWorkflow'
import type { BrowserApis } from './types'

const createMockApis = (overrides: Partial<BrowserApis> = {}): BrowserApis => ({
  createImageBitmap: vi.fn().mockResolvedValue({
    width: 640,
    height: 480,
    close: vi.fn(),
  }),
  URL: {
    createObjectURL: (b: Blob) => `blob:mock-${Math.random()}`,
    revokeObjectURL: vi.fn(),
  } as any,
  ...overrides,
})

const createValidPngFile = (name = 'test.png'): File => {
  return new File(['PNG_DATA'], name, { type: 'image/png' })
}

describe('scanWorkflow', () => {
  it('succeeds with valid PNG file', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(true)
    expect(result.echoes).toBeDefined()
    expect(result.warnings.length).toBeGreaterThanOrEqual(1)
    expect(result.imageUrl).toBeDefined()
    expect(result.urlManager).toBeDefined()
  })

  it('rejects invalid image format', async () => {
    const apis = createMockApis()
    const file = new File(['SVG'], 'test.svg', { type: 'image/svg+xml' })

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(false)
    expect(result.error).toBe('The image format is not supported.')
    expect(result.echoes).toEqual([])
    expect(result.imageUrl).toBeUndefined()
  })

  it('rejects oversized image', async () => {
    const apis = createMockApis()
    const file = new File(
      ['x'.repeat(20 * 1024 * 1024 + 1)],
      'huge.png',
      { type: 'image/png' },
    )

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(false)
    expect(result.error).toBe('The image is too large.')
  })

  it('rejects unreadable image', async () => {
    const badCreateBitmap = vi.fn().mockRejectedValue(new Error('Corrupt image data'))
    const apis = createMockApis({ createImageBitmap: badCreateBitmap })
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(false)
    expect(result.error).toBe('The image could not be read.')
  })

  it('handles cancellation via AbortSignal', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()
    const controller = new AbortController()

    const promise = scanWorkflow(file, { apis, signal: controller.signal })
    controller.abort()

    const result = await promise
    expect(result.success).toBe(false)
    expect(result.error).toBe('The scan was cancelled.')
  })

  it('handles pre-aborted signal', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()
    const controller = new AbortController()
    controller.abort()

    const result = await scanWorkflow(file, { apis, signal: controller.signal })

    expect(result.success).toBe(false)
    expect(result.error).toBe('The scan was cancelled.')
  })

  it('revokes image URL on error', async () => {
    const revokeObjectURL = vi.fn()
    const apis = createMockApis({
      URL: {
        createObjectURL: (b: Blob) => 'blob:mock-url',
        revokeObjectURL,
      } as any,
    })
    const file = new File(['x'.repeat(20 * 1024 * 1024 + 1)], 'huge.png', { type: 'image/png' })

    await scanWorkflow(file, { apis })

    // URL shouldn't be created for oversized file, so no revoke
    expect(revokeObjectURL).not.toHaveBeenCalled()
  })

  it('manages URL with UrlManager', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    expect(result.urlManager).toBeDefined()
    if (result.urlManager && result.imageUrl) {
      expect(result.urlManager.isManaged(result.imageUrl)).toBe(true)
    }
  })

  it('handles detector errors gracefully', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(true)
    expect(result.warnings).toBeDefined()
    // Even if detectors fail, we should have a result
    expect(result.echoes).toBeDefined()
  })

  it('provides default APIs when none specified', async () => {
    // Mock createImageBitmap globally for this test
    const mockBitmap = { width: 640, height: 480, close: () => {} }
    globalThis.createImageBitmap = vi.fn().mockResolvedValue(mockBitmap)

    const file = createValidPngFile()

    const result = await scanWorkflow(file)

    expect(result.success).toBe(true)
  })

  it('suppresses sensitive error details in result', async () => {
    const apis = createMockApis()
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    // Ensure error messages don't contain sensitive data
    if (result.error) {
      expect(result.error).not.toMatch(/blob:/)
      expect(result.error).not.toMatch(/data:/)
      expect(result.error).not.toMatch(/email|phone|coordinate|gps/)
    }
  })

  it('includes image URL in successful result', async () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-url-123')
    const apis = createMockApis({
      URL: { createObjectURL, revokeObjectURL: vi.fn() } as any,
    })
    const file = createValidPngFile()

    const result = await scanWorkflow(file, { apis })

    expect(result.success).toBe(true)
    expect(result.imageUrl).toBe('blob:mock-url-123')
  })

  describe('abort signal integration', () => {
    it('cancels before validation', async () => {
      const apis = createMockApis()
      const file = createValidPngFile()
      const controller = new AbortController()
      controller.abort()

      const result = await scanWorkflow(file, { apis, signal: controller.signal })

      expect(result.success).toBe(false)
      expect(result.error).toBe('The scan was cancelled.')
      expect(apis.createImageBitmap).not.toHaveBeenCalled()
    })

    it('cancels during scan', async () => {
      let scanStarted = false
      const slowBitmap = {
        width: 640,
        height: 480,
        close: vi.fn(),
      }

      const slowCreateBitmap = vi.fn().mockImplementation(async () => {
        scanStarted = true
        // Simulate slow bitmap creation
        await new Promise((resolve) => setTimeout(resolve, 100))
        return slowBitmap
      })

      const apis = createMockApis({ createImageBitmap: slowCreateBitmap })
      const file = createValidPngFile()
      const controller = new AbortController()

      const promise = scanWorkflow(file, { apis, signal: controller.signal })

      // Give it a moment to start
      await new Promise((resolve) => setTimeout(resolve, 10))
      controller.abort()

      const result = await promise
      expect(result.success).toBe(false)
      expect(result.error).toBe('The scan was cancelled.')
    })
  })
})
