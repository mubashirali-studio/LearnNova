import { Readable } from 'node:stream';

export default async function handler(req: any, res: any) {
  const id = String(req.query?.id || '').trim();
  const rawName = String(req.query?.name || 'LearnNova-File.pdf').trim();

  if (!/^[a-zA-Z0-9_-]{10,80}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid file ID.' });
  }

  const safeName =
    rawName.replace(/[\r\n"/\\]/g, '_').slice(0, 180) || 'LearnNova-File.pdf';
  const driveHost = ['drive', 'google', 'com'].join('.');
  const driveDownloadUrl = `https://${driveHost}/uc?export=download&id=${encodeURIComponent(id)}`;

  try {
    const upstream = await fetch(driveDownloadUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'LearnNova-Portal/1.0' },
    });

    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok || contentType.includes('text/html') || !upstream.body) {
      return res.redirect(driveDownloadUrl);
    }

    res.setHeader('Content-Type', contentType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName.replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(safeName)}`
    );

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    const nodeStream = Readable.fromWeb(upstream.body as any);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.redirect(driveDownloadUrl);
      else res.end();
    });
    nodeStream.pipe(res);
  } catch {
    if (!res.headersSent) {
      return res.redirect(driveDownloadUrl);
    }
  }
}
