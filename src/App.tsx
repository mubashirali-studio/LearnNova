import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Award, BookOpen, Check, ChevronDown, ClipboardList, Crown, Download, ExternalLink, FileText, FolderOpen, HeartHandshake, Loader2, PenLine, MessageSquare, Scale, Search, Share2, Star, Users, X } from 'lucide-react';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { BRAND, DriveFileItem, FOUNDER, LINKS, MAIN_TABS, MainGroup, QUICK_LINKS, SECTIONS, SectionId, TEAM_MEMBERS, getRequestFileWhatsAppUrl, getShareWhatsAppUrl, getWhatsAppContactUrl, sectionFullLabel } from './data/learnnovaConfig';

interface SectionState { files: DriveFileItem[]; loading: boolean; error: string | null; }
const INIT: SectionState = { files: [], loading: false, error: null };
const QUICK_LINK_ICONS = { 'Join WhatsApp Channel': Users, 'Access Drive': FolderOpen, Reviews: Star, 'Preparation Files Guide': FileText, 'Handwritten Notes Guide': BookOpen } as const;
const norm = (v: string) => v.toLowerCase().replace(/[\s\-_]+/g, '');
const downloadUrl = (f: DriveFileItem) => `/api/download?id=${encodeURIComponent(f.id)}&name=${encodeURIComponent(f.name)}`;
const viewUrl = (f: DriveFileItem) => isHtml(f) ? `/api/view?id=${encodeURIComponent(f.id)}&name=${encodeURIComponent(f.name)}` : f.url;
const splitCode = (name: string) => { const m = name.match(/^([A-Za-z]{2,4}\d{3,4}[A-Za-z]?)\b\s*(.*)$/); return m ? { code: m[1].toUpperCase(), rest: m[2] } : { code: '', rest: name }; };
const isHtml = (f: DriveFileItem) => (f.mimeType||'').toLowerCase()==='text/html' || /\.html?$/.test(f.name.trim().toLowerCase());
const matches = (name: string, q: string) => name.toLowerCase().includes(q) || norm(name).includes(norm(q));
const shortLabel = (label: string) => label.replace('Premium ', '').replace(' and ', ' & ');
type View = 'files' | 'team' | 'terms';
const viewFromHash = (): View => {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/team' || window.location.hash === '#team') return 'team';
  if (path === '/terms-conditions' || window.location.hash === '#terms') return 'terms';
  return 'files';
};
// Direct section links students can be sent straight to.
const GROUP_PATHS: Record<MainGroup, string> = { handouts: '/highlighted-handouts', assignments: '/assignment-solutions', midterm: '/midterm-files', finalterm: '/finalterm-files' };
const groupFromPath = (): MainGroup => {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return (Object.entries(GROUP_PATHS).find(([, v]) => v === path)?.[0] as MainGroup) || 'handouts';
};
const initials = (name: string) => {
  const words = name.replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
};
// Live team counts: author is parsed from each file's "By <name>" credit.
const AUTHOR_ALIASES: Record<string, string> = {
  hmzii: 'Hamzii', hmziii: 'Hamzii', hamzii: 'Hamzii',
  'self sufficient': 'Self Sufficient', 'dream catcher': 'Dream Catcher',
  '$ilent $park': '$ilent $park', '$ilent$park': '$ilent $park',
  'm. mubashir ali': 'M. Mubashir Ali', 'mubashir ali': 'M. Mubashir Ali',
};
const cleanAuthor = (raw: string): string => {
  const a = raw.replace(/\.(pdf|html?|docx?)$/i, '').replace(/\s*-\s*LearnNova$/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+\d+-\d+\s*$/, '').trim().replace(/^[ ,]+|[ ,]+$/g, '');
  return AUTHOR_ALIASES[a.toLowerCase()] || a;
};
const countAuthors = (files: DriveFileItem[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  files.forEach(f => {
    const m = f.name.match(/\bBy\s+(.+)$/i);
    if (!m) return;
    m[1].split(/\s+x\s+/).forEach(a => { const name = cleanAuthor(a); if (name) counts[name] = (counts[name] || 0) + 1; });
  });
  return counts;
};

export default function App() {
  // Simple: 3 big buttons only. Search/browse is limited to the selected
  // group — Handouts = highlighted only, Midterm = all midterm sections
  // combined, Final Term = all final sections combined. No mixing of terms,
  // so a student never downloads the wrong term's file.
  const [view, setView] = useState<View>(() => viewFromHash());
  const [group, setGroup] = useState<MainGroup>(() => groupFromPath());
  const [sectionFilter, setSectionFilter] = useState<'all'|SectionId>('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<Record<string, SectionState>>(() => Object.fromEntries(SECTIONS.map(s=>[s.id, s.comingSoon?{files:[],loading:false,error:null}:INIT])));

  useEffect(() => {
    const onHash = () => { setView(viewFromHash()); window.scrollTo({ top: 0 }); };
    const onPop = () => { setView(viewFromHash()); setGroup(groupFromPath()); setSectionFilter('all'); };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('popstate', onPop); };
  }, []);
  useEffect(() => {
    document.title = view === 'team' ? 'Meet the Team — LearnNova' : view === 'terms' ? 'Terms & Conditions · Disclaimer — LearnNova' : group === 'assignments' ? 'Assignment Solutions — LearnNova' : group === 'midterm' ? 'Mid Term Files — LearnNova' : group === 'finalterm' ? 'Final Term Files — LearnNova' : 'Highlighted Handouts — LearnNova';
  }, [view, group]);

  const [liveCounts, setLiveCounts] = useState<Record<string, number> | null>(null);
  // Team page: count every member's files live from Drive (all sections).
  useEffect(() => {
    if (view !== 'team' || liveCounts) return;
    let cancelled = false;
    (async () => {
      try {
        const lists = await Promise.all(SECTIONS.filter(sec => !sec.comingSoon).map(async sec => {
          const res = await fetch(`/api/drive-files?section=${sec.id}`);
          const json = await res.json() as { files?: DriveFileItem[] };
          return Array.isArray(json.files) ? json.files : [];
        }));
        if (!cancelled) setLiveCounts(countAuthors(lists.flat()));
      } catch { /* keep static counts as fallback */ }
    })();
    return () => { cancelled = true; };
  }, [view, liveCounts]);

  const requestedRef = useRef<Set<string>>(new Set());
  const studyRef = useRef<HTMLElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const [searchBelow, setSearchBelow] = useState(true);
  const [busyFiles, setBusyFiles] = useState<Record<string, 'download' | 'view'>>({});
  const [toast, setToast] = useState<string | null>(null);
  const markBusy = (id: string, kind: 'download' | 'view') => {
    setBusyFiles(prev => ({ ...prev, [id]: kind }));
    window.setTimeout(() => setBusyFiles(prev => { const next = { ...prev }; delete next[id]; return next; }), kind === 'download' ? 2500 : 2000);
    if (kind === 'download') { setToast('Download started — check your downloads'); window.setTimeout(() => setToast(null), 4000); }
  };

  // Speed: load only the selected group's sections, cache on revisit.
  useEffect(() => {
    if (view !== 'files') return;
    let cancelled = false;
    const wanted = SECTIONS.filter(sec => !sec.comingSoon && sec.group===group || (group==='handouts' && sec.group==='main') && !requestedRef.current.has(sec.id));
    wanted.forEach(sec => requestedRef.current.add(sec.id));
    if (wanted.length) setData(prev => { const next = { ...prev }; wanted.forEach(sec => { next[sec.id] = { ...next[sec.id], loading: true, error: null }; }); return next; });
    wanted.forEach(async (sec) => {
      try {
        const res = await fetch(`/api/drive-files?section=${sec.id}`);
        const json = await res.json() as { files?: DriveFileItem[]; error?: string };
        if (cancelled) return;
        if (res.ok && !json.error) {
          setData(prev => ({ ...prev, [sec.id]: { files: Array.isArray(json.files) ? json.files : [], loading: false, error: null } }));
        } else {
          requestedRef.current.delete(sec.id);
          setData(prev => ({ ...prev, [sec.id]: { files: [], loading: false, error: 'Files could not be loaded right now. Please try again in a moment, or open the Drive folder instead.' } }));
        }
      } catch {
        if (cancelled) return;
        requestedRef.current.delete(sec.id);
        setData(prev => ({ ...prev, [sec.id]: { files: [], loading: false, error: 'Files could not be loaded right now. Please try again in a moment, or open the Drive folder instead.' } }));
      }
    });
    return () => { cancelled = true; };
  }, [group, view]);

  // Floating mobile search pill: visible only while search bar is below screen.
  useEffect(() => {
    const check = () => {
      const el = searchRef.current;
      if (!el) return;
      setSearchBelow(el.getBoundingClientRect().top > window.innerHeight - 80);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [group, view]);

  const groupLabel = MAIN_TABS.find(t=>t.id===group)!.label;
  const allGroupSections = useMemo(() => SECTIONS.filter(s => s.group===group || (group==='handouts' && s.group==='main')), [group]);
  const groupSections = useMemo(() => sectionFilter==='all' ? allGroupSections : allGroupSections.filter(s=>s.id===sectionFilter), [allGroupSections, sectionFilter]);
  const selectedSection = sectionFilter==='all' ? null : allGroupSections.find(s=>s.id===sectionFilter);
  const scopeLabel = selectedSection ? `${groupLabel} · ${shortLabel(selectedSection.label)}` : groupLabel;
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const anyLoading = groupSections.some(s=>data[s.id]?.loading);
  const totalFiles = groupSections.reduce((n,s)=>n+(data[s.id]?.files.length||0),0);

  // Results grouped by section, each row labelled with its section type.
  const groups = useMemo(() => groupSections.map(s => ({
    section: s,
    files: (data[s.id]?.files||[]).filter(f=>!searching || matches(f.name,q)),
    error: data[s.id]?.error || null,
  })).filter(g => searching ? g.files.length>0 : true), [groupSections, data, q, searching]);
  const resultCount = groups.reduce((n,g)=>n+g.files.length,0);

  const fileRow = (file: DriveFileItem, label: string) => {
    const { code, rest } = splitCode(file.name);
    return (
    <li key={label+file.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 sm:gap-3 hover:bg-[#F8F5FD] transition-colors">
      <span className="min-w-0 flex-1">
        <span className="block text-xs sm:text-sm text-[#11152C] leading-snug break-words">{code && <strong className="font-extrabold text-[#4C2D82]">{code} </strong>}<span className="font-medium">{rest}</span></span>
        <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-[#F2EFF9] border border-[#E2DCEE] text-[10px] font-semibold text-[#5E3A9B]">{label}</span>
      </span>
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 shrink-0 w-[104px] sm:w-auto">
        <a href={downloadUrl(file)} download={file.name} aria-disabled={busyFiles[file.id] === 'download'} onClick={(e) => { if (busyFiles[file.id] === 'download') { e.preventDefault(); return; } markBusy(file.id, 'download'); }} className={`order-1 sm:order-3 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-gradient-to-b from-[#6B44B0] to-[#563394] hover:from-[#5E3A9B] hover:to-[#47297B] text-white text-xs font-semibold whitespace-nowrap shadow-[0_4px_12px_-4px_rgba(76,45,130,0.5)] transition-all active:scale-[0.97] ${busyFiles[file.id] === 'download' ? 'opacity-80 pointer-events-none' : ''}`}>{busyFiles[file.id] === 'download' ? <><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true"/><span>Downloading…</span></> : <><Download className="w-3 h-3" aria-hidden="true"/><span>Download</span></>}</a>
        <div className="order-2 flex gap-1.5 sm:contents">
          <a href={getShareWhatsAppUrl(file.name, label)} target="_blank" rel="noopener noreferrer" aria-label={`Share ${file.name} on WhatsApp`} title="Share on WhatsApp" className="sm:order-1 inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-lg border border-[#DCD6EA] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-[#5E3A9B] transition-all active:scale-[0.95]"><Share2 className="w-3.5 h-3.5" aria-hidden="true"/></a>
          <a href={viewUrl(file)} target="_blank" rel="noopener noreferrer" onClick={() => markBusy(file.id, 'view')} className="sm:order-2 flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-[#DCD6EA] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-xs font-semibold whitespace-nowrap transition-all active:scale-[0.97]">{busyFiles[file.id] === 'view' ? <><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true"/><span>Opening…</span></> : <><ExternalLink className="w-3 h-3" aria-hidden="true"/><span>View</span></>}</a>
        </div>
      </div>
    </li>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FBF9FE] via-white to-[#F7F3FD] text-[#11152C]">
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
                Premium Study Material for VU Students
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#474D66]">
                Highlighted handouts, preparation files, MCQs, practice
                papers, overviews and study notes — free, in one place.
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
                  const isPrimary = link.label === 'Join WhatsApp Channel';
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
                <a href="/team" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B] border border-[#DDD6EE] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-[#11152C] hover:text-[#5E3A9B] shadow-2xs hover:shadow-xs">
                  <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Meet the Team</span>
                </a>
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

        

        {view === 'team' && (
          <section aria-label="Meet the Team" className="animate-section-enter mt-5">
            <a href="/" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD6EE] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-xs font-bold text-[#4C2D82] transition-all active:scale-[0.97]"><ArrowLeft className="w-3.5 h-3.5" aria-hidden="true"/><span>Back to Files</span></a>
            <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#32145F]">Meet the Team</h2>
            <p className="mt-1 text-sm text-[#474D66]">The people whose files help thousands of VU students prepare. Learn Smart. Learn Together.</p>
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
              {(() => {
                const known = [FOUNDER, ...TEAM_MEMBERS.map(m => ({ ...m, role: 'Team Member' }))];
                const roster = known.map(m => ({ ...m, files: liveCounts?.[m.name] ?? m.files }));
                if (liveCounts) {
                  Object.entries(liveCounts)
                    .filter(([name, n]) => n >= 3 && !known.some(m => m.name === name))
                    .forEach(([name, n]) => roster.push({ name, role: 'Team Member', files: n, avatar: '' }));
                }
                const [first, ...rest] = roster;
                return [first, ...rest.sort((a, b) => b.files - a.files)];
              })().map((m, i) => (
                <div key={m.name} style={{ animationDelay: `${i * 35}ms` }} className="animate-pill-enter overflow-hidden rounded-2xl border border-[#E4DEF2] bg-white text-center shadow-2xs hover:border-[#B79FE0] hover:shadow-sm hover:-translate-y-0.5 transition-all">
                  {m.avatar
                    ? <img src={m.avatar} alt={`${m.name} mascot avatar`} loading="lazy" className="h-32 sm:h-36 w-full object-cover object-top bg-[#F7F3FD]"/>
                    : <div aria-hidden="true" className="h-32 sm:h-36 w-full bg-gradient-to-br from-[#EFE8FA] to-[#DDD2F2] flex items-center justify-center text-3xl font-extrabold text-[#5E3A9B]">{initials(m.name)}</div>}
                  <div className="px-3 py-3">
                    <span className="block text-sm font-bold text-[#11152C] leading-tight break-words">{m.name}</span>
                    <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#787E99]">{m.role}</span>
                    <span className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-[#F2EFF9] border border-[#E2DCEE] text-[11px] font-semibold text-[#5E3A9B]">{m.files} files</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-[#787E99]">Every name is shown exactly as credited on the files, and counts update automatically from Drive. Thank you, team! 💜</p>
          </section>
        )}

        {view === 'terms' && (
          <section aria-label="Terms and Conditions and Disclaimer" className="animate-section-enter mt-5">
            <a href="/" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD6EE] bg-white hover:bg-[#F5F1FC] hover:border-[#5E3A9B] text-xs font-bold text-[#4C2D82] transition-all active:scale-[0.97]"><ArrowLeft className="w-3.5 h-3.5" aria-hidden="true"/><span>Back to Files</span></a>
            <h2 className="mt-4 flex items-center gap-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#32145F]"><Scale className="w-7 h-7 text-[#5E3A9B]" aria-hidden="true"/>Terms &amp; Conditions</h2>
            <div className="mt-4 rounded-2xl border border-[#E4DEF2] bg-white px-5 py-5 shadow-2xs space-y-4 text-sm leading-relaxed text-[#333A55]">
              <p><strong className="text-[#32145F]">1. What LearnNova is.</strong> LearnNova is a free study-help platform made by students, for Virtual University (VU) students. By using this website and downloading files, you agree to these terms.</p>
              <p><strong className="text-[#32145F]">2. Free for personal study.</strong> All files are free for your own study. You may share the website and WhatsApp Channel links with other students. You may not sell these files, upload them as your own work, or remove the LearnNova name and author credits from them.</p>
              <p><strong className="text-[#32145F]">3. Ownership.</strong> Preparation files, practice papers, highlighted handouts and notes belong to LearnNova and their named authors. Course names, subject codes and official handout content belong to Virtual University of Pakistan and their respective owners.</p>
              <p><strong className="text-[#32145F]">4. External links.</strong> Files are stored on Google Drive and updates are shared on our WhatsApp Channel. We are not responsible for the availability or policies of Google, WhatsApp, or any other external service.</p>
              <p><strong className="text-[#32145F]">5. Changes.</strong> We may update files, sections and these terms at any time without notice. Continued use of the website means you accept the updated terms.</p>
            </div>
            <h2 className="mt-7 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#32145F]">Disclaimer</h2>
            <div className="mt-4 rounded-2xl border border-[#E4DEF2] bg-white px-5 py-5 shadow-2xs space-y-4 text-sm leading-relaxed text-[#333A55]">
              <p><strong className="text-[#32145F]">1. Not official.</strong> LearnNova is not affiliated with, endorsed by, or connected to Virtual University of Pakistan. This is an independent student help platform.</p>
              <p><strong className="text-[#32145F]">2. Study help only.</strong> Our files are made to help you understand and revise. They are not a replacement for official VU handouts, lectures, LMS announcements, or your own study.</p>
              <p><strong className="text-[#32145F]">3. Accuracy.</strong> We try our best to keep every file correct and updated, but we do not guarantee that any file is complete, error-free, or matches your current syllabus or paper pattern. If anything differs, the official VU handouts and LMS instructions always prevail — please follow those.</p>
              <p><strong className="text-[#32145F]">4. Your responsibility.</strong> How you use these files, and your exam preparation and results, are your own responsibility. LearnNova and its team are not liable for any loss or marks affected by using this material.</p>
              <p><strong className="text-[#32145F]">5. Report a mistake.</strong> If you find an error in any file, <a href={getWhatsAppContactUrl()} target="_blank" rel="noopener noreferrer" className="font-bold text-[#5E3A9B] hover:underline underline-offset-2">tell us on WhatsApp</a> so we can fix it for everyone.</p>
            </div>
          </section>
        )}

        {view === 'files' && (
        <section ref={studyRef} aria-label="Study files" className="mt-5 scroll-mt-4">
          {/* 3 MAIN sections — normal size, distinct from subsection pills */}
          <div role="radiogroup" aria-label="Select Handouts, Assignments, Mid Term or Final Term" className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {MAIN_TABS.map((t, ti) => {
              const selected = group===t.id;
              const Icon = t.id==='handouts' ? BookOpen : t.id==='assignments' ? PenLine : t.id==='midterm' ? ClipboardList : Award;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={selected} style={{ animationDelay: `${ti * 60}ms` }}
                  onClick={()=>{setGroup(t.id); setSectionFilter('all'); window.history.pushState(null, '', GROUP_PATHS[t.id]);}}
                  className={`animate-pill-enter min-h-10 px-2 py-2 rounded-xl text-sm sm:text-[15px] font-bold leading-tight text-center cursor-pointer border transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B] focus-visible:ring-offset-2 ${selected ? 'bg-gradient-to-b from-[#7148B8] to-[#4C2D82] border-[#4C2D82] text-white shadow-[0_6px_16px_-6px_rgba(76,45,130,0.55)]' : 'bg-[#F5F1FC] border-[#DDD2F2] text-[#4C2D82] shadow-2xs hover:bg-[#EFE8FA] hover:border-[#B79FE0] hover:shadow-sm'}`}>
                  <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                    <Icon className={`w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 transition-transform duration-200 ${selected ? 'scale-110' : ''}`} aria-hidden="true"/>
                    <span>{t.id==='handouts' ? 'Handouts' : t.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {(group==='midterm' || group==='finalterm') && (
            <div key={group} className="animate-section-enter mt-3 rounded-2xl border border-[#E9E2F6] bg-[#FAF8FE] px-3 py-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7BB5]">{groupLabel} sections</p>
              <div role="radiogroup" aria-label={`Select ${groupLabel} section`} className="mt-2 flex flex-wrap gap-1.5">
                {[{id:'all' as const, label:`All ${groupLabel}`, soon:false}, ...allGroupSections.map(s=>({id:s.id as 'all'|SectionId, label:shortLabel(s.label), soon:!!s.comingSoon}))].map((item, i) => {
                  const selected = sectionFilter===item.id;
                  return (
                    <button key={item.id} type="button" role="radio" aria-checked={selected} onClick={()=>setSectionFilter(item.id)}
                      style={{animationDelay:`${i*35}ms`}}
                      className={`animate-pill-enter min-h-9 px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold cursor-pointer border transition-all duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3A9B] ${selected ? 'bg-white border-[#5E3A9B] text-[#4C2D82] shadow-[0_4px_12px_-4px_rgba(94,58,155,0.45)]' : 'bg-transparent border-[#E0D7F0] text-[#6B6486] hover:bg-white hover:border-[#B79FE0] hover:text-[#4C2D82]'}`}>
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${selected ? 'bg-[#5E3A9B] scale-125' : 'bg-[#C9BCE6]'}`}/>
                        {item.label}{item.soon ? ' · Soon' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div ref={searchRef} className="relative mt-3">
            <label htmlFor="file-search" className="sr-only">Search subject code in {scopeLabel}</label>
            <Search className="w-4 h-4 text-[#5E3A9B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true"/>
            <input id="file-search" type="search" value={query} onChange={e=>setQuery(e.target.value.toUpperCase())} placeholder={`Search in ${scopeLabel} — e.g. CS101...`} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
              className="w-full h-12 pl-10 pr-9 rounded-xl border border-[#DCD6EA] bg-white text-sm uppercase placeholder:normal-case placeholder:text-[#787E99] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#5E3A9B] focus:border-[#5E3A9B]"/>
            {query && <button type="button" onClick={()=>setQuery('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-[#5E6480] hover:bg-[#F3F1F8] cursor-pointer"><X className="w-3.5 h-3.5" aria-hidden="true"/></button>}
          </div>
          <p className="mt-2 text-xs text-[#5E6480]">
            {anyLoading ? `Loading ${scopeLabel} files...`
              : searching ? `${resultCount} result${resultCount===1?'':'s'} in ${scopeLabel} for "${query.trim()}"`
              : group==='assignments' && totalFiles===0 ? 'New solutions are added here regularly — search your subject code'
              : `${totalFiles} files in ${scopeLabel} — search your subject code`}
          </p>

          <div key={`${group}-${sectionFilter}`} className="animate-section-enter mt-3 space-y-5">
            {searching && resultCount===0 && !anyLoading && !selectedSection?.comingSoon ? (
              <div role="status" className="rounded-xl border border-[#E4E0EE] bg-[#FAF8FE] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
                <div>File not found in {scopeLabel}? Contact us on WhatsApp. <span className="font-mono font-semibold text-[#5E3A9B]">{LINKS.whatsappNumber}</span></div>
                <a href={getRequestFileWhatsAppUrl(query, scopeLabel)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-b from-[#138D53] to-[#0D6B3E] text-white text-xs font-semibold whitespace-nowrap shrink-0"><MessageSquare className="w-3.5 h-3.5" aria-hidden="true"/><span>Request File</span></a>
              </div>
            ) : anyLoading && totalFiles===0 ? (
              <div aria-label="Loading files" className="rounded-xl border border-[#E4E0EE] bg-white divide-y divide-[#EFEBF7] overflow-hidden shadow-2xs">
                {[0,1,2,3,4].map(i => (
                  <div key={i} className="px-3.5 py-3 flex items-center justify-between gap-3 animate-pulse">
                    <span className="min-w-0 flex-1"><span className="block h-3.5 w-2/3 rounded bg-[#E9E2F6]"/><span className="mt-2 block h-3 w-1/3 rounded-full bg-[#F2EFF9]"/></span>
                    <span className="flex gap-1.5 shrink-0"><span className="block h-9 w-14 rounded-lg bg-[#EFE8FA]"/><span className="block h-9 w-20 rounded-lg bg-[#DDD2F2]"/></span>
                  </div>
                ))}
              </div>
            ) : selectedSection?.comingSoon ? (
              <div className="rounded-xl border border-[#E4E0EE] bg-[#FAF8FE] px-4 py-4 text-center text-sm text-[#5E6480]">{sectionFullLabel(selectedSection)} — Coming Soon</div>
            ) : groups.map(g => (
              <div key={g.section.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#5E3A9B]">{(group==='handouts' || group==='assignments') ? g.section.label : shortLabel(g.section.label)} {!(g.section.id==='assignments' && g.files.length===0) && `· ${g.files.length}`}</h3>
                  {!g.section.comingSoon && g.files.length>0 && <a href={g.section.folderUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#5E3A9B] hover:underline underline-offset-2 whitespace-nowrap"><span>Open Drive Folder</span><ExternalLink className="w-3 h-3" aria-hidden="true"/></a>}
                </div>
                {g.error ? (
                  <div className="rounded-xl border border-[#E4E0EE] px-4 py-4 text-sm text-[#474D66]">{g.error}</div>
                ) : g.files.length===0 ? (
                  g.section.id==='assignments' ? (
                  <div className="rounded-xl border border-[#E4E0EE] bg-[#FAF8FE] px-4 py-5 text-center text-sm text-[#474D66]">
                    <p className="font-bold text-[#32145F]">Latest assignment solutions are added here as soon as they are ready.</p>
                    <p className="mt-1">This section is refreshed for every new assignment, so check back here first. Need a solution urgently? Request it and we will upload it.</p>
                    <a href={getRequestFileWhatsAppUrl(query, 'Latest Assignment Solutions')} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-b from-[#138D53] to-[#0D6B3E] text-white text-xs font-semibold whitespace-nowrap transition-all active:scale-[0.97]"><MessageSquare className="w-3.5 h-3.5" aria-hidden="true"/><span>Request Assignment Solution</span></a>
                  </div>
                  ) : (
                  <div className="rounded-xl border border-[#E4E0EE] bg-[#FAF8FE] px-4 py-4 text-center text-sm text-[#5E6480]">{sectionFullLabel(g.section)} — Coming Soon</div>
                  )
                ) : (
                  <ul className="rounded-xl border border-[#E4E0EE] bg-white divide-y divide-[#EFEBF7] overflow-hidden shadow-2xs">
                    {g.files.map(f=>fileRow(f, group==='handouts' ? 'Highlighted Handouts' : group==='assignments' ? 'Latest Assignment Solutions' : `${groupLabel} · ${shortLabel(g.section.label)}`))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
        )}
        <footer className="mt-10 rounded-2xl bg-gradient-to-br from-[#5E3A9B] via-[#4C2D82] to-[#32145F] px-5 py-6 text-center text-sm text-[#E4DEF2] shadow-[0_10px_30px_-12px_rgba(76,45,130,0.6)]">
          Made with <span className="animate-heartbeat inline-block" role="img" aria-label="love">💜</span> by <span className="font-semibold text-white">M. Mubashir Ali</span>
          <span className="mt-1 block text-xs text-[#C9BCE6]">Learn Smart. Learn Together.</span>
          <span className="mt-3 block"><a href={LINKS.whatsappChannel} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 font-semibold text-white hover:bg-white/20 transition-colors">Join LearnNova WhatsApp Channel</a></span>
          <span className="mt-3 block text-xs"><a href="/terms-conditions" className="font-semibold text-[#C9BCE6] hover:text-white hover:underline underline-offset-2">Terms &amp; Conditions</a><span aria-hidden="true" className="mx-1.5 text-[#8A7BB5]">·</span><a href="/terms-conditions" className="font-semibold text-[#C9BCE6] hover:text-white hover:underline underline-offset-2">Disclaimer</a></span>
        </footer>
      </main>
      {view === 'files' && searchBelow && (
        <button type="button" onClick={() => studyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="sm:hidden fixed bottom-[4.5rem] left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-gradient-to-b from-[#7148B8] to-[#4C2D82] text-white text-xs font-bold shadow-lg shadow-[#4C2D82]/30 active:scale-[0.96] transition-all whitespace-nowrap">
          <span>Search Files</span><ChevronDown className="w-4 h-4 animate-bounce" aria-hidden="true"/>
        </button>
      )}
      {view === 'files' && <FloatingWhatsAppButton />}
      {toast && (
        <div role="status" className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full bg-[#32145F] text-white text-xs font-semibold px-4 py-2.5 shadow-xl whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-[#B79FE0]" aria-hidden="true" /><span>{toast}</span>
        </div>
      )}
    </div>
  );
}
