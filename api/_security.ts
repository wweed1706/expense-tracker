export interface AuthResult {
  authenticated: boolean
  identity: string
  errorResponse?: Response
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSec: number
}

interface RateBucket {
  timestamps: number[]
  expiresAt: number
}

const SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}

const MAX_TRACKED_IDENTITIES = 2_000
const rateBuckets = new Map<string, RateBucket>()

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return Response.json(body, {
    status,
    headers: {
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  })
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = request.headers.get('x-real-ip')?.trim()
  return realIp || 'unknown'
}

export function verifySameOrigin(request: Request): Response | null {
  const origin = request.headers.get('origin')
  if (!origin) {
    return null
  }

  let originHost: string
  try {
    originHost = new URL(origin).host.toLowerCase()
  } catch {
    return jsonResponse(
      { code: 'FORBIDDEN_ORIGIN', error: 'Origin không hợp lệ.' },
      403,
    )
  }

  const allowedEnv = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

  if (allowedEnv.includes(origin.toLowerCase()) || allowedEnv.includes(originHost)) {
    return null
  }

  const expectedHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    ?.trim()
    .toLowerCase()

  if (!expectedHost) {
    try {
      const reqHost = new URL(request.url).host.toLowerCase()
      if (reqHost === originHost) return null
    } catch {
      // Ignore invalid synthetic URLs
    }
  } else if (expectedHost === originHost) {
    return null
  }

  return jsonResponse(
    { code: 'FORBIDDEN_ORIGIN', error: 'Yêu cầu bị từ chối do khác tên miền (CSRF protection).' },
    403,
  )
}

function getSupabaseServerConfig(): { url: string; anonKey: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim()

  if (url.startsWith('http') && anonKey.length > 20) {
    return { url, anonKey }
  }
  return null
}

export async function authenticateRequest(request: Request): Promise<AuthResult> {
  const ip = getClientIp(request)
  const supabaseCfg = getSupabaseServerConfig()
  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : ''

  if (!supabaseCfg) {
    if (process.env.REQUIRE_API_AUTH === 'true') {
      return {
        authenticated: false,
        identity: `ip:${ip}`,
        errorResponse: jsonResponse(
          {
            code: 'AUTH_NOT_CONFIGURED',
            error: 'Chưa cấu hình SUPABASE_URL / SUPABASE_ANON_KEY để xác thực API.',
          },
          503,
        ),
      }
    }
    return {
      authenticated: false,
      identity: `ip:${ip}`,
    }
  }

  if (!token) {
    return {
      authenticated: false,
      identity: `ip:${ip}`,
      errorResponse: jsonResponse(
        {
          code: 'UNAUTHORIZED',
          error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
        },
        401,
      ),
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5_000)
  const signal = request.signal
    ? AbortSignal.any([controller.signal, request.signal])
    : controller.signal

  try {
    const res = await fetch(`${supabaseCfg.url}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: supabaseCfg.anonKey,
        Authorization: `Bearer ${token}`,
      },
      signal,
    })

    if (!res.ok) {
      return {
        authenticated: false,
        identity: `ip:${ip}`,
        errorResponse: jsonResponse(
          {
            code: 'UNAUTHORIZED',
            error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
          },
          401,
        ),
      }
    }

    const user = (await res.json()) as { id?: string }
    if (!user?.id) {
      return {
        authenticated: false,
        identity: `ip:${ip}`,
        errorResponse: jsonResponse(
          { code: 'UNAUTHORIZED', error: 'Không xác thực được tài khoản người dùng.' },
          401,
        ),
      }
    }

    return {
      authenticated: true,
      identity: `user:${user.id}`,
    }
  } catch (err) {
    console.error('[api/auth] Failed to verify Supabase token:', err instanceof Error ? err.message : err)
    return {
      authenticated: false,
      identity: `ip:${ip}`,
      errorResponse: jsonResponse(
        {
          code: 'AUTH_UPSTREAM_ERROR',
          error: 'Không thể xác thực phiên đăng nhập lúc này. Vui lòng thử lại.',
        },
        503,
      ),
    }
  } finally {
    clearTimeout(timer)
  }
}

export function checkRateLimit(
  identity: string,
  scope: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const key = `${scope}:${identity}`

  // Periodic pruning so memory remains strictly bounded across warm invocations
  if (rateBuckets.size > MAX_TRACKED_IDENTITIES) {
    for (const [k, bucket] of rateBuckets) {
      if (bucket.expiresAt <= now) {
        rateBuckets.delete(k)
      }
    }
    if (rateBuckets.size > MAX_TRACKED_IDENTITIES) {
      const oldestKey = rateBuckets.keys().next().value
      if (oldestKey) rateBuckets.delete(oldestKey)
    }
  }

  const cutoff = now - windowMs
  const existing = rateBuckets.get(key)
  const activeTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : []

  if (activeTimestamps.length >= maxRequests) {
    const oldestInWindow = activeTimestamps[0] ?? now
    const retryAfterSec = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000))
    rateBuckets.set(key, {
      timestamps: activeTimestamps,
      expiresAt: now + windowMs,
    })
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    }
  }

  activeTimestamps.push(now)
  rateBuckets.set(key, {
    timestamps: activeTimestamps,
    expiresAt: now + windowMs,
  })

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - activeTimestamps.length),
    retryAfterSec: 0,
  }
}

export function resetRateLimitsForTests(): void {
  rateBuckets.clear()
}

export async function readJsonBody<T>(
  request: Request,
  maxBytes: number,
): Promise<{ data?: T; errorResponse?: Response }> {
  const contentLengthHeader = request.headers.get('content-length')
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader)
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      return {
        errorResponse: jsonResponse(
          {
            code: 'PAYLOAD_TOO_LARGE',
            error: `Dữ liệu gửi lên vượt quá giới hạn cho phép (${Math.round(maxBytes / 1024)} KB).`,
          },
          413,
        ),
      }
    }
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    return {
      errorResponse: jsonResponse(
        { code: 'INVALID_BODY', error: 'Không thể đọc dữ liệu yêu cầu.' },
        400,
      ),
    }
  }

  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    return {
      errorResponse: jsonResponse(
        {
          code: 'PAYLOAD_TOO_LARGE',
          error: `Dữ liệu gửi lên vượt quá giới hạn cho phép (${Math.round(maxBytes / 1024)} KB).`,
        },
        413,
      ),
    }
  }

  if (!rawText.trim()) {
    return { data: {} as T }
  }

  try {
    const parsed = JSON.parse(rawText) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        errorResponse: jsonResponse(
          { code: 'INVALID_JSON', error: 'Payload JSON phải là một object hợp lệ.' },
          400,
        ),
      }
    }
    return { data: parsed as T }
  } catch {
    return {
      errorResponse: jsonResponse(
        { code: 'INVALID_JSON', error: 'Định dạng JSON không hợp lệ.' },
        400,
      ),
    }
  }
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  let cleaned = ''
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    const isForbiddenControl =
      (code >= 0 && code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127
    cleaned += isForbiddenControl ? ' ' : value[i]
  }
  return cleaned.trim().slice(0, maxLength)
}

export function sanitizeFiniteNumber(
  value: unknown,
  fallback = 0,
  min = -1_000_000_000_000,
  max = 1_000_000_000_000,
): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, num))
}
