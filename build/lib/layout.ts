/** Documento completo: <head> (SEO, OG, JSON-LD, preloads), cabeçalho, rodapé e botão de WhatsApp. */
import { site, links, nav, fullAddress, faq, rooms, leisure, commonAreas, destinations } from './site.ts';
import { esc, icon } from './components.ts';
import type { Brand } from './images.ts';

export type PageMeta = {
  title: string;
  description: string;
  path: string;
  og?: string;
  ogAlt?: string;
  preload?: string; // srcset AVIF da imagem LCP (preenchido pelo build)
  preloadSizes?: string;
  hero?: boolean;
  noindex?: boolean;
  schema?: 'home' | 'galeria' | 'regiao' | 'pagina';
  breadcrumb?: string;
  updated?: string;
};

export type Assets = { css: string; js: string; fonts: string[]; brand: Brand; ogUrl: string };

const abs = (p: string) => (p.startsWith('http') ? p : site.url + p);

function schema(m: PageMeta, a: Assets) {
  const id = (s: string) => `${site.url}/#${s}`;
  const pageUrl = abs(m.path);
  const business = {
    '@type': ['LodgingBusiness', 'Place'],
    '@id': id('sitio'),
    name: site.name,
    description: site.description,
    url: site.url + '/',
    logo: abs('/logo.png'),
    image: [abs(a.ogUrl)],
    telephone: site.phone.e164,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${site.address.street}, ${site.address.district}`,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postal,
      addressCountry: site.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: links.maps,
    sameAs: [site.instagram],
    numberOfRooms: rooms.length,
    maximumAttendeeCapacity: site.capacity,
    amenityFeature: [...leisure, ...commonAreas].map((l) => ({ '@type': 'LocationFeatureSpecification', name: l.label, value: true })),
    containsPlace: rooms.map((r) => ({
      '@type': r.kind.startsWith('Crian') ? 'Room' : 'Suite',
      name: r.name,
      description: [r.where + (r.size ? `, ${r.size}` : ''), ...r.beds, ...r.extras].join('; '),
      occupancy: { '@type': 'QuantitativeValue', maxValue: r.sleeps, unitText: 'pessoas' },
    })),
    contactPoint: { '@type': 'ContactPoint', telephone: site.phone.e164, contactType: 'reservations', availableLanguage: 'pt-BR', name: site.host },
    containedInPlace: { '@type': 'City', name: 'Pinhalzinho', containedInPlace: { '@type': 'State', name: 'São Paulo' } },
  };
  const website = { '@type': 'WebSite', '@id': id('website'), url: site.url + '/', name: site.name, inLanguage: site.lang, publisher: { '@id': id('sitio') } };
  const page: Record<string, unknown> = {
    '@type': m.schema === 'galeria' ? ['WebPage', 'ImageGallery'] : m.schema === 'home' ? ['WebPage', 'AboutPage'] : 'WebPage',
    '@id': pageUrl + '#pagina',
    url: pageUrl,
    name: m.title,
    description: m.description,
    inLanguage: site.lang,
    isPartOf: { '@id': id('website') },
    about: { '@id': id('sitio') },
    primaryImageOfPage: { '@type': 'ImageObject', url: abs(a.ogUrl), width: 1200, height: 630 },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.resposta'] },
    ...(m.updated ? { dateModified: m.updated } : {}),
  };
  const graph: unknown[] = [business, website, page];
  if (m.path !== '/') {
    page.breadcrumb = { '@id': pageUrl + '#trilha' };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': pageUrl + '#trilha',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: site.url + '/' },
        { '@type': 'ListItem', position: 2, name: m.breadcrumb ?? m.title, item: pageUrl },
      ],
    });
  }
  if (m.schema === 'home') {
    graph.push({
      '@type': 'FAQPage',
      '@id': pageUrl + '#duvidas',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  if (m.schema === 'regiao') {
    graph.push({
      '@type': 'ItemList',
      name: 'Passeios perto do Sítio do Boris',
      itemListElement: destinations.map((d, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': ['City', 'TouristDestination'], name: `${d.name}, SP`, description: `${d.short} A ${d.km} km do Sítio do Boris.` },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

export async function layout(m: PageMeta, body: string, a: Assets) {
  const canonical = abs(m.path);
  const b = a.brand;
  const navHtml = nav.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join('');
  const wa = esc(links.wa());
  return `<!doctype html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>document.documentElement.classList.add('js')</script>
<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.description)}">
${m.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'}
<link rel="canonical" href="${canonical}">
${a.fonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${m.preload ? `<link rel="preload" as="image" type="image/avif" imagesrcset="${m.preload}" imagesizes="${m.preloadSizes ?? '100vw'}" fetchpriority="high">` : ''}
<style>${a.css}</style>
<link rel="modulepreload" href="${a.js}">
<script type="module" src="${a.js}"></script>
<meta name="theme-color" content="#1d3a2f">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="text/plain" title="Resumo para IAs" href="/llms.txt">
<link rel="dns-prefetch" href="https://wa.me">
<meta property="og:type" content="website">
<meta property="og:locale" content="${site.locale}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(m.title)}">
<meta property="og:description" content="${esc(m.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs(a.ogUrl)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(m.ogAlt ?? `${site.name}, sítio para famílias em Pinhalzinho – SP`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(m.title)}">
<meta name="twitter:description" content="${esc(m.description)}">
<meta name="twitter:image" content="${abs(a.ogUrl)}">
<meta name="geo.region" content="BR-SP">
<meta name="geo.placename" content="Pinhalzinho">
<meta name="geo.position" content="${site.geo.lat};${site.geo.lng}">
<meta name="ICBM" content="${site.geo.lat}, ${site.geo.lng}">
<script type="application/ld+json">${schema(m, a)}</script>
<script type="speculationrules">{"prerender":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}],"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"conservative"}]}</script>
</head>
<body class="${m.hero ? 'tem-hero' : 'sem-hero'}">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo" data-header>
  <div class="topo__in">
    <a class="marca" href="/" aria-label="${site.name}, página inicial">
      <img class="marca__emb marca__emb--claro" src="${b.emblemLight}" width="${b.ew}" height="${b.eh}" alt="">
      <img class="marca__emb marca__emb--escuro" src="${b.emblemDark}" width="${b.ew}" height="${b.eh}" alt="">
      <span class="marca__nome">Sítio do Boris<small>Pinhalzinho – SP</small></span>
    </a>
    <nav class="menu" id="menu" aria-label="Principal">
      <ul>${navHtml}</ul>
      <a class="btn btn--ipe menu__cta" href="${wa}" target="_blank" rel="noopener" data-track="whatsapp-menu">${await icon('message-circle', 'ico ico--sm')}Consultar datas</a>
    </nav>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" data-menu-btn><span></span><span class="sr">Abrir menu</span></button>
  </div>
</header>
<main id="conteudo" tabindex="-1">
${body}
</main>
<footer class="rodape">
  <svg class="rodape__morro" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120V64c120-30 220-52 360-34s210 46 380 32 260-70 420-60 210 34 280 46v72z"/></svg>
  <div class="rodape__in">
    <div class="rodape__marca">
      <img src="${b.logoLight}" width="${b.w}" height="${b.h}" alt="${site.name}, Pinhalzinho – SP" loading="lazy" decoding="async">
      <p>Sítio aconchegante em Pinhalzinho – SP, cercado de natureza, com estrutura completa para famílias que buscam descanso e tranquilidade.</p>
      <a class="rodape__social" href="${site.instagram}" target="_blank" rel="noopener">${await icon('instagram', 'ico ico--sm')}${site.instagramHandle}</a>
    </div>
    <nav class="rodape__col" aria-label="Rodapé">
      <h2>Navegue</h2>
      <ul>
        <li><a href="/">Início</a></li>
        ${navHtml}
        <li><a href="/#contato">Contato</a></li>
        <li><a href="/politica-de-privacidade/">Política de privacidade</a></li>
      </ul>
    </nav>
    <div class="rodape__col">
      <h2>Como chegar</h2>
      <address>${esc(site.address.street)}<br>${esc(site.address.district)}<br>${site.address.city}/${site.address.region}, CEP ${site.address.postal}</address>
      <p class="rodape__rotas"><a href="${esc(links.waze)}" target="_blank" rel="noopener">${await icon('navigation', 'ico ico--sm')}Waze</a><a href="${esc(links.maps)}" target="_blank" rel="noopener">${await icon('map-pin', 'ico ico--sm')}Google Maps</a></p>
    </div>
    <div class="rodape__col">
      <h2>Fale com a gente</h2>
      <p>${site.host}<br><a href="${wa}" target="_blank" rel="noopener">${site.phone.display}</a></p>
      <a class="btn btn--ipe" href="${wa}" target="_blank" rel="noopener" data-track="whatsapp-rodape">${await icon('message-circle', 'ico ico--sm')}Chamar no WhatsApp</a>
    </div>
  </div>
  <div class="rodape__base">
    <p>© ${new Date().getFullYear()} ${site.name}. Todos os direitos reservados.</p>
    <p><a class="rodape__credito" href="${site.credit.url}" target="_blank" rel="noopener">Desenvolvido por ${site.credit.name}</a></p>
  </div>
</footer>
<a class="wa-flutuante" href="${wa}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp" data-track="whatsapp-flutuante">${await icon('message-circle')}<span>WhatsApp</span></a>
<dialog class="lb" data-lb aria-label="Fotos ampliadas">
  <div class="lb__palco" data-lb-stage></div>
  <p class="lb__legenda" data-lb-caption></p>
  <button class="lb__fechar" type="button" data-lb-close aria-label="Fechar">${await icon('x')}</button>
  <button class="lb__nav lb__nav--ant" type="button" data-lb-prev aria-label="Foto anterior">${await icon('chevron-left')}</button>
  <button class="lb__nav lb__nav--prox" type="button" data-lb-next aria-label="Próxima foto">${await icon('chevron-right')}</button>
</dialog>
</body>
</html>`;
}

export { fullAddress };
