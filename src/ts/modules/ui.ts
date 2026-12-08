/** Cabeçalho, menu, animações de rolagem, mapa "Como chegar", faixa de fotos, mapa e WhatsApp flutuante. */
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** Um único listener de scroll (rAF) para tudo que depende da posição */
const onScroll: ((y: number) => void)[] = [];
let ticking = false;
addEventListener(
  'scroll',
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      onScroll.forEach((f) => f(y));
      ticking = false;
    });
  },
  { passive: true },
);
export const runScroll = () => onScroll.forEach((f) => f(scrollY));

export function header() {
  const h = $('[data-header]');
  if (!h) return;
  let last = 0;
  onScroll.push((y) => {
    h.classList.toggle('topo--solido', y > 40);
    const menuOpen = document.body.classList.contains('menu-aberto');
    h.classList.toggle('topo--oculto', !menuOpen && y > 500 && y > last + 4);
    if (y < last - 4 || y < 500) h.classList.remove('topo--oculto');
    last = y;
  });

  const btn = $<HTMLButtonElement>('[data-menu-btn]');
  const menu = $('#menu');
  if (!btn || !menu) return;
  $$('li', menu).forEach((li, i) => li.style.setProperty('--i', String(i)));
  const set = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.sr')!.textContent = open ? 'Fechar menu' : 'Abrir menu';
    menu.classList.toggle('menu--aberto', open);
    document.body.classList.toggle('menu-aberto', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) $<HTMLAnchorElement>('a', menu)?.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) set(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      set(false);
      btn.focus();
    }
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', (e) => e.matches && set(false));

  // Link ativo do menu conforme a seção visível (home) ou a página
  const links = $$<HTMLAnchorElement>('#menu ul a');
  const path = location.pathname;
  links.forEach((a) => {
    const u = new URL(a.href);
    if (!u.hash && u.pathname === path) a.setAttribute('aria-current', 'page');
  });
  if (path === '/') {
    const map = new Map<Element, HTMLAnchorElement>();
    links.forEach((a) => {
      const id = new URL(a.href).hash.slice(1);
      const sec = id && document.getElementById(id);
      if (sec) map.set(sec, a);
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((l) => l.removeAttribute('aria-current'));
          map.get(en.target)?.setAttribute('aria-current', 'true');
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    map.forEach((_, s) => io.observe(s));
  }
}

/** Entrada suave dos blocos ao rolar; itens de um grupo entram em sequência */
export function reveal() {
  const els = $$('[data-reveal]');
  if (reduced || !('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('visivel'));
  $$('[data-reveal-group], .quartos, .placas, .regras').forEach((g) =>
    $$(':scope > [data-reveal], :scope > * > [data-reveal]', g).forEach((e, i) => e.style.setProperty('--i', String(i % 4))),
  );
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visivel');
          io.unobserve(en.target);
        }
      }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  els.forEach((e) => io.observe(e));
}

/** Foto do hero desce mais devagar que a página */
export function parallax() {
  const el = $('[data-parallax]');
  if (!el || reduced) return;
  const h = innerHeight;
  onScroll.push((y) => {
    if (y < h * 1.2) el.style.transform = `translate3d(0, ${y * 0.28}px, 0)`;
  });
}

/**
 * Como chegar: o carro da família anda pela rota conforme a rolagem (e volta quando a página sobe).
 * O SVG já vem completo do build (carro no destino), que é o estado sem JS e com movimento reduzido.
 * Não prende a rolagem: o trajeto começa quando o mapa aparece e termina com ele ainda inteiro na tela.
 */
export function route() {
  const box = $('[data-viagem]');
  if (!box || reduced) return;
  type RouteMap = { path: SVGPathElement; car: SVGGElement; wheels: SVGGElement[]; len: number; scale: number; tilt: boolean; stops: { el: Element; at: number }[] };
  const maps = new Map<SVGSVGElement, RouteMap>();
  const setup = (svg: SVGSVGElement): RouteMap => {
    const path = $<SVGPathElement>('[data-route-path]', svg)!;
    const car = $<SVGGElement>('[data-car]', svg)!;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`;
    // Posição de cada marcador no caminho (0–1), pela menor distância
    const samples = Array.from({ length: 401 }, (_, i) => path.getPointAtLength((len * i) / 400));
    const stops = $$<SVGCircleElement>('[data-ponto]', svg).map((el) => {
      const x = el.cx.baseVal.value, y = el.cy.baseVal.value;
      let best = Infinity, at = 0;
      samples.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < best) (best = d), (at = i / 400);
      });
      return { el, at };
    });
    const m = { path, car, len, stops, wheels: $$<SVGGElement>('[data-roda]', car), scale: Number(car.dataset.scale) || 1, tilt: svg.dataset.tilt === 'true' };
    maps.set(svg, m);
    return m;
  };
  const draw = (m: RouteMap, p: number) => {
    const t = m.len * p;
    const pt = m.path.getPointAtLength(t);
    let angle = 0;
    if (m.tilt) {
      // inclinação pela tangente média num trecho curto: acompanha as curvas sem tremer
      const a = m.path.getPointAtLength(Math.max(0, t - 16));
      const b = m.path.getPointAtLength(Math.min(m.len, t + 16));
      angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    }
    const bump = p > 0 && p < 1 ? Math.sin(t / 7) * 0.7 : 0;
    m.car.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${(pt.y - 4 + bump).toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${m.scale})`);
    m.path.style.strokeDashoffset = (m.len - t).toFixed(1);
    const spin = ((t / (9 * m.scale)) * 180) / Math.PI;
    m.wheels.forEach((w) => w.setAttribute('transform', `rotate(${(spin % 360).toFixed(0)})`));
    m.stops.forEach((s) => s.el.classList.toggle('visitado', p >= s.at - 0.004));
  };
  const topo = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 76;
  const update = () => {
    const svg = $$<SVGSVGElement>('[data-viagem-mapa]', box).find((s) => s.getBoundingClientRect().width > 0);
    if (!svg) return;
    const m = maps.get(svg) ?? setup(svg);
    const r = svg.getBoundingClientRect();
    const end = topo() + 16; // fim: topo do mapa logo abaixo do cabeçalho, mapa inteiro visível
    const start = Math.max(innerHeight - r.height * 0.55, end + 260); // início: pouco mais da metade do mapa na tela
    draw(m, Math.min(1, Math.max(0, (start - r.top) / (start - end))));
  };
  onScroll.push(update);
  addEventListener('resize', update, { passive: true });
  update();
}

/** Faixa de fotos: arrastar com o mouse (no toque a rolagem já é nativa) */
export function strip() {
  $$('[data-strip]').forEach((el) => {
    let down = false, startX = 0, startL = 0, moved = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; startX = e.clientX; startL = el.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) { moved = true; el.classList.add('faixa--arrastando'); }
      el.scrollLeft = startL - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      requestAnimationFrame(() => el.classList.remove('faixa--arrastando'));
    });
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
}

/** Mapa do Google só carrega quando a pessoa pede (privacidade e desempenho) */
export function mapFacade() {
  const box = $('[data-map]');
  const btn = $('[data-map-load]', box ?? document);
  btn?.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=-22.7508659,-46.5596466&z=14&output=embed';
    f.title = 'Mapa com a localização do Sítio do Boris em Pinhalzinho – SP';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    f.allowFullscreen = true;
    box!.innerHTML = '';
    box!.append(f);
  });
}

/** Esconde o botão flutuante quando o formulário ou o rodapé já estão na tela */
export function waFloat() {
  const b = $('.wa-flutuante');
  const targets = $$('#contato, .rodape');
  if (!b || !targets.length) return;
  const seen = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    b.classList.toggle('wa--oculto', seen.size > 0);
  });
  targets.forEach((t) => io.observe(t));
}

/** Cliques em WhatsApp/rotas viram eventos para o GTM/GA4, se um dia forem instalados */
export function tracking() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLElement>('[data-track]');
    if (!a) return;
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer?.push({ event: 'contato_whatsapp', origem: a.dataset.track });
  });
}
