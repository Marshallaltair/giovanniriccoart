// Worker del sito: serve i file statici di dist/ e gestisce il modulo contatti.
// Le Pages Functions in functions/ non girano su un Worker, quindi /api/contact vive qui.
// Serve la variabile segreta RESEND_API_KEY: npx wrangler secret put RESEND_API_KEY

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

async function contact(request, env) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request' }, 400) }

  const name = String(body?.name || '').trim().slice(0, 200)
  const email = String(body?.email || '').trim().slice(0, 320)
  const message = String(body?.message || '').trim().slice(0, 10000)
  if (!name || !email || !message) return json({ error: 'Missing fields' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Invalid email' }, 400)
  if (!env.RESEND_API_KEY) return json({ error: 'Email service not configured' }, 500)

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${String(env.RESEND_API_KEY).trim()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Website Contact <contact@giovanniriccoart.com>',
      to: ['creativericco@gmail.com'],
      reply_to: email,
      subject: `New portfolio message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }),
  })
  if (r.ok) return json({ ok: true })
  // Motivo dell'errore di Resend (es. chiave non valida), senza esporre la chiave
  let reason = ''
  try { reason = String((await r.json())?.message || '').slice(0, 200) } catch {}
  console.log('Resend error', r.status, reason)
  return json({ error: 'Email service failed', status: r.status, reason }, 502)
}

// Video del gioco: Safari chiede i filmati a pezzi (Range) e gli static assets di Cloudflare non lo supportano
async function video(request, env) {
  const r = await env.ASSETS.fetch(new Request(request.url))
  if (!r.ok || !(r.headers.get('Content-Type') || '').startsWith('video/')) return new Response('Not found', { status: 404 })
  const buf = await r.arrayBuffer(), size = buf.byteLength
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400', 'X-Robots-Tag': 'noindex, nofollow' }
  const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') || '').trim())
  if (!m || (!m[1] && !m[2])) return new Response(buf, { headers: h })
  const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
  const b = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1
  if (a > b || a >= size) return new Response(null, { status: 416, headers: { ...h, 'Content-Range': `bytes */${size}` } })
  return new Response(new Uint8Array(buf, a, b - a + 1), { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${b}/${size}` } })
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/hooligans/assets/') && pathname.endsWith('.mp4')) return video(request, env)
    if (pathname === '/api/contact') return contact(request, env)
    if (pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404)
    return env.ASSETS.fetch(request)
  },
}
