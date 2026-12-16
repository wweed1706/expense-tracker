import { getAiConfig } from '../_aiClient.js'
import { jsonResponse } from '../_security.js'

export function GET(): Response {
  const cfg = getAiConfig()
  return jsonResponse({
    configured: cfg.configured,
    provider: cfg.provider,
    model: cfg.model,
    supportsVision: cfg.supportsVision,
  })
}
