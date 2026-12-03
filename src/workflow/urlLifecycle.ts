/**
 * Object URL lifecycle management.
 * Creates and revokes URLs safely, preventing memory leaks and zombie URLs.
 */

import type { ObjectUrlRef, BrowserApis } from './types'

const DEFAULT_TTL = 24 * 60 * 60 * 1000 // 24 hours

export class UrlManager {
  private refs = new Map<string, ObjectUrlRef>()
  private ttl: number

  constructor(
    private apis: BrowserApis,
    ttl: number = DEFAULT_TTL,
  ) {
    this.ttl = ttl
  }

  /**
   * Create and track an object URL for a blob.
   * The URL is safe to pass around but must be revoked when done.
   */
  create(blob: Blob): string {
    const url = this.apis.URL.createObjectURL(blob)
    this.refs.set(url, { url, createdAt: Date.now() })
    return url
  }

  /**
   * Revoke a specific URL if it exists.
   */
  revoke(url: string): void {
    if (this.refs.has(url)) {
      this.apis.URL.revokeObjectURL(url)
      this.refs.delete(url)
    }
  }

  /**
   * Revoke all tracked URLs.
   */
  revokeAll(): void {
    for (const url of this.refs.keys()) {
      this.apis.URL.revokeObjectURL(url)
    }
    this.refs.clear()
  }

  /**
   * Clean up stale URLs (older than TTL).
   * Useful for long-running apps.
   */
  cleanup(): void {
    const now = Date.now()
    for (const [url, ref] of this.refs.entries()) {
      if (now - ref.createdAt > this.ttl) {
        this.apis.URL.revokeObjectURL(url)
        this.refs.delete(url)
      }
    }
  }

  /**
   * Check if a URL is managed by this manager.
   */
  isManaged(url: string): boolean {
    return this.refs.has(url)
  }

  /**
   * Get count of tracked URLs.
   */
  count(): number {
    return this.refs.size
  }
}
