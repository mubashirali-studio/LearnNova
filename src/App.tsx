import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  MessageSquare,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import {
  BRAND,
  DriveFileItem,
  ExamTerm,
  LINKS,
  QUICK_LINKS,
  TERM_SECTIONS,
  getRequestFileWhatsAppUrl,
  getTermLabel,
} from './data/learnnovaConfig';

interface TermState {
  files: DriveFileItem[];
  loading: boolean;
  error: string | null;
}

const INITIAL_TERM_STATE: TermState = {
  files: [],
  loading: true,
  error: null,
};

const QUICK_LINK_ICONS = {
  'Join WhatsApp Group': Users,
  'Access Drive': FolderOpen,
  Reviews: Star,
  'Preparation Files Guide': FileText,
  'Handwritten Notes Guide': BookOpen,
} as const;

function normalizeForMatch(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

function getDownloadUrl(file: DriveFileItem): string {
  return `/api/download?id=${encodeURIComponent(file.id)}&name=${encodeURIComponent(file.name)}`;
}

function isHtmlFile(file: DriveFileItem): boolean {
  const mime = (file.mimeType || '').toLowerCase();
  const name = file.name.trim().toLowerCase();
  return mime === 'text/html' || name.endsWith('.html') || name.endsWith('.htm');
}

export default function App() {
  const [activeTerm, setActiveTerm] = useState<ExamTerm>('midterm');
  const [searchQuery, setSearchQuery] = useState('');
  const [termData, setTermData] = useState<Record<ExamTerm, TermState>>({
    midterm: INITIAL_TERM_STATE,
    finalterm: INITIAL_TERM_STATE,
    practicepapers: INITIAL_TERM_STATE,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadTerm(term: ExamTerm) {
      try {
        const res = await fetch(`/api/drive-files?term=${term}`);
        const data = (await res.json()) as {
          files?: DriveFileItem[];
          error?: string;
        };

        if (cancelled) return;

        if (!res.ok || data.error) {
          setTermData((prev) => ({
            ...prev,
            [term]: {
              files: [],
              loading: false,
              error: data.error || 'Could not load files from Google Drive.',
            },
          }));
          return;
        }

        setTermData((prev) => ({
          ...prev,
          [term]: {
            files: Array.isArray(data.files) ? data.files : [],
            loading: false,
            error: null,
          },
        }));
      } catch {
        if (cancelled) return;
        setTermData((prev) => ({
          ...prev,
          [term]: {
            files: [],
            loading: false,
            error: 'Could not load files from Google Drive.',
          },
        }));
      }
    }

    void loadTerm('midterm');
    void loadTerm('finalterm');
    void loadTerm('practicepapers');

    return () => {
      cancelled = true;
    };
  }, []);

  const currentTermState = termData[activeTerm];
  const activeSection =
    TERM_SECTIONS.find((section) => section.id === activeTerm) ??
    TERM_SECTIONS[0];
  const fallbackDriveUrl = activeSection.folderUrl;
  const activeTermLabel = getTermLabel(activeTerm);

  const filteredFiles = useMemo(() => {
    const raw = searchQuery.trim().toLowerCase();
    if (!raw) return currentTermState.files;

    const compactQuery = normalizeForMatch(raw);
    return currentTermState.files.filter((file) => {
      const nameLower = file.name.toLowerCase();
      return (
        nameLower.includes(raw) ||
        normalizeForMatch(nameLower).includes(compactQuery)
      );
    });
  }, [currentTermState.files, searchQuery]);

  const showNotFound =
    !currentTermState.loading &&
    !currentTermState.error &&
    filteredFiles.length === 0;

  return (
    <div className="min-h-screen bg-white text-[#11152C]">
      <main className="max-w-3xl mx-auto px-4 pt-4 sm:pt-6 pb-20">
        {/* 1. Compact Professional Hero Header with Larger Logo + Mascot */}
        <header className="animate-hero-enter rounded-2xl border border-[#E4DEF2] bg-gradient-to-br from-[#F7F3FD] via-[#FCFBFE] to-[#F3EEFB] px-5 pt-5 pb-0 sm:px-7 sm:pt-6 sm:pb-0 shadow-xs overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch gap-3 md:gap-4">
            {/* Left / Main Brand + Links */}
            <div className="md:col-span-8 text-center md:text-left pb-2 md:pb-6 flex flex-col justify-center">
              <div className="flex justify-center md:justify-start">
                <img
                  src={BRAND.logoPath}
                  alt="LearnNova"
                  referrerPolicy="no-referrer"
                  className="h-14 sm:h-16 md:h-[74px] w-auto object-contain drop-shadow-[0_2px_8px_rgba(94,58,155,0.14)]"
                />
              </div>

              <p className="mt-3 text-xs sm:text-sm font-semibold tracking-tight text-[#4C2D82]">
                Premium Preparation Files · Midterm, Practice Papers &amp; Final Term
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#474D66]">
                Search your subject, view online, or download directly in one
                click.
              </p>

              {/* 2. Compact Links Row */}
              <nav
                aria-label="Quick links"
                className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-2"
              >
                {QUICK_LINKS.map((link) => {
                  const Icon =
                    QUICK_LINK_ICONS[
                      link.label as keyof typeof QUICK_LINK_ICONS
                    ];
                  const isPrimary = link.label === 'Join WhatsApp Group';
                  return (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B] ${
                        isPrimary
                          ? 'bg-gradient-to-b from-[#6B44B0] to-[#563394] hover:from-[#5E3A9B] hover:to-[#47297B] text-white shadow-xs hover:shadow-sm'
                          : 'border border-[#DDD6EE] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-[#11152C] hover:text-[#5E3A9B] shadow-2xs hover:shadow-xs'
                      }`}
                    >
                      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      <span>{link.label}</span>
                    </a>
                  );
                })}
              </nav>
            </div>

            {/* Right / LearnNova Mascot */}
            <div className="md:col-span-4 flex items-end justify-center md:justify-end">
              <img
                src={BRAND.mascotPath}
                alt="LearnNova Mascot"
                referrerPolicy="no-referrer"
                className="animate-mascot-sway block translate-y-[2px] h-44 sm:h-48 md:h-full md:max-h-[235px] w-auto object-contain object-bottom drop-shadow-sm select-none"
              />
            </div>
          </div>
        </header>

        {/* 3. Main Content: Tabs, Search Bar, Compact File List */}
        <section aria-label="Preparation files" className="mt-5">
          {/* Midterm / Final Term Tabs + Direct Drive Fallback */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Exam section"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2EFF9] border border-[#E2DCEE]"
            >
              {TERM_SECTIONS.map((section) => {
                const isActive = activeTerm === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTerm(section.id)}
                    className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B] ${
                      isActive
                        ? 'bg-gradient-to-b from-[#6B44B0] to-[#563394] text-white shadow-xs'
                        : 'text-[#3D425C] hover:text-[#11152C] hover:bg-white/60'
                    }`}
                  >
                    {section.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#5E6480]">
              {!currentTermState.loading && !currentTermState.error && (
                <span className="tabular-nums font-medium">
                  {filteredFiles.length}{' '}
                  {filteredFiles.length === 1 ? 'file' : 'files'}
                </span>
              )}
              <a
                href={fallbackDriveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#5E3A9B] hover:text-[#47297B] hover:underline underline-offset-2 whitespace-nowrap transition-colors"
              >
                <span>Open Drive Folder</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Compact Search Bar */}
          <div className="relative mt-2.5">
            <label htmlFor="file-search" className="sr-only">
              Search subject name or course code
            </label>
            <Search
              className="w-4 h-4 text-[#5E3A9B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="file-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject name or code (e.g. CS101, MGT101, ENG101)..."
              autoComplete="off"
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-[#DCD6EA] bg-white text-sm text-[#11152C] placeholder:text-[#787E99] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#5E3A9B] focus:border-[#5E3A9B] transition-shadow duration-150"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-[#5E6480] hover:text-[#11152C] hover:bg-[#F3F1F8] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Compact File List / Loading / Error / Not Found */}
          <div className="mt-2.5">
            {currentTermState.loading ? (
              <div className="rounded-xl border border-[#E4E0EE] px-4 py-6 text-center text-sm text-[#5E6480]">
                Loading {activeTermLabel} files from Google Drive...
              </div>
            ) : currentTermState.error ? (
              <div className="rounded-xl border border-[#E4E0EE] px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="text-[#474D66]">{currentTermState.error}</span>
                <a
                  href={fallbackDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-b from-[#6B44B0] to-[#563394] hover:from-[#5E3A9B] hover:to-[#47297B] text-white text-xs font-semibold shadow-xs transition-all duration-150 active:scale-[0.97] whitespace-nowrap"
                >
                  Open Drive Folder
                </a>
              </div>
            ) : showNotFound ? (
              <div
                role="status"
                aria-live="polite"
                className="animate-hero-enter rounded-xl border border-[#E4E0EE] bg-[#FAF8FE] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm"
              >
                <div className="text-[#11152C]">
                  <span>File not found? Contact us on WhatsApp.</span>{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#5E3A9B]">
                    {LINKS.whatsappNumber}
                  </span>
                </div>
                <a
                  href={getRequestFileWhatsAppUrl(searchQuery, activeTerm)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-b from-[#138D53] to-[#0D6B3E] hover:from-[#0F7A47] hover:to-[#0A5732] text-white text-xs font-semibold shadow-xs hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-150 whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Request File</span>
                </a>
              </div>
            ) : (
              <ul className="rounded-xl border border-[#E4E0EE] bg-white divide-y divide-[#EFEBF7] overflow-hidden shadow-2xs">
                {filteredFiles.map((file) => (
                  <li
                    key={file.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8F5FD] transition-colors duration-100"
                  >
                    <span className="text-xs sm:text-sm font-medium text-[#11152C] leading-snug break-words min-w-0">
                      {file.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isHtmlFile(file) && (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCD6EA] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-[#11152C] hover:text-[#5E3A9B] text-xs font-semibold shadow-2xs hover:-translate-y-[1px] active:scale-[0.97] whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B]"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>View</span>
                        </a>
                      )}
                      <a
                        href={getDownloadUrl(file)}
                        download={file.name}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-b from-[#6B44B0] to-[#563394] hover:from-[#5E3A9B] hover:to-[#47297B] text-white text-xs font-semibold shadow-xs hover:shadow-sm hover:-translate-y-[1px] active:scale-[0.97] whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B]"
                      >
                        <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Download</span>
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      <FloatingWhatsAppButton />
    </div>
  );
}
