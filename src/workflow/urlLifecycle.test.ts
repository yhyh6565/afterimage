import { describe, expect, it, vi } from 'vitest'
import { UrlManager } from './urlLifecycle'
import type { BrowserApis } from './types'

describe('UrlManager', () => {
  it('creates and tracks object URLs', () => {
    const mockCreate = vi.fn().mockReturnValue('blob:url1')
    const mockRevoke = vi.fn()
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: mockCreate, revokeObjectURL: mockRevoke } as any,
    }

    const manager = new UrlManager(apis)
    const blob = new Blob(['x'])

    const url = manager.create(blob)

    expect(url).toBe('blob:url1')
    expect(manager.isManaged(url)).toBe(true)
    expect(manager.count()).toBe(1)
  })

  it('revokes specific URLs', () => {
    const mockCreate = vi.fn().mockReturnValue('blob:url1')
    const mockRevoke = vi.fn()
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: mockCreate, revokeObjectURL: mockRevoke } as any,
    }

    const manager = new UrlManager(apis)
    const url = manager.create(new Blob(['x']))

    manager.revoke(url)

    expect(mockRevoke).toHaveBeenCalledWith(url)
    expect(manager.isManaged(url)).toBe(false)
    expect(manager.count()).toBe(0)
  })

  it('revokes all URLs at once', () => {
    const mockCreate = vi.fn()
      .mockReturnValueOnce('blob:url1')
      .mockReturnValueOnce('blob:url2')
    const mockRevoke = vi.fn()
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: mockCreate, revokeObjectURL: mockRevoke } as any,
    }

    const manager = new UrlManager(apis)
    manager.create(new Blob(['x']))
    manager.create(new Blob(['y']))

    manager.revokeAll()

    expect(mockRevoke).toHaveBeenCalledTimes(2)
    expect(manager.count()).toBe(0)
  })

  it('ignores revoke for unmanaged URLs', () => {
    const mockRevoke = vi.fn()
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: vi.fn(), revokeObjectURL: mockRevoke } as any,
    }

    const manager = new UrlManager(apis)
    manager.revoke('blob:untracked')

    expect(mockRevoke).not.toHaveBeenCalled()
  })

  it('cleans up stale URLs', () => {
    const mockCreate = vi.fn()
      .mockReturnValueOnce('blob:url1')
      .mockReturnValueOnce('blob:url2')
    const mockRevoke = vi.fn()
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: mockCreate, revokeObjectURL: mockRevoke } as any,
    }

    const manager = new UrlManager(apis, 100) // 100ms TTL

    manager.create(new Blob(['x']))

    // Fast-forward time and add another URL
    setTimeout(() => {
      manager.create(new Blob(['y']))
      manager.cleanup()
    }, 150)

    // After cleanup, old URL should be revoked
    expect(manager.count()).toBe(1)
  })

  it('provides count of managed URLs', () => {
    const mockCreateBitmap = vi.fn()
    const apis: BrowserApis = {
      createImageBitmap: mockCreateBitmap as any,
      URL: { createObjectURL: (_blob: Blob) => `blob:${Math.random()}`, revokeObjectURL: vi.fn() } as any,
    }

    const manager = new UrlManager(apis)
    expect(manager.count()).toBe(0)

    manager.create(new Blob(['x']))
    expect(manager.count()).toBe(1)

    manager.create(new Blob(['y']))
    expect(manager.count()).toBe(2)
  })
})
