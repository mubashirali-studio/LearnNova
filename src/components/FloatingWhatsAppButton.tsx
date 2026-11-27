import { MessageCircle } from 'lucide-react';
import { getWhatsAppContactUrl } from '../data/learnnovaConfig';

export function FloatingWhatsAppButton() {
  return (
    <a
      href={getWhatsAppContactUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact LearnNova on WhatsApp"
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-gradient-to-b from-[#138D53] to-[#0D6B3E] hover:from-[#0F7A47] hover:to-[#0A5732] text-white text-xs font-semibold shadow-lg shadow-[#0D6B3E]/25 hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7A47] focus-visible:ring-offset-2"
    >
      <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Request File</span>
    </a>
  );
}
