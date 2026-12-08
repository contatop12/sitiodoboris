/**
 * Componentes de build: tags <x-*> e marcadores {{...}} nas páginas viram HTML final.
 *   <x-img src alt sizes [class] [eager] [set=gallery|small]>   <picture> AVIF/WebP responsivo
 *   <x-icon name [class]>                                          ícone Lucide em SVG inline
 *   <x-rooms> <x-faq> <x-leisure> <x-areas> <x-rules> <x-destinations [full]>
 *   <x-strip> <x-gallery> <x-nap> <x-reviews> <x-route-map>
 *   {{wa}} {{wa:mensagem}} {{phone}} {{maps}} {{waze}} {{address}} {{year}} {{route:Destino}}
 *   {{rating}} {{reviews-count}} {{reviews-url}} {{review}} (perfil no Google, ver site.ts → google)
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { getImage, WIDTHS, type ImageInfo } from './images.ts';
import { site, links, fullAddress, rooms, faq, leisure, commonAreas, rules, destinations, animals, galleryLabels, reviews, google } from './site.ts';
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

/** Fotos publicadas pelos hóspedes nas avaliações: entram no JSON do lightbox, uma categoria por pessoa */
export const reviewPhotos = () =>
  reviews.flatMap((r) => r.photos.map((p) => ({ src: p.src, category: `avaliacao:${r.name}`, label: `Foto de ${r.name} no Google`, alt: p.alt })));

/** Relatos do Google: trecho fiel ao original, fotos da própria pessoa (abrem no lightbox) e crédito */
async function reviews_() {
  const star = await icon('star', 'ico ico--sm');
  const quote = await icon('quote', 'relato__aspas');
  const cards = await Promise.all(
    reviews.map(async (r) => {
      const stars = `<span class="estrelas" role="img" aria-label="Nota ${r.stars} de 5">${star.repeat(r.stars)}</span>`;
      let media = '';
      if (r.photos.length) {
        // Celular: mosaico (primeira foto grande); desktop: faixa de 3 quadradas. O restante abre no lightbox ("+N")
        const shown = r.photos.slice(0, 3);
        const rest = r.photos.length - shown.length;
        const tiles = await Promise.all(
          shown.map(async (p, i) => {
            const big = i === 0;
            const more = i === shown.length - 1 && rest > 0;
            const href = (await getImage(p.src, WIDTHS.gallery)).largest;
            const img = await picture(p.src, p.alt, { sizes: big ? '(min-width: 900px) 130px, 62vw' : '(min-width: 900px) 130px, 31vw', set: big ? 'gallery' : 'small' });
            return `<a href="${href}" data-lb-src="${p.src}"${more ? ` aria-label="${esc(p.alt)}. Ver mais ${rest} foto${rest > 1 ? 's' : ''}"` : ''}>${img}${more ? `<span class="relato__mais" aria-hidden="true">+${rest}</span>` : ''}</a>`;
          }),
        );
        media = `<div class="relato__fotos" role="group" aria-label="Fotos publicadas por ${esc(r.name)}">${tiles.join('')}</div>
  <p class="relato__credito">Fotos: ${esc(r.name)}, no Google</p>`;
      }
      return `<li class="relato${media ? ' relato--fotos' : ''}" data-reveal>
  ${media}
  <div class="relato__corpo">
    ${media ? '' : quote}${stars}
    <blockquote><p>${esc(r.excerpt)}</p></blockquote>
    <p class="relato__autor"><span class="relato__ini" aria-hidden="true">${esc(r.name.charAt(0))}</span><span><strong>${esc(r.name)}</strong><small>Avaliação no Google</small></span></p>
  </div>
</li>`;
    }),
  );
  return `<ul class="relatos">${cards.join('')}</ul>`;
}

// ── Mapa "Como chegar" (rota ilustrada, sem escala) ──────────────────
// O SVG sai pronto do build, com o trajeto completo e o carro no destino: funciona sem JavaScript
// e com movimento reduzido. O ui.ts → route() leva o carro pelo caminho conforme a rolagem.
const ROUTE_NAMES = ['São Paulo', 'Mairiporã', 'Atibaia', 'Bragança Paulista', 'Sítio do Boris'];
const ROUTE_ROADS = ['BR-381 · Fernão Dias', 'SP-008 · Capitão Barduíno'];
const ROUTE_DEST = ['Pinhalzinho · km 117', 'Bairro da Cachoeirinha'];
type RouteLayout = {
  cls: string;
  w: number;
  h: number;
  /** início do recorte vertical (corta o céu vazio acima da estrada) */
  y0: number;
  path: string;
  /** [x, y do marcador, x, y do rótulo] */
  stops: [number, number, number, number][];
  /** [centro x, topo y, largura] */
  badges: [number, number, number][];
  dest: [number, number, number];
  anchor: 'middle' | 'start';
  car: number;
  tilt: boolean;
  contours: string[];
};
const ROUTE_LAYOUTS: RouteLayout[] = [
  {
    cls: 'largo',
    w: 1200,
    h: 330,
    y0: 72,
    path: 'M75 218 C146 218 197 174 263 174 S385 228 480 228 S612 164 713 164 S935 204 1097 204',
    stops: [[75, 218, 75, 254], [263, 174, 263, 207], [480, 228, 480, 263], [713, 164, 713, 197], [1097, 204, 1097, 238]],
    badges: [[176, 276, 206], [860, 238, 250]],
    dest: [1097, 263, 22],
    anchor: 'middle',
    car: 1.14,
    tilt: true,
    contours: Array.from({ length: 6 }, (_, i) => {
      const s = i * 13;
      return `M0 ${185 + s} C180 ${97 + s} 294 ${101 + s} 440 ${172 + s} S735 ${257 + s} 890 ${148 + s} S1080 ${83 + s} 1200 ${118 + s}`;
    }),
  },
  {
    cls: 'estreito',
    w: 385,
    h: 410,
    y0: 0,
    path: 'M75 77 C75 106 131 107 131 143 S75 186 75 217 S131 242 131 273 S75 314 75 345',
    stops: [[75, 77, 133, 82], [131, 143, 189, 148], [75, 217, 133, 222], [131, 273, 189, 278], [75, 345, 133, 350]],
    badges: [[240, 176, 184], [252, 298, 224]],
    dest: [133, 373, 20],
    anchor: 'start',
    car: 0.83,
    tilt: false,
    contours: Array.from({ length: 8 }, (_, i) => {
      const s = i * 38;
      return `M0 ${40 + s} Q90 ${116 + s} 232 ${54 + s} T385 ${67 + s}`;
    }),
  },
];

/** Carro da família, de perfil, virado para a direita (origem no ponto da estrada) */
function familyCar(l: RouteLayout) {
  const [x, y] = l.stops[l.stops.length - 1];
  const wheel = (cx: number) =>
    `<g transform="translate(${cx} -6)"><circle r="9" fill="#132821"/><g data-roda><circle r="3.6" fill="#d9dec8"/><path d="M-6.4 0h12.8M0-6.4v12.8" stroke="#d9dec8" stroke-width="1.5" stroke-linecap="round"/></g></g>`;
  return `<g class="carro" data-car data-scale="${l.car}" transform="translate(${x} ${y - 4}) scale(${l.car})">
  <ellipse cx="0" cy="3" rx="49" ry="7" fill="#0f2219" opacity=".5"/>
  <path d="M-22-48h46" stroke="#173329" stroke-width="3" stroke-linecap="round"/>
  <rect x="-15" y="-59" width="30" height="11" rx="4" fill="#d98655" stroke="#173329" stroke-width="2"/>
  <path d="M-8-58v9m16-9v9" stroke="#f6cb98" stroke-width="2"/>
  <path d="M-47-6v-11q0-7 8-9l8-14q4-7 14-7h26q10 0 16 6l13 15 7 3q5 2 5 8v9z" fill="#f2b632" stroke="#132c23" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-36-23l10-16q2-3 8-3h27q8 0 13 6l9 13z" fill="#24463a"/>
  <path d="M-24-24q1-6 7-6t7 6" fill="#e07a5f"/><circle cx="-17" cy="-31.5" r="4.3" fill="#f2c99e"/><path d="M-21.5-32.5q1-6 7-4l2 3z" fill="#7a4a2c"/>
  <path d="M-7-24q1-9 8-9t9 9" fill="#ead49d"/><circle cx="1" cy="-35" r="5.5" fill="#bc805c"/><path d="M-5-36q2-8 9-5l3 4z" fill="#302620"/>
  <path d="M9-24q0-10 9-10 7 0 10 10" fill="#80a992"/><circle cx="17" cy="-36" r="6" fill="#f2c99e"/><path d="M11-37q1-8 10-5l3 5z" fill="#4b3128"/>
  <path d="M-4-43v20M10-43l4 20" stroke="#f2b632" stroke-width="2"/>
  <path d="M-43-14h5m78-3h8" stroke="#fff2bb" stroke-width="3" stroke-linecap="round"/>
  ${wheel(-29)}${wheel(30)}
</g>`;
}

function routeSvg(l: RouteLayout) {
  const last = l.stops.length - 1;
  const stops = l.stops.map(([x, y], i) => `<circle class="viagem__ponto visitado${i === last ? ' viagem__ponto--fim' : ''}" data-ponto cx="${x}" cy="${y}" r="${i === last ? 9 : 6}"/>`).join('');
  const names = l.stops.map(([, , lx, ly], i) => `<text class="viagem__nome${i === last ? ' viagem__nome--fim' : ''}" x="${lx}" y="${ly}" text-anchor="${l.anchor}">${esc(ROUTE_NAMES[i])}</text>`).join('');
  const badges = l.badges
    .map(([cx, y, w], i) => `<rect class="viagem__placa" x="${cx - w / 2}" y="${y}" width="${w}" height="30" rx="15"/><text class="viagem__estrada" x="${cx}" y="${y + 20}" text-anchor="middle">${esc(ROUTE_ROADS[i])}</text>`)
    .join('');
  const [dx, dy, step] = l.dest;
  const dest = ROUTE_DEST.map((t, i) => `<text class="viagem__sub" x="${dx}" y="${dy + i * step}" text-anchor="${l.anchor}">${esc(t)}</text>`).join('');
  return `<svg class="viagem__mapa viagem__mapa--${l.cls}" data-viagem-mapa data-tilt="${l.tilt}" viewBox="0 ${l.y0} ${l.w} ${l.h - l.y0}" aria-hidden="true" focusable="false">
  <g class="viagem__relevo">${l.contours.map((d) => `<path d="${d}"/>`).join('')}</g>
  <path class="viagem__estrada-base" d="${l.path}"/>
  <path class="viagem__estrada-faixa" d="${l.path}"/>
  <path class="viagem__feito" data-route-path d="${l.path}"/>
  ${stops}
  ${familyCar(l)}
  ${badges}${names}${dest}
</svg>`;
}

async function routeMap() {
  const steps = [
    `Saída de ${ROUTE_NAMES[0]} pela ${ROUTE_ROADS[0].replace(' · ', ', Rodovia ')}`,
    `${ROUTE_NAMES[1]}`,
    `${ROUTE_NAMES[2]}`,
    `${ROUTE_NAMES[3]}: seguir pela ${ROUTE_ROADS[1].replace(' · ', ', Rodovia ')}`,
    `${ROUTE_NAMES[4]}: ${site.address.street}, ${site.address.district}, ${site.address.city}/${site.address.region}`,
  ];
  return `<div class="viagem" data-viagem>
  <header class="viagem__topo">
    <p class="viagem__selo">${esc(site.name)} · ${site.address.city}/${site.address.region}</p>
    <h3 class="viagem__titulo">Como chegar ao Sítio do Boris</h3>
    <p class="viagem__apoio">De São Paulo a Pinhalzinho pela Fernão Dias</p>
  </header>
  ${ROUTE_LAYOUTS.map(routeSvg).join('\n  ')}
  <ol class="sr">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
  <footer class="viagem__base">
    <span class="viagem__links"><a href="${esc(links.waze)}" target="_blank" rel="noopener">${await icon('navigation', 'ico ico--sm')}Abrir no Waze</a><a href="${esc(links.maps)}" target="_blank" rel="noopener">${await icon('map-pin', 'ico ico--sm')}Abrir no Google Maps</a></span>
    <span class="viagem__aviso">Rota ilustrativa · Sem escala</span>
  </footer>
</div>`;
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
  'route-map': routeMap,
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
    .replace(/\{\{review\}\}/g, esc(google.writeUrl))
    .replace(/\{\{reviews-url\}\}/g, esc(google.reviewsUrl))
    .replace(/\{\{rating\}\}/g, google.rating)
    .replace(/\{\{reviews-count\}\}/g, String(google.count))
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
