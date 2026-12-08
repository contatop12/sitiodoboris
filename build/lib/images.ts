/**
 * Pipeline de imagens: AVIF + WebP em várias larguras a partir dos originais em src/assets/img.
 * Nome com hash do conteúdo (cache imutável) e cache em disco (.cache/img) — só o 1º build é lento.
 */
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, mkdir, copyFile, access, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { paths } from './paths.ts';

sharp.concurrency(0);

export type ImageInfo = {
  width: number;
  height: number;
  avif: string;
  webp: string;
  fallback: string;
  largest: string;
  widths: number[];
  /** cor média (placeholder enquanto carrega) */
  color: string;
};

export const WIDTHS = { default: [480, 800, 1200, 1600], gallery: [480, 960, 1600], small: [320, 640] };
const cache = new Map<string, Promise<ImageInfo>>();
const exists = (p: string) => access(p).then(() => true, () => false);
const hashOf = (buf: Buffer) => createHash('sha1').update(buf).digest('hex').slice(0, 8);

// Limita encodes simultâneos (AVIF é pesado; evita estourar memória no 1º build)
let running = 0;
const queue: (() => void)[] = [];
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 6) await new Promise<void>((r) => queue.push(r));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    queue.shift()?.();
  }
}

export function getImage(src: string, widths = WIDTHS.default): Promise<ImageInfo> {
  const key = `${src}|${widths.join(',')}`;
  if (!cache.has(key)) cache.set(key, processImage(src, widths));
  return cache.get(key)!;
}

async function processImage(src: string, widths: number[]): Promise<ImageInfo> {
  const buf = await readFile(join(paths.img, src)).catch(() => {
    throw new Error(`Imagem não encontrada: src/assets/img/${src}`);
  });
  const hash = hashOf(buf);
  const meta = await sharp(buf).metadata();
  const ow = meta.width!;
  const oh = meta.height!;
  const name = parse(src).name.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const cap = Math.min(ow, Math.max(...widths));
  const ws = [...new Set([...widths.filter((w) => w < cap), cap])].sort((a, b) => a - b);
  await mkdir(paths.imgCache, { recursive: true });
  await mkdir(paths.distImg, { recursive: true });

  const statsFile = join(paths.imgCache, `${name}.${hash}.color`);
  let color = (await readFile(statsFile, 'utf8').catch(() => '')).trim();
  if (!color) {
    const { dominant } = await sharp(buf).resize(32).stats();
    color = `rgb(${dominant.r} ${dominant.g} ${dominant.b})`;
    await writeFile(statsFile, color);
  }

  await Promise.all(
    ws.flatMap((w) =>
      (['avif', 'webp'] as const).map(async (fmt) => {
        const file = `${name}.${hash}-${w}.${fmt}`;
        const cached = join(paths.imgCache, file);
        if (!(await exists(cached))) {
          await slot(async () => {
            const pipe = sharp(buf).rotate().resize({ width: w, withoutEnlargement: true });
            if (fmt === 'avif') await pipe.avif({ quality: 50, effort: 4, chromaSubsampling: '4:2:0' }).toFile(cached);
            else await pipe.webp({ quality: 74, effort: 5, smartSubsample: true }).toFile(cached);
          });
        }
        await copyFile(cached, join(paths.distImg, file));
      }),
    ),
  );
  const url = (w: number, fmt: string) => `/img/${name}.${hash}-${w}.${fmt}`;
  const mid = ws.find((w) => w >= 800) ?? ws[ws.length - 1];
  return {
    width: ow,
    height: oh,
    widths: ws,
    color,
    avif: ws.map((w) => `${url(w, 'avif')} ${w}w`).join(', '),
    webp: ws.map((w) => `${url(w, 'webp')} ${w}w`).join(', '),
    fallback: url(mid, 'webp'),
    largest: url(ws[ws.length - 1], 'webp'),
  };
}

/** Logo de traço (fundo branco) → PNG/WebP transparente numa cor só. */
async function recolor(buf: Buffer, hex: string) {
  const { data, info } = await sharp(buf).flatten({ background: '#ffffff' }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const alpha = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) alpha[i] = Math.max(0, Math.min(255, Math.round((255 - data[i]) * 1.25)));
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return sharp({ create: { width: info.width, height: info.height, channels: 3, background: { r, g, b } } })
    .joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } })
    .png()
    .toBuffer();
}

export type Brand = { logoLight: string; logoDark: string; emblemLight: string; emblemDark: string; w: number; h: number; ew: number; eh: number };

/** Gera logo (claro/escuro), emblema recortado e ícones (favicon, apple-touch, PWA). */
export async function makeBrand(dark: string, light: string, bg: string): Promise<Brand> {
  const src = await readFile(join(paths.img, 'marca/logo-sitio-do-boris.png'));
  const meta = await sharp(src).metadata();
  // Emblema circular = parte de cima do logo, sem as margens brancas
  const band = await sharp(src).flatten({ background: '#fff' }).extract({ left: 0, top: 0, width: meta.width!, height: 150 }).png().toBuffer();
  const top = await sharp(band).trim({ threshold: 20 }).png().toBuffer();
  const em = await sharp(top).metadata();
  const out = join(paths.dist, 'brand');
  await mkdir(out, { recursive: true });
  const h = hashOf(src);
  const save = async (buf: Buffer, name: string) => {
    await sharp(buf).webp({ quality: 90, alphaQuality: 90, effort: 6 }).toFile(join(out, `${name}.${h}.webp`));
    return `/brand/${name}.${h}.webp`;
  };
  const brand: Brand = {
    logoLight: await save(await recolor(src, light), 'logo-claro'),
    logoDark: await save(await recolor(src, dark), 'logo-escuro'),
    emblemLight: await save(await recolor(top, light), 'emblema-claro'),
    emblemDark: await save(await recolor(top, dark), 'emblema-escuro'),
    w: meta.width!, h: meta.height!, ew: em.width!, eh: em.height!,
  };
  // PNG do logo para JSON-LD (Google não aceita WebP em todos os validadores)
  await sharp(await recolor(src, dark)).flatten({ background: '#ffffff' }).png({ compressionLevel: 9, palette: true }).toFile(join(paths.dist, 'logo.png'));

  // Ícones: emblema claro sobre círculo/quadrado verde
  const emblem = await recolor(top, light);
  const icon = async (size: number, file: string, pad: number, round: boolean) => {
    const inner = Math.round(size * pad);
    const e = await sharp(emblem).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const shape = Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${round ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${bg}"/>` : `<rect width="${size}" height="${size}" fill="${bg}"/>`}</svg>`);
    await sharp(shape).composite([{ input: e, gravity: 'center' }]).png({ compressionLevel: 9 }).toFile(join(paths.dist, file));
  };
  await icon(32, 'favicon-32.png', 0.9, true);
  await icon(180, 'apple-touch-icon.png', 0.78, false);
  await icon(192, 'icon-192.png', 0.8, true);
  await icon(512, 'icon-512.png', 0.8, true);
  await icon(512, 'icon-maskable-512.png', 0.6, false);
  await copyFile(join(paths.dist, 'favicon-32.png'), join(paths.dist, 'favicon.ico')).catch(() => {});
  return brand;
}

/** Imagem Open Graph 1200×630: foto + faixa verde com o logo claro. */
export async function makeOgImage(src: string, slug: string, green: string, light: string): Promise<string> {
  const buf = await readFile(join(paths.img, src));
  const file = `og-${slug}.${hashOf(buf).slice(0, 6)}.jpg`;
  const cached = join(paths.imgCache, `v3-${file}`);
  await mkdir(join(paths.dist, 'og'), { recursive: true });
  if (!(await exists(cached))) {
    const W = 1200, H = 630;
    const photo = await sharp(buf).rotate().resize(W, H, { fit: 'cover' }).toBuffer();
    const shade = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${green}" stop-opacity=".92"/><stop offset=".55" stop-color="${green}" stop-opacity=".35"/><stop offset="1" stop-color="${green}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`);
    const logo = await sharp(await recolor(await readFile(join(paths.img, 'marca/logo-sitio-do-boris.png')), light)).resize({ width: 420 }).png().toBuffer();
    await sharp(photo).composite([{ input: shade }, { input: logo, left: 70, top: 190 }]).jpeg({ quality: 80, mozjpeg: true }).toFile(cached);
  }
  await copyFile(cached, join(paths.dist, 'og', file));
  return `/og/${file}`;
}
