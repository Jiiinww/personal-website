/**
 * Cloudflare Worker — Contact Form Proxy
 *
 * Sends contact form submissions via Resend.
 * Deploy with:  wrangler deploy
 * Set secret:   wrangler secret put RESEND_KEY
 *
 * It keeps no state, so any number can run at once. What has a limit is the mail behind it: each visitor gets a few
 * messages a minute (RATE, in wrangler.toml), bad input is turned away before it costs a mail, and a mail service
 * that doesn't answer is given up on rather than waited for.
 */

export interface Env {
  RESEND_KEY: string; // set via: wrangler secret put RESEND_KEY
  RATE?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const ALLOWED_ORIGINS = ['https://example.com', 'https://www.example.com']; // your site's address
const TO_EMAIL = 'you@example.com'; // where messages go
const MAX_BYTES = 20_000; // the three fields at their longest, with room to spare
const MAIL_TIMEOUT = 12_000; // the page waits 20 s

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(request);
    // CORS preflight
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ success: false, message: 'Method not allowed' }, 405, { ...cors, Allow: 'POST, OPTIONS' });

    // Browsers always send Origin with this request; another site's page (or a script that names one) has no business here
    const origin = request.headers.get('Origin');
    if (origin && !allowedOrigin(origin)) return json({ success: false, message: 'Not allowed' }, 403, cors);
    if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BYTES) return json({ success: false, message: 'Too long' }, 413, cors);

    if (env.RATE) {
      const { success } = await env.RATE.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
      if (!success) return json({ success: false, message: 'Too many messages, try again in a minute' }, 429, { ...cors, 'Retry-After': '60' });
    }

    let body: FormData;
    try {
      body = await request.formData();
    } catch {
      return json({ success: false, message: 'Invalid form data' }, 400, cors);
    }

    const name    = field(body, 'name', 200).replace(/\s+/g, ' '); // it goes into the subject line: one line
    const email   = field(body, 'email', 200);
    const message = field(body, 'message', 2000);
    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ success: false, message: 'Name, a valid email and a message are needed' }, 400, cors);
    }

    let upstream: Response;
    try {
      upstream = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.RESEND_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'onboarding@resend.dev',
          to: TO_EMAIL,
          subject: `[website] from ${name}`,
          reply_to: email,
          html: `
            <p><strong>Name:</strong> ${esc(name)}</p>
            <p><strong>Email:</strong> ${esc(email)}</p>
            <p><strong>Message:</strong></p>
            <p>${esc(message).replace(/\r?\n/g, '<br>')}</p>
          `,
        }),
        signal: AbortSignal.timeout(MAIL_TIMEOUT),
      });
    } catch (err) {
      console.error('resend unreachable', err);
      return json({ success: false, message: 'Email service error' }, 502, cors);
    }

    if (upstream.ok) return json({ success: true }, 200, cors);
    // Our trouble with the mail service (key, quota) is not the visitor's: log it, say only that it failed
    console.error('resend', upstream.status, await upstream.text().catch(() => ''));
    return json({ success: false, message: 'Email service error' }, 502, cors);
  },
};

const field = (body: FormData, key: string, max: number): string => {
  const v = body.get(key);
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
};

/** Escape HTML special characters to prevent injection in email body. */
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const allowedOrigin = (origin: string): boolean =>
  ALLOWED_ORIGINS.includes(origin) ||
  /^https:\/\/[\w.-]+\.pages\.dev$/.test(origin) ||
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  return {
    'Access-Control-Allow-Origin': allowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}
