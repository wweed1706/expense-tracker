export interface AiConfig {
  configured: boolean
  provider: 'gemini' | 'openai-compatible'
  apiKey: string
  model: string
  baseUrl: string
  supportsVision: boolean
}

export type AiErrorCode =
  | 'AI_NOT_CONFIGURED'
  | 'AI_INVALID_BASE_URL'
  | 'AI_RATE_LIMITED'
  | 'AI_TIMEOUT'
  | 'AI_UPSTREAM_ERROR'
  | 'AI_BAD_RESPONSE'

export class AiServiceError extends Error {
  readonly code: AiErrorCode
  readonly statusCode: number

  constructor(code: AiErrorCode, statusCode: number, message: string) {
    super(message)
    this.name = 'AiServiceError'
    this.code = code
    this.statusCode = statusCode
  }
}

function validateSafeBaseUrl(rawUrl: string): string {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new AiServiceError(
      'AI_INVALID_BASE_URL',
      500,
      'Cấu hình AI_BASE_URL trên máy chủ không hợp lệ.',
    )
  }

  const hostname = parsed.hostname.toLowerCase()
  const isLocalDev =
    process.env.NODE_ENV === 'development' &&
    (hostname === 'localhost' || hostname === '127.0.0.1')

  if (parsed.protocol !== 'https:' && !isLocalDev) {
    throw new AiServiceError(
      'AI_INVALID_BASE_URL',
      500,
      'AI_BASE_URL bắt buộc phải sử dụng giao thức HTTPS.',
    )
  }

  // Block private / link-local / cloud metadata IPs to prevent SSRF
  if (
    !isLocalDev &&
    (hostname === 'localhost' ||
      hostname === '0.0.0.0' ||
      hostname.startsWith('127.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
      hostname === '[::1]')
  ) {
    throw new AiServiceError(
      'AI_INVALID_BASE_URL',
      500,
      'AI_BASE_URL không được trỏ tới địa chỉ mạng nội bộ.',
    )
  }

  return rawUrl.replace(/\/+$/, '')
}

export function getAiConfig(): AiConfig {
  const rawProvider = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase()
  const provider: AiConfig['provider'] =
    rawProvider === 'openai-compatible' || rawProvider === 'deepseek' || rawProvider === 'openrouter'
      ? 'openai-compatible'
      : 'gemini'

  const apiKey = (process.env.AI_API_KEY || '').trim()
  const model = (
    process.env.AI_MODEL ||
    (provider === 'gemini' ? 'gemini-2.5-flash' : 'deepseek-chat')
  ).trim()

  const baseUrl = (
    process.env.AI_BASE_URL ||
    (rawProvider === 'deepseek'
      ? 'https://api.deepseek.com/v1'
      : 'https://openrouter.ai/api/v1')
  )
    .trim()
    .replace(/\/+$/, '')

  const lowerModel = model.toLowerCase()
  const supportsVision =
    provider === 'gemini' ||
    lowerModel.includes('vision') ||
    lowerModel.includes('gpt-4o') ||
    lowerModel.includes('claude-3') ||
    lowerModel.includes('gemini')

  return {
    configured: apiKey.length > 10,
    provider,
    apiKey,
    model,
    baseUrl,
    supportsVision,
  }
}

export interface AiCompletionParams {
  systemPrompt: string
  userPrompt: string
  imageBase64?: string
  imageMimeType?: string
  maxOutputTokens?: number
  signal?: AbortSignal
}

function buildGeminiGenerationConfig(
  model: string,
  maxOutputTokens: number,
  includeThinking: boolean,
): Record<string, unknown> {
  const config: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens,
    responseMimeType: 'application/json',
  }

  if (includeThinking) {
    const lower = model.toLowerCase()
    if (lower.includes('gemini-3')) {
      config.thinkingConfig = { thinkingLevel: 'minimal' }
    } else if (lower.includes('gemini-2.5')) {
      config.thinkingConfig = { thinkingBudget: 0 }
    }
  }

  return config
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 25_000,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const combinedSignal = externalSignal
    ? AbortSignal.any([controller.signal, externalSignal])
    : controller.signal

  try {
    return await fetch(url, { ...init, signal: combinedSignal })
  } catch (err) {
    if (controller.signal.aborted) {
      throw new AiServiceError(
        'AI_TIMEOUT',
        504,
        'Nhà cung cấp AI phản hồi quá thời gian chờ. Vui lòng thử lại.',
      )
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export function parseJsonFromModelOutput<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  if (!cleaned) {
    throw new AiServiceError(
      'AI_BAD_RESPONSE',
      502,
      'AI trả về phản hồi rỗng. Vui lòng thử lại.',
    )
  }

  try {
    return JSON.parse(cleaned) as T
  } catch {
    // Fallback: extract outermost JSON object if model prepended/appended explanation text
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T
      } catch {
        // Fall through to structured error
      }
    }
    throw new AiServiceError(
      'AI_BAD_RESPONSE',
      502,
      'AI trả về định dạng dữ liệu không hợp lệ. Vui lòng thử lại.',
    )
  }
}

function handleUpstreamHttpError(providerLabel: string, status: number, errText: string): never {
  // Log truncated diagnostic server-side only (never expose raw upstream body or keys to client)
  console.error(
    `[aiClient] ${providerLabel} upstream HTTP ${status}:`,
    errText.slice(0, 300),
  )

  if (status === 429) {
    throw new AiServiceError(
      'AI_RATE_LIMITED',
      429,
      'Hệ thống AI đang quá tải hoặc hết hạn mức tạm thời. Vui lòng đợi ít phút rồi thử lại.',
    )
  }

  if (status === 401 || status === 403) {
    throw new AiServiceError(
      'AI_UPSTREAM_ERROR',
      502,
      'Khóa AI_API_KEY trên máy chủ không hợp lệ hoặc chưa được cấp quyền.',
    )
  }

  throw new AiServiceError(
    'AI_UPSTREAM_ERROR',
    502,
    'Dịch vụ AI tạm thời gián đoạn. Vui lòng thử lại sau.',
  )
}

export async function callAiJson<T>(params: AiCompletionParams): Promise<T> {
  const cfg = getAiConfig()
  if (!cfg.configured) {
    throw new AiServiceError(
      'AI_NOT_CONFIGURED',
      503,
      'Chưa cấu hình AI_API_KEY trên máy chủ.',
    )
  }

  const maxTokens = params.maxOutputTokens ?? 512
  let rawText: string

  if (cfg.provider === 'gemini') {
    // Pass API key via x-goog-api-key header instead of URL query string to prevent URL leakage
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`
    const parts: Record<string, unknown>[] = [{ text: params.userPrompt }]
    if (params.imageBase64 && params.imageMimeType) {
      parts.push({
        inline_data: {
          mime_type: params.imageMimeType,
          data: params.imageBase64,
        },
      })
    }

    const requestGemini = (includeThinking: boolean) =>
      fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cfg.apiKey,
          },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: params.systemPrompt }] },
            contents: [{ role: 'user', parts }],
            generationConfig: buildGeminiGenerationConfig(
              cfg.model,
              maxTokens,
              includeThinking,
            ),
          }),
        },
        25_000,
        params.signal,
      )

    let res = await requestGemini(true)
    if (res.status === 400) {
      // Fallback if a specific model variant rejects thinkingConfig
      res = await requestGemini(false)
    }

    if (!res.ok) {
      const errText = await res.text()
      handleUpstreamHttpError('Gemini', res.status, errText)
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  } else {
    const safeBaseUrl = validateSafeBaseUrl(cfg.baseUrl)
    const userContent: unknown =
      params.imageBase64 && params.imageMimeType
        ? [
            { type: 'text', text: params.userPrompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:${params.imageMimeType};base64,${params.imageBase64}`,
              },
            },
          ]
        : params.userPrompt

    const res = await fetchWithTimeout(
      `${safeBaseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          temperature: 0.2,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      },
      25_000,
      params.signal,
    )

    if (!res.ok) {
      const errText = await res.text()
      handleUpstreamHttpError('OpenAI-Compatible', res.status, errText)
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    rawText = json.choices?.[0]?.message?.content ?? ''
  }

  return parseJsonFromModelOutput<T>(rawText)
}
