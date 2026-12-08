# Sítio do Boris — site estático (HTML, CSS e TypeScript)

Recriação do site [sitiodoboris.com.br](https://sitiodoboris.com.br) (antes em WordPress + Divi + Elementor) com novo layout,
fotos otimizadas, SEO técnico, dados estruturados e arquivos para buscadores e IAs. Saída 100% estática em `dist/`,
publicada no **Cloudflare Workers (Static Assets)**.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (Node 22+) |
| `npm run dev` | Build + servidor com recarga automática em http://localhost:4321 (`PORT=xxxx` para trocar) |
| `npm run build` | Gera o site em `dist/` |
| `npm run check` | Audita o `dist/`: links internos, H1, title/description, canonical, JSON-LD, `alt`, ids, crédito P12 |
| `npm run preview` | Serve o `dist/` como em produção |
| `npm run typecheck` | Verifica os tipos do TypeScript |
| `npm run cf:dev` | Roda no runtime da Cloudflare (http://localhost:8787), com `_headers`, `_redirects` e 404 |
| `npm run deploy:check` | `wrangler deploy --dry-run` + auditoria (não publica) |
| `npm run deploy` | Build + publicação no Workers |

O primeiro build leva ~2 min (codificação AVIF de 130+ fotos); os seguintes usam o cache em `.cache/` e levam ~2 s.

## Onde editar

- **Dados do negócio** (telefone, endereço, quartos, lazer, regras, FAQ, passeios): `build/lib/site.ts` — fonte única
  usada no HTML, no JSON-LD, no `llms.txt` e no rodapé.
- **Páginas**: `src/pages/*.html`. O topo de cada arquivo tem um bloco `<!--- {json} --->` com title, description, URL, imagem OG e tipo de schema.
- **Fotos**: `src/assets/img/` (originais). A galeria vem de `src/data/galeria.json` (gerado por `tools/import-original.mjs`).
- **Estilos**: `src/css/main.css` (vai inline no `<head>`; ~8 KB comprimido).
- **Interações**: `src/ts/main.ts` e `src/ts/modules/*`.

Componentes de build usados nas páginas (viram HTML final na compilação):
`<x-img>` (`<picture>` AVIF/WebP responsivo com `width/height` e cor de fundo), `<x-icon>` (Lucide inline), `<x-rooms>`,
`<x-faq>`, `<x-rules>`, `<x-leisure>`, `<x-areas>`, `<x-destinations>`, `<x-strip>`, `<x-gallery>`, `<x-nap>`.
Marcadores: `{{wa}}`, `{{wa:mensagem pronta}}`, `{{phone}}`, `{{maps}}`, `{{waze}}`, `{{address}}`, `{{review}}`.

## Páginas

| URL | Conteúdo |
|---|---|
| `/` | Hero, mapa "Como chegar" com o carro da família + números do sítio, sobre, acomodações (fotos de cada quarto em lightbox), lazer, faixa de fotos, relatos do Google com fotos de hóspedes (`#avaliacoes`), região, regras, FAQ, orçamento pelo WhatsApp, convite para avaliar |
| `/galeria/` | 130 fotos em 20 ambientes, filtros (com `#ambiente` na URL) e lightbox com teclado e gesto |
| `/pinhalzinho/` | Guia da região com distâncias e rota a partir do sítio |
| `/politica-de-privacidade/` | LGPD |
| `404.html` | Página de erro com caminhos de volta |

URLs antigas do WordPress (`/2020/...`, `/category/...`, `/author/...`, sitemaps do Yoast, `/wp-content/uploads/...`) têm 301 em `src/static/_redirects`.

## O que foi otimizado

**Desempenho**
- Fotos: AVIF + WebP em até 4 larguras com `srcset/sizes`, `width/height` (sem CLS), `loading="lazy"`, cor dominante como placeholder
  e preload da imagem principal (LCP) com `fetchpriority="high"`. Nomes de arquivo descritivos.
- Fontes: Young Serif e Figtree auto-hospedadas (woff2, subconjunto latino) com preload; fontes de reserva com métricas ajustadas.
- CSS inline (sem requisição bloqueante), JS de ~4 KB (gzip) em módulo; lista de fotos do lightbox só carrega quando alguém abre uma foto.
- Mapa do Google só carrega sob demanda. Sem jQuery, Divi, Elementor nem Google Fonts externos.
- Pré-carregamento: Speculation Rules (pré-renderiza páginas internas), `modulepreload`, `dns-prefetch`, View Transitions entre páginas.
- Cache imutável para `/img`, `/assets`, `/fonts`, `/brand` (`_headers`).

**SEO, GEO e AEO**
- Title, description, canonical, Open Graph (imagem 1200×630 por página) e Twitter Card em todas as páginas.
- JSON-LD em grafo: `LodgingBusiness` com endereço, geo, capacidade, quartos (`Suite`/`Room` com ocupação) e comodidades;
  `WebSite`, `WebPage`, `BreadcrumbList`, `FAQPage` (gerado do FAQ visível), `ImageGallery`, `ItemList` de destinos e `speakable`.
- Respostas diretas (`.resposta`) no topo das páginas para buscadores e IAs.
- `sitemap.xml` com imagens (`lastmod` do último commit), `robots.txt` (buscadores e assistentes de IA liberados),
  `llms.txt`, `llms-full.txt`, `manifest.webmanifest`, `humans.txt`.
- O domínio de teste `*.workers.dev` responde com `X-Robots-Tag: noindex` para não competir com o domínio oficial.

**Animações e interações**
- Entrada do título palavra por palavra; foto do hero com parallax; carro da família percorrendo o mapa São Paulo → sítio conforme a rolagem (volta ao subir; parado no destino com movimento reduzido ou sem JS);
  blocos entram ao rolar; faixa de fotos com arrasto; lightbox; FAQ com animação; cabeçalho que some ao descer e volta ao subir.
- Tudo respeita `prefers-reduced-motion`.

**Conversão**
- WhatsApp com mensagem pronta em todos os CTAs; formulário de orçamento que valida datas e o limite de 14 pessoas, monta a mensagem e registra o pedido (`POST /api/lead` no Worker `worker/index.ts` → webhook do n8n → planilha; secret `LEAD_WEBHOOK_URL`, com `wrangler secret put`). O restante do site continua 100% estático.
- Eventos `contato_whatsapp` / `orcamento_whatsapp` vão para o `dataLayer` se um GTM for instalado.

## Domínio

- `sitiodoboris.com.br/*` é rota do Worker `sitiodoboris` (`routes` em `wrangler.jsonc`). O registro A do domínio (proxy ligado)
  ainda aponta para a hospedagem antiga, mas a rota atende todas as requisições antes dela. O token OAuth do wrangler não edita DNS;
  por isso rota e não domínio personalizado.
- `www.sitiodoboris.com.br/*` é rota do Worker `sitiodoboris-www` (`wrangler.www.jsonc` + `worker/www.ts`), que só redireciona 301
  para o domínio sem www. Só funciona com o registro do www com proxy ligado (nuvem laranja). Publicar com `npm run deploy:www`.
- E-mail continua na hospedagem antiga (MX `_dc-mx…`, `mail.` e `webmail.` → 2.24.68.90); esses registros não são do site.
  Por isso o HSTS não usa `includeSubDomains` (o webmail não tem HTTPS válido).
- Voltar ao WordPress (emergência): apagar as rotas em Workers → sitiodoboris / sitiodoboris-www → Domínios e rotas.
  O DNS continua apontando para 2.24.68.90.

---
Desenvolvido por [P12 Digital](https://p12digital.com.br/).

## Avaliações e mapa

- Nota, total e links do perfil no Google: `build/lib/site.ts` → `google` (fonte única do selo do hero, da seção `#avaliacoes` e do llms.txt).
- Relatos: `build/lib/site.ts` → `reviews` (texto original, trecho exibido e fotos da própria pessoa em `src/assets/img/avaliacoes/`).
- Mapa "Como chegar": `build/lib/components.ts` → `ROUTE_LAYOUTS` (desenho largo e vertical) e `src/ts/modules/ui.ts` → `route()`.
