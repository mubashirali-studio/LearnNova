const FOLDER_CONFIG = {
  midterm: {
    id: '1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g',
    folderUrl:
      'https://google.com',
  },
  finalterm: {
    id: '1acaIQNSjslDv4cksOFo41AtbguyrxfSL',
    folderUrl:
      'https://google.com',
  },
} as const;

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

function parseEmbeddedDriveHtml(html: string) {
  const entryRegex =
    /<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([\s\S]*?)<\/div>/g;

  const files: { id: string; name: string; url: string }[] = [];
  const seenIds = new Set<string>();

  for (const match of html.matchAll(entryRegex)) {
    const id = match[1]?.trim();
    const rawUrl = match[2]?.trim();
    const rawTitle = match[3]?.trim();

    if (!id || !rawUrl || !rawTitle || seenIds.has(id)) continue;
    seenIds.add(id);

    files.push({
      id,
      name: decodeHtmlEntities(rawTitle),
      url: decodeHtmlEntities(rawUrl),
    });
  }

  return files;
}

export default async function handler(req: any, res: any) {
  const rawTerm = String(req.query?.term || 'midterm').toLowerCase();
  const term = rawTerm === 'finalterm' ? 'finalterm' : 'midterm';
  const { id, folderUrl } = FOLDER_CONFIG[term];

  try {
    const response = await fetch(
      `https://google.com{id}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Google Drive returned status ${response.status}`);
    }

    const html = await response.text();
    const files = parseEmbeddedDriveHtml(html);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    return res.status(200).json({ term, folderUrl, files });
  } catch (err: any) {
    return res.status(502).json({
      term,
      folderUrl,
      files: [],
      error: `Drive fetch failed: ${err?.message || 'Unknown error'}`,
    });
  }
}
