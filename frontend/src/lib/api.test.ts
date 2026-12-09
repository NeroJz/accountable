import { afterEach, expect, test, vi } from 'vitest'
import { fakeAuth, setSession } from '../test-supabase'
import { stubFetch } from '../test-utils'
import { api, ApiError } from './api'
import { queryClient } from './queryClient'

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
    headers: { Authorization: 'Bearer test-token' },
    body: undefined,
  })
})

test('a body is sent as JSON with the method given', async () => {
  const fetch = stubFetch({ id: 2 })
  await api('/deals', { method: 'POST', body: { title: 'Renewal' } })
  expect(fetch).toHaveBeenCalledWith('/api/deals', {
    method: 'POST',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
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

test('no token is sent when signed out', async () => {
  setSession(null)
  const fetch = stubFetch([])
  await api('/deals')
  expect(fetch.mock.calls[0][1].headers).toEqual({})
})

test('a 401 signs out this browser and clears the cache (U4, U8)', async () => {
  queryClient.setQueryData(['deals'], [{ id: 1 }])
  stubFailure(401, { detail: 'Not signed in' })
  await expect(api('/deals')).rejects.toMatchObject({ status: 401 })
  expect(fakeAuth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  expect(fakeAuth.session).toBeNull()
  expect(queryClient.getQueryData(['deals'])).toBeUndefined()
})

test('other failures do not sign out', async () => {
  stubFailure(404, { detail: 'Deal not found' })
  await expect(api('/deals/9')).rejects.toThrow('Deal not found')
  expect(fakeAuth.signOut).not.toHaveBeenCalled()
})
