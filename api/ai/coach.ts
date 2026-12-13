import { callAiJson, getAiConfig } from '../_aiClient'

interface ApiRequest {
  method?: string
  body?: {
    monthLabel?: string
    totalIncome?: number
    totalExpense?: number
    monthlyBudget?: number
    savingsRate?: number
    topCategories?: Array<{ label: string; amount: number }>
    goals?: Array<{ title: string; savedAmount: number; targetAmount: number }>
  }
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
}

interface CoachAiResponse {
  summary: string
  tips: string[]
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const cfg = getAiConfig()
  if (!cfg.configured) {
    res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error:
        'Chưa cấu hình AI_API_KEY trên Vercel. Bạn có thể thêm Gemini Free API Key hoặc DeepSeek/OpenRouter key trong Vercel Environment Variables.',
    })
    return
  }

  const payload = req.body ?? {}

  try {
    const result = await callAiJson<CoachAiResponse>({
      systemPrompt:
        'Bạn là cố vấn tài chính cá nhân chuyên nghiệp tại Việt Nam. Trả về JSON hợp lệ theo schema: {"summary": string, "tips": [string, string, string]}. Ngắn gọn, thực tế, có con số VND cụ thể.',
      userPrompt: `Phân tích tình hình tài chính tháng ${payload.monthLabel ?? ''}:
- Tổng thu nhập: ${payload.totalIncome ?? 0} VND
- Tổng chi tiêu: ${payload.totalExpense ?? 0} VND
- Ngân sách tháng: ${payload.monthlyBudget ?? 0} VND
- Tỷ lệ tiết kiệm: ${payload.savingsRate ?? 0}%
- Top danh mục chi: ${JSON.stringify(payload.topCategories ?? [])}
- Mục tiêu tiết kiệm: ${JSON.stringify(payload.goals ?? [])}

Hãy viết 1 câu tóm tắt ngắn và đúng 3 lời khuyên hành động cụ thể bằng tiếng Việt.`,
    })

    res.status(200).json({
      summary: result.summary || '',
      tips: Array.isArray(result.tips) ? result.tips.slice(0, 3) : [],
      provider: cfg.provider,
      model: cfg.model,
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Không thể tạo phân tích AI.',
    })
  }
}
