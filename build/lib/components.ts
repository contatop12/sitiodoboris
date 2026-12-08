/**
 * Componentes de build: tags <x-*> e marcadores {{...}} nas páginas viram HTML final.
 *   <x-img src alt sizes [class] [eager] [set=gallery|small]>   <picture> AVIF/WebP responsivo
 *   <x-icon name [class]>                                          ícone Lucide em SVG inline
 *   <x-rooms> <x-faq> <x-leisure> <x-areas> <x-rules> <x-destinations [full]>
 *   <x-strip> <x-gallery> <x-nap>
 *   {{wa}} {{wa:mensagem}} {{phone}} {{maps}} {{waze}} {{address}} {{year}} {{route:Destino}}
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { getImage, WIDTHS, type ImageInfo } from './images.ts';
import { site, links, fullAddress, rooms, faq, leisure, commonAreas, rules, destinations, animals, galleryLabels, reviews, googleReviewsCount } from './site.ts';
import { paths } from './paths.ts';

const require = createRequire(import.meta.url);
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Gallery = { categories: { slug: string; name: string }[]; photos: { src: string; category: string }[] };
let galleryData: Gallery | undefined;
export async function gallery(): Promise<Gallery> {
  galleryData ??= JSON.parse(await readFile(join(paths.data, 'galeria.json'), 'utf8'));
  return galleryData!;
}
export const photoAlt = (cat: string, n: number) => `${galleryLabels[cat]?.alt ?? 'Sítio do Boris'} (foto ${n})`;

// ── Ícones ───────────────────────────────────────────────────────────
const iconCache = new Map<string, string>();
const ICON_ALIAS: Record<string, string> = { stairs: 'move-up-right', 'table-2': 'table-2' };
export async function icon(name: string, cls = 'ico') {
  const key = `${name}|${cls}`;
  if (!iconCache.has(key)) {
    let svg: string;
    const file = (n: string) => require.resolve(`lucide-static/icons/${n}.svg`);
    try {
      svg = await readFile(file(name), 'utf8');
    } catch {
      svg = await readFile(file(ICON_ALIAS[name] ?? 'circle'), 'utf8');
    }
    svg = svg
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\s(class|width|height)="[^"]*"/g, '')
      .replace('<svg', `<svg class="${cls}" aria-hidden="true" focusable="false" width="24" height="24"`)
      .replace(/\n\s*/g, '');
    iconCache.set(key, svg);
  }
  return iconCache.get(key)!;
}

// ── Imagens ──────────────────────────────────────────────────────────
export type PicOpts = { sizes?: string; cls?: string; eager?: boolean; set?: keyof typeof WIDTHS };
export async function picture(src: string, alt: string, o: PicOpts = {}) {
  const im = await getImage(src, WIDTHS[o.set ?? 'default']);
  return pictureFrom(im, alt, o);
}
export function pictureFrom(im: ImageInfo, alt: string, o: PicOpts = {}) {
  const sizes = o.sizes ?? '100vw';
  const load = o.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<picture${o.cls ? ` class="${o.cls}"` : ''}><source type="image/avif" srcset="${im.avif}" sizes="${sizes}"><source type="image/webp" srcset="${im.webp}" sizes="${sizes}"><img src="${im.fallback}" width="${im.width}" height="${im.height}" alt="${esc(alt)}" ${load} decoding="async" style="background-color:${im.color}"></picture>`;
}

// ── Blocos ───────────────────────────────────────────────────────────
async function rooms_() {
  const g = await gallery();
  const cards = await Promise.all(
    rooms.map(async (r) => {
      const n = g.photos.filter((p) => p.category === r.gallery).length;
      const beds = (await Promise.all(r.beds.map(async (b) => `<li>${await icon('bed-single', 'ico ico--sm')}${esc(b)}</li>`))).join('');
      const extras = (await Promise.all(r.extras.map(async (b) => `<li>${await icon('check', 'ico ico--sm')}${esc(b)}</li>`))).join('');
      return `<article class="quarto" data-reveal>
  <button class="quarto__foto" type="button" data-lb-cat="${r.gallery}" aria-label="Ver ${n} fotos: ${esc(r.name)}">
    ${await picture(r.photo, r.alt, { sizes: '(min-width: 1100px) 360px, (min-width: 700px) 45vw, 92vw', set: 'small' })}
    <span class="quarto__mais">${await icon('images', 'ico ico--sm')}${n} ${n === 1 ? 'foto' : 'fotos'}</span>
  </button>
  <div class="quarto__txt">
    <p class="quarto__tipo">${esc(r.kind)}</p>
    <h3>${esc(r.name)}</h3>
    <p class="quarto__onde">${esc(r.where)}${r.size ? `, ${r.size}` : ''}</p>
    <ul class="quarto__itens">${beds}${extras}</ul>
    <p class="quarto__cap" aria-label="Dorme até ${r.sleeps} pessoas">${await icon('users', 'ico ico--sm')}até ${r.sleeps}</p>
  </div>
</article>`;
    }),
  );
  return `<div class="quartos">${cards.join('\n')}</div>`;
}

async function list(items: { icon: string; label: string }[], cls: string) {
  return `<ul class="${cls}">${(await Promise.all(items.map(async (i) => `<li>${await icon(i.icon)}<span>${esc(i.label)}</span></li>`))).join('')}</ul>`;
}

async function faq_() {
  const chev = await icon('plus', 'ico faq__ico');
  return `<div class="faq">${faq
    .map(
      (f) => `<details class="faq__item" name="faq"><summary><h3>${esc(f.q)}</h3>${chev}</summary><div class="faq__a"><p>${esc(f.a)}</p></div></details>`,
    )
    .join('')}</div>`;
}

async function rules_() {
  return `<ul class="regras">${(
    await Promise.all(rules.map(async (r) => `<li data-reveal>${await icon(r.icon)}<div><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></div></li>`))
  ).join('')}</ul>`;
}

async function destinations_(full: boolean) {
  const cards = await Promise.all(
    destinations.map(
      async (d) => `<li class="destino" data-reveal>
  ${await picture(d.photo, `${d.name}, cidade turística perto de Pinhalzinho – SP`, { sizes: '(min-width: 900px) 300px, 45vw', set: 'small' })}
  <div class="destino__txt">
    <p class="destino__km"><span>${d.km}</span> km do sítio</p>
    <h3>${esc(d.name)}</h3>
    <p>${esc(d.short)}</p>
    ${full ? `<a class="link" href="${links.routeFrom(d.name + ', SP')}" target="_blank" rel="noopener">Traçar rota a partir do sítio</a>` : ''}
  </div>
</li>`,
    ),
  );
  return `<ol class="destinos" data-reveal-group>${cards.join('')}</ol>`;
}

/** Faixa de fotos (home): rolagem horizontal com arrasto */
const STRIP = [
  'galeria/aerea-03.webp', 'galeria/piscina-03.webp', 'galeria/churrasqueira-piscina-07.webp', 'galeria/externas-16.webp',
  'galeria/brinquedao-03.webp', 'galeria/sala-05.webp', 'galeria/cozinha-05.webp', 'galeria/cama-elastica-03.webp',
  'galeria/viveiro-03.webp', 'galeria/churrasqueira-superior-02.webp', 'galeria/campo-05.webp', 'galeria/entrada-04.webp',
];
async function strip() {
  const g = await gallery();
  const items = await Promise.all(
    STRIP.map(async (src) => {
      const p = g.photos.find((x) => x.src === src)!;
      const n = g.photos.filter((x) => x.category === p.category).indexOf(p) + 1;
      return `<li><a href="/galeria/#${p.category}" data-lb-src="${src}">${await picture(src, photoAlt(p.category, n), { sizes: '(min-width: 900px) 420px, 78vw', set: 'gallery' })}<span>${esc(galleryLabels[p.category]?.label ?? '')}</span></a></li>`;
    }),
  );
  return `<div class="faixa" data-strip><ul class="faixa__trilho" data-strip-track>${items.join('')}</ul></div>`;
}

/** Galeria completa: filtros por ambiente + grade com lightbox */
async function gallery_() {
  const g = await gallery();
  const groups = ['Áreas externas', 'Lazer', 'Casa', 'Quartos'] as const;
  const filters = groups
    .map((grp) => {
      const cats = g.categories.filter((c) => galleryLabels[c.slug]?.group === grp);
      return `<div class="filtros__grupo"><p>${grp}</p>${cats
        .map((c) => `<button type="button" class="chip" data-filter="${c.slug}" aria-pressed="false">${esc(galleryLabels[c.slug].label)} <small>${g.photos.filter((p) => p.category === c.slug).length}</small></button>`)
        .join('')}</div>`;
    })
    .join('');
  const count: Record<string, number> = {};
  const items = await Promise.all(
    g.photos.map(async (p, i) => {
      count[p.category] = (count[p.category] ?? 0) + 1;
      const im = await getImage(p.src, WIDTHS.gallery);
      return `<li data-cat="${p.category}"><a href="${im.largest}" data-lb-i="${i}">${pictureFrom(im, photoAlt(p.category, count[p.category]), { sizes: '(min-width: 1200px) 290px, (min-width: 700px) 31vw, 46vw' })}</a></li>`;
    }),
  );
  return `<div class="filtros" role="group" aria-label="Filtrar fotos por ambiente"><button type="button" class="chip" data-filter="todas" aria-pressed="true">Todas <small>${g.photos.length}</small></button>${filters}</div>
<p class="galeria__status" role="status" aria-live="polite" data-gal-status>Mostrando ${g.photos.length} fotos</p>
<ul class="galeria" data-gallery>${items.join('')}</ul>`;
}

/** Fotos anexadas às avaliações: mesma lista do lightbox (categoria por pessoa) */
export const reviewPhotos = () =>
  reviews.flatMap((r) =>
    (r.photos ?? []).map((src, i, all) => ({
      src,
      category: `avaliacao:${r.name}`,
      label: `Foto de ${r.name} no Google`,
      alt: `Foto ${i + 1} de ${all.length} da avaliação de ${r.name} no Google sobre o Sítio do Boris`,
    })),
  );

/** Avaliações do Google (texto original, sem edição) */
async function reviews_() {
  const star = await icon('star', 'ico ico--sm');
  const stars = `<span class="estrelas" role="img" aria-label="5 de 5 estrelas">${star.repeat(5)}</span>`;
  const photos = reviewPhotos();
  const cards = await Promise.all(
    reviews.map(async (r) => {
      const mine = photos.filter((p) => p.category === `avaliacao:${r.name}`);
      const thumbs = mine.length
        ? `<ul class="depo__fotos" aria-label="Fotos de ${esc(r.name)}">${(
            await Promise.all(
              mine.map(async (p) => `<li><a href="${(await getImage(p.src, WIDTHS.gallery)).largest}" data-lb-src="${p.src}">${await picture(p.src, p.alt, { sizes: '(min-width: 700px) 80px, 20vw', set: 'small' })}</a></li>`),
            )
          ).join('')}</ul>`
        : '';
      return `<li class="depo" data-reveal>
  ${stars}
  <blockquote><p>${esc(r.text)}</p></blockquote>
  ${thumbs}
  <p class="depo__autor"><span class="depo__ini" aria-hidden="true">${esc(r.name.charAt(0))}</span><span><strong>${esc(r.name)}</strong><small>${r.guide ? 'Local Guide no Google' : 'Avaliação no Google'}, ${r.year}</small></span></p>
</li>`;
    }),
  );
  return `<ul class="depos">${cards.join('')}</ul>`;
}

function nap() {
  return `<address class="nap">
  <strong>${site.name}</strong><br>
  ${esc(site.address.street)}<br>
  ${esc(site.address.district)}, ${site.address.city}/${site.address.region}<br>
  CEP ${site.address.postal}
</address>`;
}

// ── Montagem ─────────────────────────────────────────────────────────
type Comp = (a: Record<string, string | true>) => Promise<string> | string;
const components: Record<string, Comp> = {
  img: async (a) =>
    picture(String(a.src), String(a.alt ?? ''), {
      sizes: a.sizes ? String(a.sizes) : undefined,
      cls: a.class ? String(a.class) : undefined,
      eager: !!a.eager,
      set: (a.set as keyof typeof WIDTHS) || 'default',
    }),
  icon: (a) => icon(String(a.name), a.class ? `ico ${a.class}` : 'ico'),
  rooms: rooms_,
  faq: faq_,
  rules: rules_,
  leisure: () => list(leisure, 'lista-icones lista-icones--lazer'),
  areas: () => list(commonAreas, 'lista-icones'),
  animals: () => animals.join(', '),
  destinations: (a) => destinations_(!!a.full),
  strip,
  gallery: gallery_,
  nap,
  reviews: reviews_,
  'reviews-count': () => String(googleReviewsCount),
};

const parseAttrs = (s: string) => {
  const o: Record<string, string | true> = {};
  for (const m of s.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) o[m[1]] = m[2] ?? true;
  return o;
};

export async function renderComponents(html: string): Promise<string> {
  html = html
    .replace(/\{\{wa(?::([^}]+))?\}\}/g, (_, t) => esc(links.wa(t)))
    .replace(/\{\{route:([^}]+)\}\}/g, (_, d) => esc(links.routeFrom(d)))
    .replace(/\{\{phone\}\}/g, site.phone.display)
    .replace(/\{\{tel\}\}/g, site.phone.e164)
    .replace(/\{\{maps\}\}/g, esc(links.maps))
    .replace(/\{\{waze\}\}/g, esc(links.waze))
    .replace(/\{\{address\}\}/g, esc(fullAddress))
    .replace(/\{\{instagram\}\}/g, site.instagram)
    .replace(/\{\{review\}\}/g, site.googleReview)
    .replace(/\{\{year\}\}/g, String(new Date().getFullYear()));
  // Título do hero: cada palavra num <span> para a entrada orquestrada (feito no build: sem piscar)
  html = html.replace(/(<span class="hero__frase" data-split>)([^<]+)(<\/span>)/, (_m, a: string, t: string, b: string) =>
    a + t.trim().split(/\s+/).map((w, i) => `<span class="p" style="--i:${i}">${w}</span>`).join(' ') + b,
  );
  const re = /<x-([a-z-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>(?:<\/x-\1>)?/g;
  const jobs: Promise<string>[] = [];
  html.replace(re, (_m, name: string, attrs: string) => {
    const c = components[name];
    if (!c) throw new Error(`Componente desconhecido: <x-${name}>`);
    jobs.push(Promise.resolve(c(parseAttrs(attrs))));
    return '';
  });
  const out = await Promise.all(jobs);
  let i = 0;
  return html.replace(re, () => out[i++]);
}
