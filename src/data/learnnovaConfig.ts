export type MainGroup = 'handouts' | 'assignments' | 'midterm' | 'finalterm';
export type SectionId = 'handouts' | 'midterm-preparation' | 'midterm-objective-subjective' | 'midterm-practice-papers' | 'midterm-overviews' | 'midterm-helping-material' | 'finalterm-preparation' | 'finalterm-objective-subjective' | 'finalterm-practice-papers' | 'finalterm-overviews' | 'finalterm-helping-material' | 'assignments';
export interface DriveFileItem { id: string; name: string; url: string; mimeType?: string; }
export const BRAND = { name: 'LearnNova', logoPath: '/assets/aistudio/LearnNova_Logo.svg', mascotPath: '/assets/aistudio/LearnNova_Mascot.svg' } as const;
export const LINKS = {
  whatsappChannel: 'https://whatsapp.com/channel/0029VbE1Vg9JuyA6bLZkCh1u',
  allStudyFilesDrive: 'https://drive.google.com/drive/folders/1M2ouAAEHqNeIdCtxsTnzzoU4AOP3NP2D?usp=drive_link',
  reviewsDrive: 'https://drive.google.com/drive/folders/1zktiAVKQhv1vgl_acoLJuhktKpfTX4kU?usp=drive_link',
  prepFilesGuide: 'https://drive.google.com/file/d/1FjZ9g2YoBpIoVhdtEw6ThYVI9o-HqKFb/view?usp=drive_web',
  handwrittenNotesGuide: 'https://drive.google.com/file/d/1F4m8jS-8JXwnzvsfF4euT04Fn3XudD1U/view?usp=drive_web',
  whatsappNumber: '03152135111', whatsappBase: 'https://wa.me/923152135111',
  website: 'https://learnnova-vu.vercel.app',
} as const;
export interface Section { id: SectionId; label: string; group: 'main'|'assignments'|'midterm'|'finalterm'; folderId: string; folderUrl: string; comingSoon: boolean; }
export const SECTIONS: Section[] = [
  { id: 'handouts', label: 'Highlighted Handouts', group: 'main', folderId: '1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX', folderUrl: 'https://drive.google.com/drive/folders/1r-CtIy-4BJu_h2tK-tlrn3EubyX_hXlX?usp=drive_link', comingSoon: false },
  { id: 'assignments', label: 'Latest Assignment Solutions', group: 'assignments', folderId: '17K5i6s6_zmKHGtR3ghaB50iI-NIYWUL8', folderUrl: 'https://drive.google.com/drive/folders/17K5i6s6_zmKHGtR3ghaB50iI-NIYWUL8?usp=drive_link', comingSoon: false },
  { id: 'midterm-preparation', label: 'Premium Preparation Files', group: 'midterm', folderId: '1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g', folderUrl: 'https://drive.google.com/drive/folders/1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g?usp=drive_link', comingSoon: false },
  { id: 'midterm-objective-subjective', label: 'Premium Objective and Subjective Files', group: 'midterm', folderId: '1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb', folderUrl: 'https://drive.google.com/drive/folders/1Ri_ACb6AgtyncBvFeCv8JHXHte88gvAb?usp=drive_link', comingSoon: false },
  { id: 'midterm-practice-papers', label: 'Premium Practice Papers', group: 'midterm', folderId: '1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR', folderUrl: 'https://drive.google.com/drive/folders/1Wjk7lc8x1Z9iJen2wqvhNZs66vuuPTVR?usp=drive_link', comingSoon: false },
  { id: 'midterm-overviews', label: 'Premium Overviews', group: 'midterm', folderId: '1yMr4u2tjBbd46m0I-4a3vGWQNag0DEG3', folderUrl: 'https://drive.google.com/drive/folders/1yMr4u2tjBbd46m0I-4a3vGWQNag0DEG3?usp=drive_link', comingSoon: true },
  { id: 'midterm-helping-material', label: 'Helping Material', group: 'midterm', folderId: '1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK', folderUrl: 'https://drive.google.com/drive/folders/1IAJVm7-9OLXGe9b5XyY66yquiM4iqjbK?usp=drive_link', comingSoon: false },
  { id: 'finalterm-preparation', label: 'Premium Preparation Files', group: 'finalterm', folderId: '1acaIQNSjslDv4cksOFo41AtbguyrxfSL', folderUrl: 'https://drive.google.com/drive/folders/1acaIQNSjslDv4cksOFo41AtbguyrxfSL?usp=drive_link', comingSoon: false },
  { id: 'finalterm-objective-subjective', label: 'Premium Objective and Subjective Files', group: 'finalterm', folderId: '1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI', folderUrl: 'https://drive.google.com/drive/folders/1JGppneCoV0YWXMeraIAFZ5OIUr3IZ8PI?usp=drive_link', comingSoon: false },
  { id: 'finalterm-practice-papers', label: 'Premium Practice Papers', group: 'finalterm', folderId: '1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI', folderUrl: 'https://drive.google.com/drive/folders/1gJmmIeQBb1zGg9e40VHK7YWxLcdyUIsI?usp=drive_link', comingSoon: false },
  { id: 'finalterm-overviews', label: 'Premium Overviews', group: 'finalterm', folderId: '1HGUu7DI-YNOUWHT-HW8yXEGnob3L9eOv', folderUrl: 'https://drive.google.com/drive/folders/1HGUu7DI-YNOUWHT-HW8yXEGnob3L9eOv?usp=drive_link', comingSoon: true },
  { id: 'finalterm-helping-material', label: 'Helping Material', group: 'finalterm', folderId: '1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq', folderUrl: 'https://drive.google.com/drive/folders/1nA6Qocb1F_3lbkmBEi8Yba03KWJRIkUq?usp=drive_link', comingSoon: false }
];
export const MAIN_TABS: Array<{id: MainGroup; label: string}> = [
  { id: 'handouts', label: 'Highlighted Handouts' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'midterm', label: 'Mid Term' },
  { id: 'finalterm', label: 'Final Term' },
];
export const QUICK_LINKS = [
  { label: 'Join WhatsApp Channel', href: LINKS.whatsappChannel },
  { label: 'Access Drive', href: LINKS.allStudyFilesDrive },
  { label: 'Reviews', href: LINKS.reviewsDrive },
  { label: 'Preparation Files Guide', href: LINKS.prepFilesGuide },
  { label: 'Handwritten Notes Guide', href: LINKS.handwrittenNotesGuide },
] as const;
// Meet the Team (user-approved 2026-12-21): file makers with 3+ credited
// files on the website, counted from live filename credits. Hamzii includes
// Hmzii/Hmziii credits (one person, user confirmed). Founder always first.
export const FOUNDER = { name: 'M. Mubashir Ali', role: 'Visionary', files: 958, avatar: '/assets/team/mubashir.svg' } as const;
export const TEAM_MEMBERS: Array<{ name: string; files: number; avatar: string }> = [
  { name: 'Maira', files: 31, avatar: '/assets/team/maira.svg' },
  { name: 'Self Sufficient', files: 29, avatar: '/assets/team/self-sufficient.svg' },
  { name: 'Hamzii', files: 27, avatar: '/assets/team/hamzii.svg' },
  { name: 'Dua', files: 24, avatar: '/assets/team/dua.svg' },
  { name: 'Abdulrehman', files: 11, avatar: '/assets/team/abdulrehman.svg' },
  { name: 'Ashii', files: 10, avatar: '/assets/team/ashii.svg' },
  { name: 'Faakhir Ali', files: 10, avatar: '/assets/team/faakhir.svg' },
  { name: 'Fi@', files: 8, avatar: '/assets/team/fia.svg' },
  { name: '$ilent $park', files: 7, avatar: '/assets/team/silent-spark.svg' },
  { name: 'Azazel', files: 7, avatar: '/assets/team/azazel.svg' },
  { name: 'Dream Catcher', files: 7, avatar: '/assets/team/dream-catcher.svg' },
  { name: 'Tazii', files: 6, avatar: '/assets/team/tazii.svg' },
  { name: 'Mirhaal Khan', files: 5, avatar: '/assets/team/mirhaal.svg' },
  { name: 'Mam Sawera', files: 4, avatar: '/assets/team/sawera.svg' },
  { name: 'Menahil', files: 4, avatar: '/assets/team/menahil.svg' },
  { name: 'Iqra Shareef', files: 3, avatar: '/assets/team/iqra.svg' },
  { name: 'Nimra', files: 3, avatar: '/assets/team/nimra.svg' },
];
export function sectionFullLabel(s: Section): string {
  if (s.group==='main' || s.group==='assignments') return s.label;
  return `${s.group==='midterm'?'Mid Term':'Final Term'} · ${s.label}`;
}
export function getRequestFileWhatsAppUrl(query: string, sectionLabel: string): string {
  const t=query.trim();
  const msg=t?`Hello LearnNova! I searched for "${t}" (${sectionLabel}) but couldn't find the file. Please help me.`:`Hello LearnNova! I couldn't find my ${sectionLabel} file. Please help me.`;
  return `${LINKS.whatsappBase}?text=${encodeURIComponent(msg)}`;
}
export function getWhatsAppContactUrl(): string {
  const msg = 'Hello LearnNova! I need help finding my preparation file.';
  return `${LINKS.whatsappBase}?text=${encodeURIComponent(msg)}`;
}

export function getShareWhatsAppUrl(fileName: string, sectionLabel: string): string {
  const msg = `${fileName} (${sectionLabel}) — Download it free from LearnNova: ${LINKS.website}\nJoin LearnNova WhatsApp Channel: ${LINKS.whatsappChannel}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}
