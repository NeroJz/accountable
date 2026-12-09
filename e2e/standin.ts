/**
 * A local stand-in for the parts of Supabase Auth that supabase-js uses: password sign-in,
 * refresh, sign-out and the public signing keys. It makes its own key at start and signs real
 * tokens, so the app's sign-in and token check run exactly as they do against Supabase.
 *
 * Run with: node e2e/standin.ts <port>
 */
import { createServer } from 'node:http'
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto'

const port = Number(process.argv[2])
const origin = `http://127.0.0.1:${port}`
const KEY_ID = 'stand-in-key'
const USER = { email: 'demo@example.com', password: 'demo-password', id: randomUUID() }
const LIFETIME_SECONDS = 3600

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: KEY_ID, alg: 'ES256', use: 'sig' }] }
const refreshTokens = new Set<string>()

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url')
}

function accessToken(email: string, now: number): string {
  const header = base64url(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: KEY_ID }))
  const claims = base64url(
    JSON.stringify({
      iss: `${origin}/auth/v1`,
      aud: 'authenticated',
      sub: USER.id,
      email,
      role: 'authenticated',
      iat: now,
      exp: now + LIFETIME_SECONDS,
    }),
  )
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  })
  return `${header}.${claims}.${base64url(signature)}`
}

function session(email: string) {
  const now = Math.floor(Date.now() / 1000)
  const refresh = randomUUID()
  refreshTokens.add(refresh)
  return {
    access_token: accessToken(email, now),
    token_type: 'bearer',
    expires_in: LIFETIME_SECONDS,
    expires_at: now + LIFETIME_SECONDS,
    refresh_token: refresh,
    user: { id: USER.id, aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {}, created_at: new Date(now * 1000).toISOString() },
  }
}

async function readJson(request: import('node:http').IncomingMessage): Promise<Record<string, string>> {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk)
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', origin)
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Headers', '*')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  const reply = (status: number, body?: unknown) => {
    response.writeHead(status, { 'Content-Type': 'application/json' })
    response.end(body === undefined ? undefined : JSON.stringify(body))
  }

  if (request.method === 'OPTIONS') return reply(204)
  if (url.pathname === '/auth/v1/.well-known/jwks.json') return reply(200, jwks)
  if (url.pathname === '/auth/v1/logout') return reply(204)
  if (url.pathname === '/auth/v1/token' && request.method === 'POST') {
    const body = await readJson(request)
    if (url.searchParams.get('grant_type') === 'password') {
      if (body.email === USER.email && body.password === USER.password) return reply(200, session(USER.email))
      return reply(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
    }
    if (url.searchParams.get('grant_type') === 'refresh_token' && refreshTokens.delete(body.refresh_token)) {
      return reply(200, session(USER.email))
    }
    return reply(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' })
  }
  return reply(404, { msg: 'Not part of the stand-in' })
})

server.listen(port, '127.0.0.1', () => console.log(`Auth stand-in on ${origin}, sign in as ${USER.email}`))
