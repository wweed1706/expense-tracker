export interface AiConfig {
  configured: boolean
  provider: 'gemini' | 'openai-compatible'
  apiKey: string
  model: string
  baseUrl: string
  supportsVision: boolean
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
}

export async function callAiJson<T>(params: AiCompletionParams): Promise<T> {
  const cfg = getAiConfig()
  if (!cfg.configured) {
    throw new Error('AI_NOT_CONFIGURED')
  }

  let rawText: string

  if (cfg.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`
    const parts: Record<string, unknown>[] = [{ text: params.userPrompt }]
    if (params.imageBase64 && params.imageMimeType) {
      parts.push({
        inline_data: {
          mime_type: params.imageMimeType,
          data: params.imageBase64,
        },
      })
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`)
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  } else {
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

    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`AI API error (${res.status}): ${errText.slice(0, 200)}`)
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    rawText = json.choices?.[0]?.message?.content ?? ''
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')

  return JSON.parse(cleaned) as T
}
