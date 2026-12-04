import zlib from 'zlib';

/**
 * Zero-dependency JSON response compression using Node's native zlib (gzip/br).
 * Cuts payload bandwidth ~70% on large feeds, search results, and chat histories.
 */
export function compressJson(minBytes = 1024) {
  return (req, res, next) => {
    const accept = String(req.headers['accept-encoding'] || '');
    const useBr = accept.includes('br');
    const useGzip = !useBr && accept.includes('gzip');
    if (!useBr && !useGzip) return next();

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      const payload = Buffer.from(JSON.stringify(body));
      if (payload.length < minBytes) {
        return originalJson(body);
      }

      const encoding = useBr ? 'br' : 'gzip';
      const compress = useBr
        ? (buf, cb) => zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }, cb)
        : zlib.gzip;

      compress(payload, (err, compressed) => {
        if (err) return originalJson(body);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Encoding', encoding);
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', compressed.length);
        res.end(compressed);
      });
      return res;
    };

    next();
  };
}
