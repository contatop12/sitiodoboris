/** Lightbox (<dialog>) com teclado, toque e pré-carga + filtros da página de fotos. */
type Photo = { k: string; c: string; l: string; t: string; a: string; w: string; s: string; x: number; y: number; b: string };

const dlg = document.querySelector<HTMLDialogElement>('[data-lb]');
let data: Promise<Photo[]> | undefined;
const load = () => (data ??= fetch(dlg!.dataset.src!).then((r) => r.json() as Promise<Photo[]>));

let list: Photo[] = [];
let idx = 0;
let opener: HTMLElement | null = null;

const pic = (p: Photo, eager = true) =>
  `<picture><source type="image/avif" srcset="${p.a}" sizes="100vw"><source type="image/webp" srcset="${p.w}" sizes="100vw"><img src="${p.s}" width="${p.x}" height="${p.y}" alt="${p.t}" style="background:${p.b}" ${eager ? '' : 'loading="lazy"'} decoding="async"></picture>`;

function show(i: number) {
  if (!dlg || !list.length) return;
  idx = (i + list.length) % list.length;
  const p = list[idx];
  dlg.querySelector('[data-lb-stage]')!.innerHTML = pic(p);
  dlg.querySelector('[data-lb-caption]')!.textContent = `${p.l}: ${idx + 1} de ${list.length}`;
  const single = list.length < 2;
  dlg.querySelectorAll<HTMLElement>('[data-lb-prev], [data-lb-next]').forEach((b) => (b.hidden = single));
  // pré-carrega a vizinha
  const n = list[(idx + 1) % list.length];
  if (n && n !== p) new Image().srcset = n.w;
}

export async function open(photos: Photo[], start: number, from?: HTMLElement | null) {
  if (!dlg) return;
  list = photos;
  opener = from ?? null;
  show(start);
  if (!dlg.open) dlg.showModal();
  document.documentElement.style.overflow = 'hidden';
}

export function lightbox() {
  if (!dlg) return;
  dlg.querySelector('[data-lb-close]')!.addEventListener('click', () => dlg.close());
  dlg.querySelector('[data-lb-prev]')!.addEventListener('click', () => show(idx - 1));
  dlg.querySelector('[data-lb-next]')!.addEventListener('click', () => show(idx + 1));
  dlg.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    opener?.focus({ preventScroll: true });
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as Element).matches('[data-lb-stage]')) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'ArrowLeft') show(idx - 1);
  });
  // Deslizar no celular
  let x0: number | null = null;
  dlg.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  dlg.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // Gatilhos: quartos (categoria), faixa da home (foto específica) e grade da galeria
  document.addEventListener('click', async (e) => {
    const t = e.target as Element;
    const byCat = t.closest<HTMLElement>('[data-lb-cat]');
    const bySrc = t.closest<HTMLAnchorElement>('[data-lb-src]');
    const byIdx = t.closest<HTMLAnchorElement>('[data-lb-i]');
    if (!byCat && !bySrc && !byIdx) return;
    if ((e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
    e.preventDefault();
    const all = await load();
    if (byCat) return open(all.filter((p) => p.c === byCat.dataset.lbCat), 0, byCat);
    if (bySrc) {
      const p = all.find((x) => x.k === bySrc.dataset.lbSrc)!;
      const same = all.filter((x) => x.c === p.c);
      return open(same, same.indexOf(p), bySrc);
    }
    // galeria: navega só entre as fotos visíveis no filtro atual
    const visible = [...document.querySelectorAll<HTMLAnchorElement>('[data-gallery] li:not([hidden]) a')];
    const photos = visible.map((a) => all[Number(a.dataset.lbI)]);
    open(photos, visible.indexOf(byIdx!), byIdx);
  });
  // Pré-carrega a lista quando a pessoa demonstra intenção
  document.addEventListener('pointerover', (e) => {
    if ((e.target as Element).closest('[data-lb-cat], [data-lb-src], [data-lb-i]')) load();
  }, { passive: true });
}

/** Filtros da página /galeria/ (com #categoria na URL e transição de visualização) */
export function filters() {
  const grid = document.querySelector('[data-gallery]');
  if (!grid) return;
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const items = [...grid.querySelectorAll<HTMLElement>('li')];
  const status = document.querySelector('[data-gal-status]');
  const apply = (cat: string, push = true) => {
    if (!chips.some((c) => c.dataset.filter === cat)) cat = 'todas';
    const run = () => {
      let n = 0;
      items.forEach((li) => {
        const on = cat === 'todas' || li.dataset.cat === cat;
        li.hidden = !on;
        if (on) n++;
      });
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === cat)));
      const label = chips.find((c) => c.dataset.filter === cat)?.firstChild?.textContent?.trim();
      if (status) status.textContent = cat === 'todas' ? `Mostrando ${n} fotos` : `Mostrando ${n} ${n === 1 ? 'foto' : 'fotos'}: ${label}`;
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(run);
    else run();
    if (push) history.replaceState(null, '', cat === 'todas' ? location.pathname : `#${cat}`);
  };
  chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.filter!)));
  const initial = decodeURIComponent(location.hash.slice(1));
  if (initial) apply(initial, false);
}
