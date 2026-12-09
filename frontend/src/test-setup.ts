import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { fakeAuth, resetAuth } from './test-supabase'

// The real supabase-js is never loaded in unit tests; the app gets a stand-in.
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: fakeAuth }) }))

beforeEach(() => resetAuth())
afterEach(cleanup)

// jsdom lacks the layout and pointer APIs that Radix and cmdk call.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.scrollIntoView = () => {}
Element.prototype.hasPointerCapture = () => false
Element.prototype.releasePointerCapture = () => {}

// jsdom has no matchMedia; the device is light unless a test says otherwise.
window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof window.matchMedia
