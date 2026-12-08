/**
 * Auditoria do dist/: links internos, H1 único, title/description, canonical, JSON-LD, alt, ids duplicados,
 * crédito no rodapé. Uso: npm run check (depois do build). Sai com código 1 se houver erro.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { paths } from './lib/paths.ts';

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const exists = (p: string) => stat(p).then(() => true, () => false);
const files = (await walk(paths.dist)).filter((f) => f.endsWith('.html'));
const errors: string[] = [];
const warns: string[] = [];

for (const f of files) {
  const html = await readFile(f, 'utf8');
  const name = '/' + relative(paths.dist, f).split(sep).join('/');
  const err = (m: string) => errors.push(`${name}: ${m}`);
  const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) err(`${h1} <h1> (esperado 1)`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (title.length < 25 || title.length > 65) warns.push(`${name}: title com ${title.length} caracteres`);
  const desc = html.match(/<meta name="?description"? content="([^"]*)"/)?.[1] ?? '';
  if (desc.length < 110 || desc.length > 165) warns.push(`${name}: description com ${desc.length} caracteres`);
  if (!/<link rel="?canonical"? href="https:\/\/sitiodoboris\.com\.br\//.test(html)) err('sem canonical');
  for (const m of html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { err('JSON-LD inválido'); }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) err(`<img> sem alt: ${m[0].slice(0, 80)}`);
  const ids = [...html.matchAll(/\sid="?([\w-]+)"?/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) err(`ids duplicados: ${[...new Set(dup)].join(', ')}`);
  if (!/href="?https:\/\/p12digital\.com\.br\/"?[^>]*>Desenvolvido por P12 Digital</.test(html)) err('sem o crédito "Desenvolvido por P12 Digital"');
  for (const m of html.matchAll(/(?:href|src)="?(\/[^"\s>#?]*)/g)) {
    const u = m[1];
    if (u.startsWith('//')) continue;
    let p = join(paths.dist, decodeURIComponent(u));
    if (u.endsWith('/')) p = join(p, 'index.html');
    if (!(await exists(p))) err(`link interno quebrado: ${u}`);
  }
  for (const m of html.matchAll(/href="?#([\w-]+)/g)) if (!ids.includes(m[1])) err(`âncora sem destino: #${m[1]}`);
}
for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'manifest.webmanifest', '_headers', '_redirects', '404.html', 'favicon-32.png']) {
  if (!(await exists(join(paths.dist, f)))) errors.push(`falta dist/${f}`);
}
warns.forEach((w) => console.log('⚠', w));
errors.forEach((e) => console.log('✗', e));
console.log(errors.length ? `\n${errors.length} erro(s) em ${files.length} páginas` : `✓ ${files.length} páginas sem erros`);
process.exit(errors.length ? 1 : 0);
