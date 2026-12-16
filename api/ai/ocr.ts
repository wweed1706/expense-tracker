import { metric } from '@vercel/functions'
import { AiServiceError, callAiJson, getAiConfig } from '../_aiClient.js'
import {
  authenticateRequest,
  checkRateLimit,
  jsonResponse,
  readJsonBody,
  sanitizeFiniteNumber,
  sanitizeText,
  verifySameOrigin,
} from '../_security.js'

export const maxDuration = 60

const MAX_BODY_BYTES = 3_500_000 // 3.5 MB JSON body cap (well under Vercel's 4.5 MB limit)
const MAX_IMAGE_BASE64_LENGTH = 2_800_000 // ~2.1 MB decoded image cap
const RATE_LIMIT_MAX = 10
const RATE_LIMIT_WINDOW_MS = 60_000

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const DEFAULT_EXPENSE_CATEGORY_IDS = [
  'food',
  'housing',
  'shopping',
  'transport',
  'health',
  'entertainment',
  'other',
]

interface OcrRequestBody {
  imageBase64?: unknown
  mimeType?: unknown
  categories?: unknown
  today?: unknown
}

interface OcrAiResult {
  title?: unknown
  amount?: unknown
  date?: unknown
  category?: unknown
  note?: unknown
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

function normalizeBase64Image(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const stripped = trimmed.startsWith('data:')
    ? (trimmed.split(',')[1]?.trim() ?? '')
    : trimmed
  if (!stripped || stripped.length > MAX_IMAGE_BASE64_LENGTH) {
    return null
  }
  // Quick base64 alphabet sanity check
  if (!/^[A-Za-z0-9+/=\s]+$/.test(stripped)) {
    return null
  }
  return stripped.replace(/\s+/g, '')
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now()
  let outcome = 'success'
  const cfg = getAiConfig()

  try {
    const originErr = verifySameOrigin(request)
    if (originErr) {
      outcome = 'forbidden_origin'
      return originErr
    }

    if (!cfg.configured) {
      outcome = 'not_configured'
      return jsonResponse(
        {
          code: 'AI_NOT_CONFIGURED',
          error:
            'Chưa cấu hình AI_API_KEY trên Vercel. Hãy thêm Gemini Free API Key (hoặc OpenRouter Vision) trong Vercel Environment Variables để bật quét hóa đơn.',
        },
        503,
      )
    }

    if (!cfg.supportsVision) {
      outcome = 'vision_not_supported'
      return jsonResponse(
        {
          code: 'VISION_NOT_SUPPORTED',
          error: `Model hiện tại (${cfg.model}) không hỗ trợ đọc ảnh. Hãy đổi AI_PROVIDER=gemini và AI_MODEL=gemini-2.5-flash để dùng quét hóa đơn miễn phí.`,
        },
        400,
      )
    }

    const auth = await authenticateRequest(request)
    if (auth.errorResponse) {
      outcome = 'unauthorized'
      return auth.errorResponse
    }

    const rate = checkRateLimit(
      auth.identity,
      'ai-ocr',
      RATE_LIMIT_MAX,
      RATE_LIMIT_WINDOW_MS,
    )
    if (!rate.allowed) {
      outcome = 'rate_limited'
      return jsonResponse(
        {
          code: 'RATE_LIMITED',
          error: `Bạn quét hóa đơn quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
        },
        429,
        {
          'Retry-After': String(rate.retryAfterSec),
          'X-RateLimit-Remaining': '0',
        },
      )
    }

    const parsedBody = await readJsonBody<OcrRequestBody>(request, MAX_BODY_BYTES)
    if (parsedBody.errorResponse) {
      outcome = 'invalid_input'
      return parsedBody.errorResponse
    }

    const body = parsedBody.data ?? {}
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : ''

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      outcome = 'invalid_input'
      return jsonResponse(
        {
          code: 'UNSUPPORTED_IMAGE_TYPE',
          error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPEG, PNG hoặc WebP.',
        },
        400,
      )
    }

    if (typeof body.imageBase64 === 'string' && body.imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      outcome = 'invalid_input'
      return jsonResponse(
        {
          code: 'IMAGE_TOO_LARGE',
          error: 'Ảnh hóa đơn quá lớn (tối đa ~2MB sau khi nén). Vui lòng chọn ảnh nhỏ hơn.',
        },
        413,
      )
    }

    const cleanBase64 = normalizeBase64Image(body.imageBase64)
    if (!cleanBase64) {
      outcome = 'invalid_input'
      return jsonResponse(
        { code: 'INVALID_IMAGE_DATA', error: 'Thiếu hoặc sai định dạng dữ liệu ảnh hóa đơn.' },
        400,
      )
    }

    const rawToday = sanitizeText(body.today, 10)
    const safeToday = isValidIsoDate(rawToday)
      ? rawToday
      : new Date().toISOString().slice(0, 10)

    const sanitizedCategories = Array.isArray(body.categories)
      ? body.categories
          .slice(0, 40)
          .map((item) => {
            const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
            return {
              id: sanitizeText(obj.id, 40),
              label: sanitizeText(obj.label, 60),
              type: sanitizeText(obj.type, 16),
            }
          })
          .filter((c) => c.type === 'expense' && c.id && c.label)
      : []

    const validCategoryIds = new Set(
      sanitizedCategories.length > 0
        ? sanitizedCategories.map((c) => c.id)
        : DEFAULT_EXPENSE_CATEGORY_IDS,
    )

    const expenseCategoriesPrompt =
      sanitizedCategories.length > 0
        ? sanitizedCategories.map((c) => `${c.id}: ${c.label}`).join(', ')
        : DEFAULT_EXPENSE_CATEGORY_IDS.join(', ')

    const result = await callAiJson<OcrAiResult>({
      systemPrompt:
        'Bạn là trợ lý OCR hóa đơn tiếng Việt. Chỉ trả về JSON hợp lệ theo schema: {"title": string, "amount": number, "date": "YYYY-MM-DD", "category": string, "note": string}. amount là số nguyên VND tổng thanh toán cuối cùng.',
      userPrompt: `Hãy trích xuất thông tin hóa đơn trong ảnh này.
Ngày mặc định nếu ảnh không rõ ngày: ${safeToday}.
Danh mục chi tiêu hợp lệ (chọn đúng id): ${expenseCategoriesPrompt}.
Trả về JSON duy nhất.`,
      imageBase64: cleanBase64,
      imageMimeType: mimeType,
      signal: request.signal,
    })

    const extractedDate = sanitizeText(result.date, 10)
    const extractedCategory = sanitizeText(result.category, 40)
    const fallbackCategory = validCategoryIds.has('other')
      ? 'other'
      : (Array.from(validCategoryIds)[0] ?? 'other')

    return jsonResponse(
      {
        title: sanitizeText(result.title, 120) || 'Hóa đơn đã quét',
        amount: Math.round(
          sanitizeFiniteNumber(result.amount, 0, 0, 100_000_000_000),
        ),
        date: isValidIsoDate(extractedDate) ? extractedDate : safeToday,
        category: validCategoryIds.has(extractedCategory)
          ? extractedCategory
          : fallbackCategory,
        note: sanitizeText(result.note, 240) || 'Quét tự động từ ảnh hóa đơn',
      },
      200,
      { 'X-RateLimit-Remaining': String(rate.remaining) },
    )
  } catch (err) {
    if (err instanceof AiServiceError) {
      outcome = err.code.toLowerCase()
      return jsonResponse({ code: err.code, error: err.message }, err.statusCode)
    }
    outcome = 'error'
    console.error('[api/ai/ocr] Unhandled error:', err instanceof Error ? err.message : err)
    return jsonResponse(
      { code: 'INTERNAL_ERROR', error: 'Không thể đọc ảnh hóa đơn lúc này.' },
      500,
    )
  } finally {
    metric('ai.ocr.requests', 1, { outcome, provider: cfg.provider })
    metric('ai.ocr.duration_ms', Math.round(performance.now() - startedAt), {
      outcome,
      provider: cfg.provider,
    })
  }
}
