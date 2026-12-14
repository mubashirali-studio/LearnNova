const FOLDER_CONFIG = {
  midterm: {
    id: '1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g',
    folderUrl:
      'https://drive.google.com/drive/folders/1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g?usp=drive_link',
  },
  finalterm: {
    id: '1acaIQNSjslDv4cksOFo41AtbguyrxfSL',
    folderUrl:
      'https://drive.google.com/drive/folders/1acaIQNSjslDv4cksOFo41AtbguyrxfSL?usp=drive_link',
  },
  practicepapers: {
    id: '1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR',
    folderUrl:
      'https://drive.google.com/drive/folders/1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR?usp=drive_link',
  },
} as const;

type DriveTerm = keyof typeof FOLDER_CONFIG;

export default async function handler(req: any, res: any) {
  const rawTerm = String(req.query?.term || 'midterm').toLowerCase();
  const term: DriveTerm =
    rawTerm === 'finalterm'
      ? 'finalterm'
      : rawTerm === 'practicepapers'
        ? 'practicepapers'
        : 'midterm';
  const { id, folderUrl } = FOLDER_CONFIG[term];

  const apiKey = process.env.GOOGLE_DRIVE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      term,
      folderUrl,
      files: [],
      error: 'Missing GOOGLE_DRIVE_API_KEY in Vercel Environment Variables.',
    });
  }

  try {
    const query = encodeURIComponent(`'${id}' in parents and trashed = false`);
    const host = ['www', 'googleapis', 'com'].join('.');
    const path = ['/drive', 'v3', 'files'].join('/');
    const url = `https://${host}${path}?q=${query}&fields=files(id,name,mimeType,webViewLink)&pageSize=1000&orderBy=name&key=${apiKey}`;

    const response = await fetch(url);
    const text = await response.text();

    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Invalid response from ${host}${path}: ${text.slice(0, 80)}`);
    }

    if (!response.ok) {
      throw new Error(data?.error?.message || `Status ${response.status}`);
    }

    const driveHost = ['drive', 'google', 'com'].join('.');
    const files = (data.files || []).map((f: any) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType || '',
      url: f.webViewLink || `https://${driveHost}/file/d/${f.id}/view`,
    }));

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    return res.status(200).json({ term, folderUrl, files });
  } catch (err: any) {
    return res.status(502).json({
      term,
      folderUrl,
      files: [],
      error: `Google Drive API error: ${err?.message || 'Unknown error'}`,
    });
  }
}
