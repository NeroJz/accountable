import { afterEach, expect, test, vi } from 'vitest'
import { stubFetch } from '../test-utils'
import { api, ApiError } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFailure(status: number, body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) }),
  )
}

test('GET returns the parsed JSON from under /api', async () => {
  const fetch = stubFetch([{ id: 1 }])
  expect(await api('/deals')).toEqual([{ id: 1 }])
  expect(fetch).toHaveBeenCalledWith('/api/deals', {
    method: 'GET',
    headers: undefined,
    body: undefined,
  })
})

test('a body is sent as JSON with the method given', async () => {
  const fetch = stubFetch({ id: 2 })
  await api('/deals', { method: 'POST', body: { title: 'Renewal' } })
  expect(fetch).toHaveBeenCalledWith('/api/deals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"title":"Renewal"}',
  })
})

test('no content gives undefined', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 }))
  expect(await api('/deals/1', { method: 'DELETE' })).toBeUndefined()
})

test('a failure throws the message the backend gave, with the status', async () => {
  stubFailure(404, { detail: 'Deal not found' })
  const error = await api('/deals/9').catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status: 404, message: 'Deal not found' })
})

test('validation errors are joined into one message', async () => {
  stubFailure(422, { detail: [{ msg: 'Title is required' }, {}] })
  await expect(api('/deals', { method: 'POST', body: {} })).rejects.toThrow(
    'Title is required. Invalid value',
  )
})

test('a failure without a usable body gives a generic message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error()) }),
  )
  await expect(api('/deals')).rejects.toThrow('Something went wrong')
})
