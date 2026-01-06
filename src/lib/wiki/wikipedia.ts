export type WikipediaEvidence = {
  title: string
  url: string
  excerpt: string
}

const WIKIPEDIA_REST_BASE = 'https://en.wikipedia.org/api/rest_v1/page/html'

function normalizeTitle(input: string): string {
  return input
    .trim()
    .replace(/^['"“”]+|['"“”]+$/g, '')
    .replace(/\s+/g, ' ')
}

function encodeTitleForRestPath(title: string): string {
  const underscored = title.replace(/\s+/g, '_')
  return encodeURIComponent(underscored)
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num)
      return Number.isFinite(code) ? String.fromCharCode(code) : _
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) ? String.fromCharCode(code) : _
    })
}

function stripTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function extractFirstParagraphs(html: string, maxChars: number): string {
  const paragraphs: string[] = []
  const pTagRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi

  let match: RegExpExecArray | null
  while ((match = pTagRegex.exec(html))) {
    const raw = match[1] ?? ''
    let text = stripTags(raw)
    text = decodeHtmlEntities(text)
    text = collapseWhitespace(text)

    // Remove inline reference markers like [1], [2]
    text = text.replace(/\s*\[(\d+|note\s+\d+)\]\s*/gi, ' ')
    text = collapseWhitespace(text)

    if (text.length < 20) continue

    paragraphs.push(text)
    const combined = paragraphs.join('\n\n')
    if (combined.length >= maxChars) {
      return combined.slice(0, maxChars).trim()
    }
  }

  return paragraphs.join('\n\n').slice(0, maxChars).trim()
}

export async function fetchWikipediaEvidence(options: {
  title: string
  maxChars?: number
}): Promise<WikipediaEvidence | null> {
  const normalized = normalizeTitle(options.title)
  if (!normalized) return null

  const maxChars = Math.min(3000, Math.max(200, options.maxChars ?? 1200))

  const url = `${WIKIPEDIA_REST_BASE}/${encodeTitleForRestPath(normalized)}`

  const response = await fetch(url, {
    headers: {
      accept: 'text/html; charset=utf-8',
      // Wikimedia asks for a descriptive UA; keep it generic.
      'user-agent': 'Backend_practice1 (educational project)',
      'accept-language': 'en',
    },
    // Wikipedia can be slow on cold fetch; keep some headroom.
    cache: 'no-store',
  })

  if (!response.ok) {
    // 404 is common for unknown titles; treat as “no evidence”.
    return null
  }

  const html = await response.text()
  const excerpt = extractFirstParagraphs(html, maxChars)
  if (!excerpt) return null

  return {
    title: normalized,
    url: `https://en.wikipedia.org/wiki/${encodeTitleForRestPath(normalized)}`,
    excerpt,
  }
}

export function __private__normalizeTitleForTests(input: string): string {
  return normalizeTitle(input)
}
