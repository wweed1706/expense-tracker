import { callAiJson, getAiConfig } from '../_aiClient.js'

interface ApiRequest {
  method?: string
  body?: {
    imageBase64?: string
    mimeType?: string
    categories?: Array<{ id: string; label: string; type: string }>
    today?: string
  }
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
}

interface OcrResult {
  title: string
  amount: number
  date: string
  category: string
  note?: string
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
        'Chưa cấu hình AI_API_KEY trên Vercel. Hãy thêm Gemini Free API Key (hoặc OpenRouter Vision) trong Vercel Environment Variables để bật quét hóa đơn.',
    })
    return
  }

  if (!cfg.supportsVision) {
    res.status(400).json({
      code: 'VISION_NOT_SUPPORTED',
      error: `Model hiện tại (${cfg.model}) không hỗ trợ đọc ảnh. Hãy đổi AI_PROVIDER=gemini và AI_MODEL=gemini-2.5-flash để dùng quét hóa đơn miễn phí.`,
    })
    return
  }

  const { imageBase64, mimeType, categories = [], today } = req.body ?? {}
  if (!imageBase64 || !mimeType) {
    res.status(400).json({ error: 'Thiếu dữ liệu ảnh hóa đơn.' })
    return
  }

  const expenseCategories = categories
    .filter((c) => c.type === 'expense')
    .map((c) => `${c.id}: ${c.label}`)
    .join(', ')

  try {
    const result = await callAiJson<OcrResult>({
      systemPrompt:
        'Bạn là trợ lý OCR hóa đơn tiếng Việt. Chỉ trả về JSON hợp lệ theo schema: {"title": string, "amount": number, "date": "YYYY-MM-DD", "category": string, "note": string}. amount là số nguyên VND tổng thanh toán cuối cùng.',
      userPrompt: `Hãy trích xuất thông tin hóa đơn trong ảnh này.
Ngày mặc định nếu ảnh không rõ ngày: ${today || new Date().toISOString().slice(0, 10)}.
Danh mục chi tiêu hợp lệ (chọn đúng id): ${expenseCategories || 'food, housing, shopping, transport, health, entertainment, other'}.
Trả về JSON duy nhất.`,
      imageBase64,
      imageMimeType: mimeType,
    })

    res.status(200).json({
      title: result.title || 'Hóa đơn đã quét',
      amount: Math.max(0, Math.round(Number(result.amount) || 0)),
      date: result.date || today || new Date().toISOString().slice(0, 10),
      category: result.category || 'other',
      note: result.note || 'Quét tự động từ ảnh hóa đơn',
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Không thể đọc ảnh hóa đơn.',
    })
  }
}
