import { getAiConfig } from '../_aiClient.js'

interface ApiRequest {
  method?: string
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const cfg = getAiConfig()
  res.status(200).json({
    configured: cfg.configured,
    provider: cfg.provider,
    model: cfg.model,
    supportsVision: cfg.supportsVision,
  })
}
