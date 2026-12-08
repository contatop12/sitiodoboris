// Importação única do site antigo (WordPress/Elementor) — baixa as fotos com nomes descritivos
// e gera src/data/galeria.json. Uso: node tools/import-original.mjs
// Não precisa rodar de novo: as imagens já ficam versionadas em src/assets/img.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMG = join(ROOT, 'src/assets/img');
const ORIGIN = 'https://sitiodoboris.com.br';
const exists = (p) => access(p).then(() => true, () => false);
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

async function download(url, out) {
  if (await exists(out)) return;
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (site migration)' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, Buffer.from(await r.arrayBuffer()));
}

const html = await (await fetch(ORIGIN + '/', { headers: { 'user-agent': 'Mozilla/5.0' } })).text();

// Logo (PNG embutido em base64 no cabeçalho antigo)
const logo = html.match(/src="data:image\/png;base64,([^"]+)"[^>]*alt="Sítio do Boris/);
if (logo) await writeFile(join(IMG, 'marca/logo-sitio-do-boris.png'), Buffer.from(logo[1], 'base64')).catch(async () => {
  await mkdir(join(IMG, 'marca'), { recursive: true });
  await writeFile(join(IMG, 'marca/logo-sitio-do-boris.png'), Buffer.from(logo[1], 'base64'));
});

// Fotos avulsas (hero, sobre, quartos, região, ícone)
const fixed = {
  'wp-content/uploads/2026/11/sitio-banner-scaled.jpg': 'sitio/fachada-jardim-palmeiras.jpg',
  'wp-content/uploads/2026/11/sitio1-scaled.jpg': 'sitio/piscina-cascata.jpg',
  'wp-content/uploads/2026/11/sitio2-scaled.jpg': 'sitio/varanda.jpg',
  'wp-content/uploads/2020/10/Vista-frente-Sitio-do-Boris-3.jpg': 'sitio/vista-frente.jpg',
  'wp-content/uploads/2026/11/suite-principal.jpg': 'quartos/suite-master.jpg',
  'wp-content/uploads/2026/11/suite-casal-e-1.jpg': 'quartos/suite-casal-1.jpg',
  'wp-content/uploads/2026/11/casal-2.jpg': 'quartos/suite-casal-2.jpg',
  'wp-content/uploads/2026/11/solteiro.jpg': 'quartos/quarto-solteiro-1.jpg',
  'wp-content/uploads/2026/11/solteiro-e-2.jpg': 'quartos/quarto-solteiro-2.jpg',
  'wp-content/uploads/2020/08/quartos-jardim-sitio-do-boris.jpg': 'quartos/quarto-solteiro-3-jardim.jpg',
  'wp-content/uploads/2020/08/monte-alegre-do-sul-01.jpg': 'regiao/monte-alegre-do-sul.jpg',
  'wp-content/uploads/2020/08/pedra-bela-2.jpg': 'regiao/pedra-bela.jpg',
  'wp-content/uploads/2020/08/socorro-1.jpg': 'regiao/socorro.jpg',
  'wp-content/uploads/2020/08/serra-negra-01.jpg': 'regiao/serra-negra.jpg',
  'wp-content/uploads/2020/08/cropped-favicon-270x270.png': 'marca/icone.png',
};
await Promise.all(Object.entries(fixed).map(([src, out]) => download(`${ORIGIN}/${src}`, join(IMG, out))));

// Galeria: <img src=".../x.webp" alt="Categoria N - Sítio do Boris">
const items = [];
for (const m of html.matchAll(/<img[^>]+src="([^"]+uploads\/2026\/11\/[^"]+\.webp)"[^>]*alt="([^"]+) \d+ - Sítio do Boris"/g)) {
  items.push({ url: m[1], category: m[2].trim() });
}
const cats = [];
const count = {};
const photos = [];
for (const it of items) {
  const cs = slug(it.category);
  if (!cats.find((c) => c.slug === cs)) cats.push({ slug: cs, name: it.category });
  count[cs] = (count[cs] ?? 0) + 1;
  const file = `galeria/${cs}-${String(count[cs]).padStart(2, '0')}.webp`;
  photos.push({ src: file, category: cs, original: it.url.replace(ORIGIN, '') });
}
for (let i = 0; i < photos.length; i += 8) {
  await Promise.all(photos.slice(i, i + 8).map((p) => download(ORIGIN + p.original, join(IMG, p.src))));
}
await mkdir(join(ROOT, 'src/data'), { recursive: true });
await writeFile(join(ROOT, 'src/data/galeria.json'), JSON.stringify({ categories: cats, photos }, null, 2) + '\n');
console.log(`${cats.length} categorias, ${photos.length} fotos`);
