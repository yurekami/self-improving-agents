/**
 * Simple token estimation: ~4 characters per token
 * Good enough for budget tracking without tiktoken dependency
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

/**
 * Estimate cost based on token usage and model
 * Pricing per 1M tokens (as of 2025):
 * - Sonnet: $3 input, $15 output
 * - Opus: $15 input, $75 output
 * - Haiku: $0.25 input, $1.25 output
 */
export function estimateCost(input: number, output: number, model: string): number {
  const modelLower = model.toLowerCase()

  let inputPer1M = 3 // Default to sonnet
  let outputPer1M = 15

  if (modelLower.includes('opus')) {
    inputPer1M = 15
    outputPer1M = 75
  } else if (modelLower.includes('haiku')) {
    inputPer1M = 0.25
    outputPer1M = 1.25
  }

  const inputCost = (input / 1_000_000) * inputPer1M
  const outputCost = (output / 1_000_000) * outputPer1M

  return inputCost + outputCost
}
