// Fast download: send the browser straight to Google's download servers
// instead of streaming the file through this function (extra hop = slow).
export default async function handler(req: any, res: any) {
  const id = String(req.query?.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,80}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid file ID.' });
  }
  const url = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
  res.setHeader('Cache-Control', 'no-store');
  return res.redirect(302, url);
}
