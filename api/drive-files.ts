const FOLDER_CONFIG = {
  'handouts': { id: '1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX', folderUrl: 'https://drive.google.com/drive/folders/1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX?usp=drive_link' },
  'assignments': { id: '17K5i6s6_zmKHGtR3ghaB50iI-NIYWUL8', folderUrl: 'https://drive.google.com/drive/folders/17K5i6s6_zmKHGtR3ghaB50iI-NIYWUL8?usp=drive_link' },
  'midterm-preparation': { id: '1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g', folderUrl: 'https://drive.google.com/drive/folders/1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g?usp=drive_link' },
  'midterm-objective-subjective': { id: '1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb', folderUrl: 'https://drive.google.com/drive/folders/1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb?usp=drive_link' },
  'midterm-practice-papers': { id: '1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR', folderUrl: 'https://drive.google.com/drive/folders/1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR?usp=drive_link' },
  'midterm-helping-material': { id: '1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK', folderUrl: 'https://drive.google.com/drive/folders/1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK?usp=drive_link' },
  'finalterm-preparation': { id: '1acaIQNSjslDv4cksOFo41AtbguyrxfSL', folderUrl: 'https://drive.google.com/drive/folders/1acaIQNSjslDv4cksOFo41AtbguyrxfSL?usp=drive_link' },
  'finalterm-objective-subjective': { id: '1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI', folderUrl: 'https://drive.google.com/drive/folders/1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI?usp=drive_link' },
  'finalterm-practice-papers': { id: '1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI', folderUrl: 'https://drive.google.com/drive/folders/1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI?usp=drive_link' },
  'finalterm-helping-material': { id: '1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq', folderUrl: 'https://drive.google.com/drive/folders/1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq?usp=drive_link' }
} as const;
type SectionKey = keyof typeof FOLDER_CONFIG;
const LEGACY: Record<string, SectionKey> = { midterm: 'midterm-preparation', finalterm: 'finalterm-preparation', practicepapers: 'midterm-practice-papers' };

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

// Same listing route as the local server: public embedded folder view.
// Guard: never return folders/subfolders — files only, so held/unofficial
// subfolders can never appear to students.
function parseEmbeddedDriveHtml(html: string) {
  const entryRegex = /<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?(?:drive-thirdparty\.googleusercontent\.com\/\d+\/type\/([^"]+)"[\s\S]*?)?<div class="flip-entry-title">([\s\S]*?)<\/div>/g;
  const files: Array<{ id: string; name: string; url: string; mimeType: string }> = [];
  const seen = new Set<string>();
  for (const match of html.matchAll(entryRegex)) {
    const id = match[1]?.trim();
    const rawUrl = match[2]?.trim();
    const rawMime = match[3]?.trim() || '';
    const rawTitle = match[4]?.trim();
    if (!id || !rawUrl || !rawTitle || seen.has(id)) continue;
    if (rawUrl.includes('/drive/folders/') || rawMime.includes('folder')) continue;
    seen.add(id);
    files.push({ id, name: decodeHtmlEntities(rawTitle), url: decodeHtmlEntities(rawUrl), mimeType: decodeHtmlEntities(rawMime) });
  }
  return files.sort((a, b) => a.name.localeCompare(b.name));
}

export default async function handler(req: any, res: any) {
  const raw = String(req.query?.section || req.query?.term || 'handouts').toLowerCase();
  const section: SectionKey = (raw in FOLDER_CONFIG ? raw : LEGACY[raw] || 'handouts') as SectionKey;
  const { id, folderUrl } = FOLDER_CONFIG[section];
  try {
    const response = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, {
      headers: { 'User-Agent': 'LearnNova-Portal/1.0' },
    });
    if (!response.ok) throw new Error(`Google Drive returned status ${response.status}`);
    const files = parseEmbeddedDriveHtml(await response.text());
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    return res.status(200).json({ section, folderUrl, files });
  } catch (err: any) {
    return res.status(502).json({ section, folderUrl, files: [], error: `Google Drive error: ${err?.message || 'Unknown error'}` });
  }
}
