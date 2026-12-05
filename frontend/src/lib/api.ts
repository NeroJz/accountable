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
  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new ApiError(response.status, messageFrom(body.detail))
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
