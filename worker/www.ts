/**
 * Worker sitiodoboris-www: www.sitiodoboris.com.br → https://sitiodoboris.com.br (301, mantém caminho e query).
 * Publicar: npm run deploy:www
 */
export default {
  fetch(req: Request): Response {
    const url = new URL(req.url);
    url.protocol = 'https:';
    url.hostname = 'sitiodoboris.com.br';
    url.port = '';
    return new Response(null, {
      status: 301,
      headers: { location: url.toString(), 'cache-control': 'public, max-age=86400' },
    });
  },
};
