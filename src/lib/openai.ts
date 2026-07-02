import OpenAI from 'openai'

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'qwen-plus'

const QWEN_BASE_URL =
  process.env.OPENAI_BASE_URL ||
  'https://dashscope.aliyuncs.com/compatible-mode/v1'

export function isOpenAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY)
}

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured')
  }

  return new OpenAI({ apiKey, baseURL: QWEN_BASE_URL })
}
