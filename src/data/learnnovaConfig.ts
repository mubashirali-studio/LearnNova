export type ExamTerm = 'midterm' | 'finalterm';

export interface DriveFileItem {
  id: string;
  name: string;
  url: string;
}

export const BRAND = {
  name: 'LearnNova',
  logoPath: '/assets/aistudio/LearnNova_a6d81ad7.png',
  mascotPath: '/assets/aistudio/LearnNova_Mascot_e55df28b.png',
} as const;

export const LINKS = {
  whatsappGroup: 'https://chat.whatsapp.com/DZ71dIorKkS0DoYBBSKldi',
  allStudyFilesDrive:
    'https://drive.google.com/drive/folders/1M2ouAAEHqNeIdCtxsTnzzoU4AOP3NP2D?usp=drive_link',
  reviewsDrive:
    'https://drive.google.com/drive/folders/1zktiAVKQhv1vgl_acoLJuhktKpfTX4kU?usp=drive_link',
  prepFilesGuide:
    'https://drive.google.com/file/d/1FjZ9g2YoBpIoVhdtEw6ThYVI9o-HqKFb/view?usp=drive_web',
  handwrittenNotesGuide:
    'https://drive.google.com/file/d/1F4m8jS-8JXwnzvsfF4euT04Fn3XudD1U/view?usp=drive_web',
  midtermDrive:
    'https://drive.google.com/drive/folders/1RUQJKc1QZOOHD-W-Ku9y6WE0OqmpUd0g?usp=drive_link',
  finalTermDrive:
    'https://drive.google.com/drive/folders/1acaIQNSjslDv4cksOFo41AtbguyrxfSL?usp=drive_link',
  whatsappNumber: '03152135111',
  whatsappBase: 'https://wa.me/923152135111',
} as const;

export const QUICK_LINKS = [
  { label: 'Join WhatsApp Group', href: LINKS.whatsappGroup },
  { label: 'Access Drive', href: LINKS.allStudyFilesDrive },
  { label: 'Reviews', href: LINKS.reviewsDrive },
  { label: 'Preparation Files Guide', href: LINKS.prepFilesGuide },
  { label: 'Handwritten Notes Guide', href: LINKS.handwrittenNotesGuide },
] as const;

export function getWhatsAppContactUrl(): string {
  const msg =
    'Assalamualaikum LearnNova! I need help finding my preparation file.';
  return `${LINKS.whatsappBase}?text=${encodeURIComponent(msg)}`;
}

export function getRequestFileWhatsAppUrl(
  query: string,
  term: ExamTerm
): string {
  const trimmed = query.trim();
  const termLabel = term === 'midterm' ? 'Midterm' : 'Final Term';
  const msg = trimmed
    ? `Assalamualaikum LearnNova! I searched for "${trimmed}" (${termLabel}) but couldn't find the file. Please help me.`
    : `Assalamualaikum LearnNova! I couldn't find my ${termLabel} preparation file. Please help me.`;
  return `${LINKS.whatsappBase}?text=${encodeURIComponent(msg)}`;
}
