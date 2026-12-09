import { accessToken, signOut } from './auth'

/** An error from the API, with the message the backend gave. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function messageFrom(detail: unknown): string {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail))
    return detail.map((d: { msg?: string }) => d.msg ?? 'Invalid value').join('. ')
  return 'Something went wrong'
}

/** Call the backend JSON API under /api. Throws ApiError on a failed response. */
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await accessToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  if (response.status === 401) await signOut()
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new ApiError(response.status, messageFrom(body.detail))
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
