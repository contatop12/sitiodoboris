/**
 * Worker do Sítio do Boris: só trata POST /api/lead (pedido de orçamento → webhook do n8n → planilha).
 * Todo o resto vai direto para os arquivos estáticos (run_worker_first = ["/api/*"]), com _headers e _redirects.
 */
import { telefoneBrasileiro, temLink } from './antispam.ts';

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  LEAD_WEBHOOK_URL?: string;
}
interface Ctx { waitUntil(p: Promise<unknown>): void }

const SITE = 'sitiodoboris';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'gbraid', 'wbraid'];
const CAMPOS = ['Entrada', 'Saída', 'Noites', 'Adultos', 'Crianças', 'Mensagem'];
const FORMULARIOS = ['orcamento'];
const MAX_BODY = 10 * 1024;

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra },
  });

const str = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');

async function lead(req: Request, env: Env, ctx: Ctx): Promise<Response> {
  if (req.method !== 'POST') return json({ ok: false, erro: 'Método não permitido' }, 405, { allow: 'POST' });
  const origin = req.headers.get('origin');
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch { /* Origin: null */ }
    if (host !== new URL(req.url).host) return json({ ok: false, erro: 'Origem não permitida' }, 403);
  }
  if (!(req.headers.get('content-type') || '').toLowerCase().includes('application/json')) return json({ ok: false, erro: 'Envie JSON' }, 415);
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_BODY) return json({ ok: false, erro: 'Corpo grande demais' }, 413);
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY) return json({ ok: false, erro: 'Corpo grande demais' }, 413);

  let b: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('forma');
    b = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, erro: 'JSON inválido' }, 400);
  }

  if (str(b.website, 200)) return json({ ok: true }); // honeypot: descarta em silêncio

  const nome = str(b.nome, 200);
  const telefone = str(b.telefone, 40);
  if (nome.length < 2) return json({ ok: false, erro: 'Informe nome e telefone com DDD' }, 422);
  if (!telefoneBrasileiro(telefone)) return json({ ok: false, erro: 'Informe um telefone válido, com DDD' }, 422);

  const utm: Record<string, string> = {};
  const u = b.utm && typeof b.utm === 'object' ? (b.utm as Record<string, unknown>) : {};
  for (const k of UTM_KEYS) { const v = str(u[k], 200); if (v) utm[k] = v; }

  const campos: Record<string, string> = {};
  const c = b.campos && typeof b.campos === 'object' ? (b.campos as Record<string, unknown>) : {};
  for (const k of CAMPOS) { const v = str(c[k], 2000); if (v) campos[k] = v; }

  // Link no nome ou nas observações é spam (hóspede não manda link pelo formulário): mesmo "ok" das outras armadilhas.
  if (temLink([nome, ...Object.values(campos)].join(' | '))) {
    console.warn('[lead] descartado: link no texto');
    return json({ ok: true });
  }

  const formulario = FORMULARIOS.includes(str(b.formulario, 40)) ? str(b.formulario, 40) : 'orcamento';
  const payload = JSON.stringify({
    site: SITE, formulario, nome, telefone, email: '', campos,
    pagina: str(b.pagina, 300), landing: str(b.landing, 300), referrer: str(b.referrer, 300), utm,
    recebido_em: new Date().toISOString(),
  });

  if (!env.LEAD_WEBHOOK_URL) {
    console.log('[lead] LEAD_WEBHOOK_URL ausente: lead recebido e não encaminhado');
    return json({ ok: true });
  }
  ctx.waitUntil(
    fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload })
      .then((r) => { if (!r.ok) console.error('[lead] webhook respondeu', r.status); })
      .catch((e) => console.error('[lead] falha ao encaminhar', e instanceof Error ? e.name : 'erro')),
  );
  return json({ ok: true });
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/lead') {
      try { return await lead(req, env, ctx); } catch (e) { console.error('[lead] erro', e instanceof Error ? e.name : 'erro'); return json({ ok: false }, 500); }
    }
    if (pathname.startsWith('/api/')) return json({ ok: false, erro: 'Não encontrado' }, 404);
    return env.ASSETS.fetch(req);
  },
};
