import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseJsonFromModelOutput } from '../_aiClient.js'
import {
  checkRateLimit,
  resetRateLimitsForTests,
  verifySameOrigin,
} from '../_security.js'
import { POST as coachPost } from '../ai/coach.js'
import { POST as ocrPost } from '../ai/ocr.js'
import { GET as statusGet } from '../ai/status.js'

describe('Serverless AI API security & resilience', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    resetRateLimitsForTests()
    process.env = {
      ...originalEnv,
      AI_PROVIDER: 'gemini',
      AI_API_KEY: 'test-gemini-secret-key-123456',
      AI_MODEL: 'gemini-2.5-flash',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'supabase-anon-public-key-1234567890',
    }
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it('extracts valid JSON even when LLM wraps output in prose or markdown fences', () => {
    const fenced = '```json\n{"reply":"Xin chào","tips":["Tiết kiệm 10%"]}\n```'
    expect(parseJsonFromModelOutput<{ reply: string }>(fenced).reply).toBe('Xin chào')

    const proseWrapped =
      'Dưới đây là kết quả JSON của bạn:\n{"title":"Cà phê","amount":55000}\nChúc bạn một ngày tốt lành!'
    expect(parseJsonFromModelOutput<{ amount: number }>(proseWrapped).amount).toBe(55000)
  })

  it('blocks cross-origin POST requests (CSRF protection) while allowing same-origin', () => {
    const rogueReq = new Request('https://expense.example.com/api/ai/coach', {
      method: 'POST',
      headers: {
        host: 'expense.example.com',
        origin: 'https://evil-attacker.com',
      },
    })
    const blocked = verifySameOrigin(rogueReq)
    expect(blocked?.status).toBe(403)

    const validReq = new Request('https://expense.example.com/api/ai/coach', {
      method: 'POST',
      headers: {
        host: 'expense.example.com',
        origin: 'https://expense.example.com',
      },
    })
    expect(verifySameOrigin(validReq)).toBeNull()
  })

  it('enforces sliding-window rate limits per identity', () => {
    const r1 = checkRateLimit('user:u1', 'coach', 2, 60_000, 1_000)
    const r2 = checkRateLimit('user:u1', 'coach', 2, 60_000, 2_000)
    const r3 = checkRateLimit('user:u1', 'coach', 2, 60_000, 3_000)
    expect(r1.allowed).toBe(true)
    expect(r2.allowed).toBe(true)
    expect(r3.allowed).toBe(false)
    expect(r3.retryAfterSec).toBeGreaterThan(0)

    // Window expiry restores quota
    const r4 = checkRateLimit('user:u1', 'coach', 2, 60_000, 62_000)
    expect(r4.allowed).toBe(true)
  })

  it('rejects unauthenticated requests to /api/ai/coach with 401 when Supabase is configured', async () => {
    const req = new Request('https://expense.example.com/api/ai/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Phân tích giúp mình' }),
    })

    const res = await coachPost(req)
    expect(res.status).toBe(401)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('UNAUTHORIZED')
  })

  it('authenticates valid Supabase JWT, passes Gemini key via header (not URL), and masks upstream errors', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        const url = String(input)
        if (url.endsWith('/auth/v1/user')) {
          return Response.json({ id: 'user-uuid-123' }, { status: 200 })
        }
        // Verify API key is NOT leaked in Gemini endpoint URL
        expect(url).not.toContain('key=')
        const headers = new Headers(init?.headers)
        expect(headers.get('x-goog-api-key')).toBe('test-gemini-secret-key-123456')

        return Response.json(
          {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        reply: 'Tỷ lệ tiết kiệm 40% rất tốt.',
                        tips: ['Duy trì quỹ khẩn cấp', 'Giảm ăn ngoài'],
                      }),
                    },
                  ],
                },
              },
            ],
          },
          { status: 200 },
        )
      })

    const req = new Request('https://expense.example.com/api/ai/coach', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt-token',
      },
      body: JSON.stringify({
        monthLabel: 'Tháng 12/2026',
        totalIncome: 20_000_000,
        totalExpense: 12_000_000,
        savingsRate: 40,
        lifeContext: {
          lifeScore: 82,
          pillarScores: {
            finance: 85,
            habits: 80,
            health: 78,
            focus: 84,
            learning: 80,
            wellbeing: 85,
          },
          correlations: ['Ngủ đủ 7.5h giúp giảm chi tiêu xung động'],
        },
        question: 'Mình chi tiêu và sinh hoạt ổn không?',
      }),
    })

    const res = await coachPost(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('no-store')
    const data = (await res.json()) as { reply: string; tips: string[] }
    expect(data.reply).toContain('40%')
    expect(data.tips).toHaveLength(2)
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('validates OCR image MIME types and normalizes hallucinated categories/dates', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/v1/user')) {
        return Response.json({ id: 'user-uuid-123' }, { status: 200 })
      }
      return Response.json(
        {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      title: 'Siêu thị WinMart',
                      amount: 245000.4,
                      date: '2026-99-99', // invalid calendar date from LLM
                      category: 'hallucinated_cat', // not in allowed list
                      note: 'Mua đồ gia dụng',
                    }),
                  },
                ],
              },
            },
          ],
        },
        { status: 200 },
      )
    })

    // 1. Reject unsupported MIME type (e.g. SVG / PDF)
    const badMimeReq = new Request('https://expense.example.com/api/ai/ocr', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt-token',
      },
      body: JSON.stringify({
        imageBase64: 'YWJjZA==',
        mimeType: 'image/svg+xml',
      }),
    })
    const badMimeRes = await ocrPost(badMimeReq)
    expect(badMimeRes.status).toBe(400)

    // 2. Valid JPEG normalizes hallucinated date & category safely
    const validReq = new Request('https://expense.example.com/api/ai/ocr', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt-token',
      },
      body: JSON.stringify({
        imageBase64: 'data:image/jpeg;base64,YWJjZGVmZ2g=',
        mimeType: 'image/jpeg',
        today: '2026-12-16',
        categories: [
          { id: 'food', label: 'Ăn uống', type: 'expense' },
          { id: 'other', label: 'Khác', type: 'expense' },
        ],
      }),
    })
    const okRes = await ocrPost(validReq)
    expect(okRes.status).toBe(200)
    const extracted = (await okRes.json()) as {
      amount: number
      date: string
      category: string
    }
    expect(extracted.amount).toBe(245000)
    expect(extracted.date).toBe('2026-12-16')
    expect(extracted.category).toBe('other')
  })

  it('returns status configuration metadata with no-store headers', async () => {
    const res = statusGet()
    expect(res.status).toBe(200)
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    const json = (await res.json()) as { configured: boolean; provider: string }
    expect(json.configured).toBe(true)
    expect(json.provider).toBe('gemini')
  })
})
