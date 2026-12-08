/**
 * Build do site: src/ → dist/ (100% estático, servido pelo Cloudflare Workers Static Assets).
 *   npm run build
 */
import { rm, mkdir, readFile, writeFile, readdir, copyFile, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundleAsync, browserslistToTargets } from 'lightningcss';
import * as esbuild from 'esbuild';
import { minify } from 'html-minifier-terser';
import { paths } from './lib/paths.ts';
import { site, links, fullAddress, rooms, leisure, commonAreas, rules, faq, destinations, animals, galleryLabels, nav, reviews, google } from './lib/site.ts';
import { getImage, makeBrand, makeOgImage, WIDTHS } from './lib/images.ts';
import { renderComponents, gallery, photoAlt, reviewPhotos } from './lib/components.ts';
import { layout, type PageMeta, type Assets } from './lib/layout.ts';

const require = createRequire(import.meta.url);
const dev = process.argv.includes('--dev');
const hash = (b: Buffer | string) => createHash('sha1').update(b).digest('hex').slice(0, 10);
const COLORS = { mata: '#1d3a2f', cal: '#fbfbf7' };

type Page = PageMeta & { file: string; body: string; lcp?: string; lcpSizes?: string; images?: string[] };

function lastmod(file: string) {
  try {
    const d = execSync(`git log -1 --format=%cI -- "${file}"`, { cwd: paths.root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (d) return d.slice(0, 10);
  } catch {}
  return new Date().toISOString().slice(0, 10);
}

async function fonts() {
  const list = [
    ['@fontsource/young-serif/files/young-serif-latin-400-normal.woff2', 'young-serif'],
    ['@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'figtree-var'],
  ];
  await mkdir(join(paths.dist, 'fonts'), { recursive: true });
  const out: Record<string, string> = {};
  for (const [mod, name] of list) {
    const buf = await readFile(require.resolve(mod));
    const file = `${name}.${hash(buf)}.woff2`;
    await writeFile(join(paths.dist, 'fonts', file), buf);
    out[name] = `/fonts/${file}`;
  }
  return out;
}

async function css(fontUrls: Record<string, string>) {
  const { code } = await bundleAsync({
    filename: join(paths.css, 'main.css'),
    minify: !dev,
    targets: browserslistToTargets(['> 0.5% in BR', 'last 2 versions', 'not dead', 'safari >= 15']),
    drafts: { customMedia: true },
  });
  return code.toString().replace(/__FONT_([A-Z_]+)__/g, (_, k: string) => fontUrls[k.toLowerCase().replace(/_/g, '-')] ?? '');
}

async function js() {
  const r = await esbuild.build({
    entryPoints: [join(paths.ts, 'main.ts')],
    bundle: true,
    format: 'esm',
    target: ['es2020', 'safari15'],
    minify: !dev,
    write: false,
    legalComments: 'none',
  });
  const code = r.outputFiles[0].contents;
  const file = `main.${hash(Buffer.from(code))}.js`;
  await mkdir(join(paths.dist, 'assets'), { recursive: true });
  await writeFile(join(paths.dist, 'assets', file), code);
  return `/assets/${file}`;
}

/** Lista de fotos para o lightbox (carregada só quando alguém abre uma foto) */
async function galleryJson() {
  const g = await gallery();
  const count: Record<string, number> = {};
  const items = await Promise.all(
    g.photos.map(async (p) => {
      count[p.category] = (count[p.category] ?? 0) + 1;
      const im = await getImage(p.src, WIDTHS.gallery);
      return { k: p.src, c: p.category, l: galleryLabels[p.category]?.label ?? '', t: photoAlt(p.category, count[p.category]), a: im.avif, w: im.webp, s: im.largest, x: im.width, y: im.height, b: im.color };
    }),
  );
  // Fotos das avaliações do Google vão no fim: os índices data-lb-i da /galeria/ continuam valendo
  for (const p of reviewPhotos()) {
    const im = await getImage(p.src, WIDTHS.gallery);
    items.push({ k: p.src, c: p.category, l: p.label, t: p.alt, a: im.avif, w: im.webp, s: im.largest, x: im.width, y: im.height, b: im.color });
  }
  const body = JSON.stringify(items);
  const file = `galeria.${hash(body)}.json`;
  await writeFile(join(paths.dist, 'assets', file), body);
  return { url: `/assets/${file}`, items };
}

async function readPages(): Promise<Page[]> {
  const files = (await readdir(paths.pages)).filter((f) => f.endsWith('.html'));
  return Promise.all(
    files.map(async (f) => {
      const raw = await readFile(join(paths.pages, f), 'utf8');
      const m = raw.match(/^<!---\s*([\s\S]*?)\s*--->\s*/);
      if (!m) throw new Error(`${f}: falta o bloco <!--- {meta} ---> no topo`);
      const meta = JSON.parse(m[1]) as Page;
      return { ...meta, file: f, body: raw.slice(m[0].length), updated: lastmod(join('src/pages', f)) };
    }),
  );
}

const outFile = (path: string) => (path.endsWith('.html') ? join(paths.dist, path) : join(paths.dist, path, 'index.html'));

export async function build() {
  const t0 = Date.now();
  await rm(paths.dist, { recursive: true, force: true });
  await mkdir(paths.dist, { recursive: true });

  const [fontUrls, jsUrl, brand] = await Promise.all([fonts(), js(), makeBrand(COLORS.mata, '#ffffff', COLORS.mata)]);
  const [cssCode, gal, pages] = await Promise.all([css(fontUrls), galleryJson(), readPages()]);
  const ogDefault = await makeOgImage('galeria/aerea-07.webp', 'sitio-do-boris', COLORS.mata, '#ffffff');

  for (const p of pages) {
    const assets: Assets = {
      css: cssCode,
      js: jsUrl,
      fonts: [fontUrls['young-serif'], fontUrls['figtree-var']],
      brand,
      ogUrl: p.og ? await makeOgImage(p.og, basename(p.file, '.html'), COLORS.mata, '#ffffff') : ogDefault,
    };
    if (p.lcp) {
      const im = await getImage(p.lcp, WIDTHS.default);
      p.preload = im.avif;
      p.preloadSizes = p.lcpSizes;
    }
    let html = await layout(p, await renderComponents(p.body), assets);
    html = html.replace('<dialog class="lb" data-lb', `<dialog class="lb" data-lb data-src="${gal.url}"`);
    if (!dev) {
      html = await minify(html, {
        collapseWhitespace: true,
        conservativeCollapse: true,
        removeComments: true,
        removeRedundantAttributes: true,
        sortAttributes: false,
        minifyJS: false,
        decodeEntities: false,
      });
    }
    const out = outFile(p.path);
    await mkdir(join(out, '..'), { recursive: true });
    await writeFile(out, html);
  }

  // Arquivos estáticos (_headers, _redirects, .assetsignore...)
  await cp(paths.static, paths.dist, { recursive: true });

  // sitemap.xml com imagens
  const indexable = pages.filter((p) => !p.noindex).sort((a, b) => a.path.length - b.path.length);
  const imagesFor = async (p: Page) => {
    if (p.schema === 'galeria') return gal.items.filter((i) => !i.c.startsWith('avaliacao:')).map((i) => ({ loc: i.s, title: i.t }));
    if (p.schema === 'regiao') return Promise.all(destinations.map(async (d) => ({ loc: (await getImage(d.photo, WIDTHS.small)).largest, title: d.name })));
    if (p.schema === 'home') return Promise.all([{ src: 'galeria/aerea-07.webp', t: 'Vista aérea do Sítio do Boris' }, ...rooms.map((r) => ({ src: r.photo, t: r.alt }))].map(async (x) => ({ loc: (await getImage(x.src, x.src.startsWith('quartos') ? WIDTHS.small : WIDTHS.default)).largest, title: x.t })));
    return [];
  };
  const xmlEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const urls = await Promise.all(
    indexable.map(async (p) => {
      const imgs = (await imagesFor(p)).map((i) => `<image:image><image:loc>${site.url}${i.loc}</image:loc><image:title>${xmlEsc(i.title)}</image:title></image:image>`).join('');
      return `<url><loc>${site.url}${p.path}</loc><lastmod>${p.updated}</lastmod>${imgs}</url>`;
    }),
  );
  await writeFile(
    join(paths.dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
  );

  // robots.txt — buscadores e assistentes de IA liberados
  const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot', 'meta-externalagent', 'DuckAssistBot', 'Amazonbot'];
  await writeFile(
    join(paths.dist, 'robots.txt'),
    `# ${site.name} — ${site.url}\n# Conteúdo público: buscadores e assistentes de IA podem ler e citar.\nUser-agent: *\nAllow: /\nDisallow: /assets/*.json\n\n${aiBots.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`,
  );

  // llms.txt e llms-full.txt
  const pageList = indexable.map((p) => `- [${p.title}](${site.url}${p.path}): ${p.description}`).join('\n');
  const facts = [
    `Nome: ${site.name}`,
    `Tipo: sítio para temporada, aluguel por diária para famílias`,
    `Endereço: ${fullAddress}`,
    `Coordenadas: ${site.geo.lat}, ${site.geo.lng}`,
    `Distância de São Paulo: ${site.distanceKm} km, cerca de ${site.driveTime} de carro`,
    `Área: ${site.area}`,
    `Capacidade máxima: ${site.capacity} pessoas, contando crianças`,
    `Quartos: ${rooms.length} (3 suítes e 3 quartos)`,
    `Contato e reservas: ${site.host}, WhatsApp ${site.phone.display} (${links.wa()})`,
    `Instagram: ${site.instagram}`,
    `Como chegar de São Paulo: pela BR-381 (Rodovia Fernão Dias), passando por Mairiporã e Atibaia, até Bragança Paulista; de lá pela SP-008 (Rodovia Capitão Barduíno) até o km 117, em Pinhalzinho`,
    `Avaliação no Google: ${google.rating} de 5 (${google.count} avaliações, conferido em ${google.checked}): ${google.reviewsUrl}`,
  ];
  await writeFile(
    join(paths.dist, 'llms.txt'),
    `# ${site.name}\n\n> ${site.description}\n\n${facts.map((f) => `- ${f}`).join('\n')}\n\n## Páginas\n\n${pageList}\n\n## Mais detalhes\n\n- [Conteúdo completo em texto](${site.url}/llms-full.txt): quartos, lazer, regras da casa, perguntas frequentes e passeios na região.\n`,
  );
  const full = [
    `# ${site.name} — informações completas`,
    `> ${site.description}`,
    `## Dados principais\n\n${facts.map((f) => `- ${f}`).join('\n')}`,
    `## Quartos\n\n${rooms.map((r) => `- ${r.name} (${r.kind}; ${r.where}${r.size ? `, ${r.size}` : ''}): ${[...r.beds, ...r.extras].join(', ')}. Dorme até ${r.sleeps}.`).join('\n')}`,
    `## Áreas da casa\n\n${commonAreas.map((a) => `- ${a.label}`).join('\n')}\n\nA cozinha gourmet tem geladeira, freezer, fogão industrial e micro-ondas. A sala de estar tem antena parabólica.`,
    `## Lazer\n\n${leisure.map((a) => `- ${a.label}`).join('\n')}\n\nNo viveiro: ${animals.join(', ')}.`,
    `## Antes de reservar (regras da casa)\n\n${rules.map((r) => `- ${r.title}: ${r.text}`).join('\n')}`,
    `## Perguntas frequentes\n\n${faq.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}`,
    `## O que dizem os hóspedes (avaliações no Google)\n\n${reviews.map((r) => `> ${r.text}\n> — ${r.name}, ${r.stars} de 5 estrelas`).join('\n\n')}`,
    `## Passeios perto do sítio\n\n${destinations.map((d) => `- ${d.name} (${d.km} km): ${d.short}`).join('\n')}`,
    `## Navegação do site\n\n${nav.map((n) => `- ${n.label}: ${site.url}${n.href}`).join('\n')}`,
  ].join('\n\n');
  await writeFile(join(paths.dist, 'llms-full.txt'), full + '\n');

  await writeFile(
    join(paths.dist, 'manifest.webmanifest'),
    JSON.stringify({
      name: site.name,
      short_name: 'Sítio do Boris',
      description: site.description,
      lang: site.lang,
      start_url: '/',
      display: 'standalone',
      background_color: COLORS.cal,
      theme_color: COLORS.mata,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    }),
  );
  await writeFile(join(paths.dist, 'humans.txt'), `/* TEAM */\nSite: ${site.name}\nDesenvolvimento: ${site.credit.name} — ${site.credit.url}\n\n/* SITE */\nAtualizado: ${new Date().toISOString().slice(0, 10)}\nPadrões: HTML5, CSS3, TypeScript\nHospedagem: Cloudflare Workers\n`);

  console.log(`✓ build em ${((Date.now() - t0) / 1000).toFixed(1)}s — ${pages.length} páginas, ${gal.items.length} fotos`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
