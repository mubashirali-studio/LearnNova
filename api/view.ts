// Serves an HTML study file rendered (interactive), so students never see raw code.
// Non-HTML files keep using their Drive View link in the UI.
export default async function handler(req: any, res: any) {
  const id = String(req.query?.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,80}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid file ID.' });
  }
  const driveHost = ['drive', 'google', 'com'].join('.');
  const driveDownloadUrl = `https://${driveHost}/uc?export=download&id=${encodeURIComponent(id)}`;
  try {
    const upstream = await fetch(driveDownloadUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'LearnNova-Portal/1.0' },
    });
    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !upstream.body) {
      return res.redirect(`https://${driveHost}/file/d/${encodeURIComponent(id)}/view`);
    }
    // Only render HTML inline; anything else goes to Drive View.
    const isHtmlType = contentType.includes('text/html') || contentType.includes('application/octet-stream');
    if (!isHtmlType) {
      return res.redirect(`https://${driveHost}/file/d/${encodeURIComponent(id)}/view`);
    }
    const html = await upstream.text();
    if (!/^\s*(<!doctype html|<html)/i.test(html)) {
      return res.redirect(`https://${driveHost}/file/d/${encodeURIComponent(id)}/view`);
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline');
    // Isolate the rendered file from the website origin, keep its own JS working.
    res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-modals');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate');
    return res.status(200).send(html);
  } catch {
    return res.redirect(`https://${driveHost}/file/d/${encodeURIComponent(id)}/view`);
  }
}
