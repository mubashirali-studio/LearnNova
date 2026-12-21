import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type DriveTerm = 'handouts' | 'midterm-preparation' | 'midterm-objective-subjective' | 'midterm-practice-papers' | 'midterm-helping-material' | 'finalterm-preparation' | 'finalterm-objective-subjective' | 'finalterm-practice-papers' | 'finalterm-helping-material';

interface DriveFileEntry {
  id: string;
  name: string;
  url: string;
  mimeType: string;
}

interface CacheEntry {
  files: DriveFileEntry[];
  fetchedAt: number;
}

const FOLDER_CONFIG: Record<DriveTerm, { id: string; folderUrl: string }> = {
  'handouts': { id: '1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX', folderUrl: 'https://drive.google.com/drive/folders/1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX?usp=drive_link' },
  'midterm-preparation': { id: '1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g', folderUrl: 'https://drive.google.com/drive/folders/1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g?usp=drive_link' },
  'midterm-objective-subjective': { id: '1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb', folderUrl: 'https://drive.google.com/drive/folders/1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb?usp=drive_link' },
  'midterm-practice-papers': { id: '1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR', folderUrl: 'https://drive.google.com/drive/folders/1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR?usp=drive_link' },
  'midterm-helping-material': { id: '1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK', folderUrl: 'https://drive.google.com/drive/folders/1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK?usp=drive_link' },
  'finalterm-preparation': { id: '1acaIQNSjslDv4cksOFo41AtbguyrxfSL', folderUrl: 'https://drive.google.com/drive/folders/1acaIQNSjslDv4cksOFo41AtbguyrxfSL?usp=drive_link' },
  'finalterm-objective-subjective': { id: '1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI', folderUrl: 'https://drive.google.com/drive/folders/1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI?usp=drive_link' },
  'finalterm-practice-papers': { id: '1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI', folderUrl: 'https://drive.google.com/drive/folders/1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI?usp=drive_link' },
  'finalterm-helping-material': { id: '1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq', folderUrl: 'https://drive.google.com/drive/folders/1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq?usp=drive_link' },
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const folderCache = new Map<DriveTerm, CacheEntry>();

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_match, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

function parseEmbeddedDriveHtml(html: string): DriveFileEntry[] {
  const entryRegex =
    /<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?(?:drive-thirdparty\.googleusercontent\.com\/\d+\/type\/([^"]+)"[\s\S]*?)?<div class="flip-entry-title">([\s\S]*?)<\/div>/g;

  const files: DriveFileEntry[] = [];
  const seenIds = new Set<string>();

  for (const match of html.matchAll(entryRegex)) {
    const id = match[1]?.trim();
    const rawUrl = match[2]?.trim();
    const rawMime = match[3]?.trim() || '';
    const rawTitle = match[4]?.trim();

    if (!id || !rawUrl || !rawTitle || seenIds.has(id)) continue;
    if (rawUrl.includes('/drive/folders/') || rawMime.includes('folder')) continue; // never show subfolders
    seenIds.add(id);

    files.push({
      id,
      name: decodeHtmlEntities(rawTitle),
      url: decodeHtmlEntities(rawUrl),
      mimeType: decodeHtmlEntities(rawMime),
    });
  }

  return files;
}

async function fetchDriveFolderFiles(term: DriveTerm): Promise<DriveFileEntry[]> {
  const cached = folderCache.get(term);
  const now = Date.now();
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.files;
  }

  const { id } = FOLDER_CONFIG[term];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${id}`,
      {
        signal: controller.signal,
        headers: {
          'User-Agent': 'LearnNova-Portal/1.0',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Google Drive returned status ${response.status}`);
    }

    const html = await response.text();
    const files = parseEmbeddedDriveHtml(html);

    folderCache.set(term, { files, fetchedAt: now });
    return files;
  } catch (error) {
    if (cached) {
      return cached.files;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/drive-files', async (req, res) => {
    const rawTerm = String(req.query.section || req.query.term || 'handouts').toLowerCase();
    const legacy: Record<string, DriveTerm> = { midterm: 'midterm-preparation', finalterm: 'finalterm-preparation', practicepapers: 'midterm-practice-papers' };
    const term: DriveTerm = (rawTerm in FOLDER_CONFIG ? rawTerm : legacy[rawTerm] || 'handouts') as DriveTerm;
    const { folderUrl } = FOLDER_CONFIG[term];

    try {
      const files = await fetchDriveFolderFiles(term);
      res.json({
        term,
        folderUrl,
        files,
      });
    } catch {
      res.status(502).json({
        term,
        folderUrl,
        files: [],
        error: 'Unable to load files from Google Drive right now.',
      });
    }
  });

  app.get('/api/download', async (req, res) => {
    const id = String(req.query.id || '').trim();
    const rawName = String(req.query.name || 'LearnNova-File.pdf').trim();

    if (!/^[a-zA-Z0-9_-]{10,80}$/.test(id)) {
      res.status(400).json({ error: 'Invalid file ID.' });
      return;
    }

    const safeName =
      rawName.replace(/[\r\n"/\\]/g, '_').slice(0, 180) || 'LearnNova-File.pdf';
    const driveDownloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const upstream = await fetch(driveDownloadUrl, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'LearnNova-Portal/1.0',
        },
      });

      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || contentType.includes('text/html') || !upstream.body) {
        res.redirect(driveDownloadUrl);
        return;
      }

      res.setHeader(
        'Content-Type',
        contentType || 'application/octet-stream'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeName.replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(safeName)}`
      );

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      const { Readable } = await import('node:stream');
      const nodeStream = Readable.fromWeb(
        upstream.body as Parameters<typeof Readable.fromWeb>[0]
      );
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.redirect(driveDownloadUrl);
        } else {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.redirect(driveDownloadUrl);
      }
    } finally {
      clearTimeout(timeout);
    }
  });


  app.get('/api/view', async (req, res) => {
    const id = String(req.query.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{10,80}$/.test(id)) { res.status(400).json({ error: 'Invalid file ID.' }); return; }
    const driveDownloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
    try {
      const upstream = await fetch(driveDownloadUrl, { redirect: 'follow', headers: { 'User-Agent': 'LearnNova-Portal/1.0' } });
      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || !upstream.body) { res.redirect(`https://drive.google.com/file/d/${encodeURIComponent(id)}/view`); return; }
      if (!(contentType.includes('text/html') || contentType.includes('application/octet-stream'))) { res.redirect(`https://drive.google.com/file/d/${encodeURIComponent(id)}/view`); return; }
      const html = await upstream.text();
      if (!/^\s*(<!doctype html|<html)/i.test(html)) { res.redirect(`https://drive.google.com/file/d/${encodeURIComponent(id)}/view`); return; }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-modals');
      res.status(200).send(html);
    } catch { res.redirect(`https://drive.google.com/file/d/${encodeURIComponent(id)}/view`); }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`LearnNova server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
