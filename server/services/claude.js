/* ─────────────────────────────────────────────────────────────
   Anthropic Claude API — Messages endpoint-ийн нимгэн wrapper.

   ANTHROPIC_API_KEY — console.anthropic.com-оос авсан түлхүүр
   ANTHROPIC_MODEL   — заавал биш (default: claude-haiku-5-5, хамгийн хямд)

   Node 24 global fetch ашиглана (нэмэлт сан шаардлагагүй).
───────────────────────────────────────────────────────────── */

const API_URL = 'https://api.anthropic.com/v1/messages'
const DEFAULT_MODEL = 'claude-haiku-5-5'
const TIMEOUT_MS = 15000

/* Claude-ийн API нь user/assistant ээлжлэн ирэхийг шаарддаг.
   Дараалсан ижил role-той мессежүүдийг нэгтгэж, эхнийх нь user байхаар засна. */
export function normalizeMessages(messages) {
  const out = []
  for (const m of messages) {
    const text = String(m.text ?? m.content ?? '').trim()
    if (!text) continue
    const last = out[out.length - 1]
    if (last && last.role === m.role) last.content += `\n${text}`
    else out.push({ role: m.role, content: text })
  }
  while (out.length && out[0].role !== 'user') out.shift()
  return out
}

/* system — system prompt, messages — [{ role, text }]
   Буцаах: Claude-ийн хариу текст */
export async function askClaude(system, messages, { maxTokens = 600, timeoutMs = TIMEOUT_MS } = {}) {
  const key = (process.env.ANTHROPIC_API_KEY || '').trim()
  if (!key) throw new Error('ANTHROPIC_API_KEY тохируулаагүй байна')

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: (process.env.ANTHROPIC_MODEL || '').trim() || DEFAULT_MODEL,
      max_tokens: maxTokens,
      system,
      messages: normalizeMessages(messages),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Түлхүүрийн хэлбэрийг (нууцыг задруулахгүйгээр) тайлбарлана
    const hint =
      res.status === 401
        ? ` [түлхүүр: ${key.length} тэмдэгт, "sk-ant-"-ээр эхэлсэн эсэх: ${key.startsWith('sk-ant-')}]`
        : ''
    throw new Error(`Claude API ${res.status}: ${data?.error?.message || 'алдаа'}${hint}`)
  }
  return (data.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim()
}
