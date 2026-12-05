import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Layers,
  MessageSquareText,
  Presentation,
  Printer,
} from 'lucide-react';
import { ProposalDiagram } from '../components/ProposalDiagrams.tsx';
import {
  FORMAL_PROPOSAL_NOTICE,
  PRESENTATION_SLIDES,
  type PresentationSlide,
  TECHNICAL_DOC_SECTIONS,
  type TechnicalDocSection,
} from '../data/proposalContent.ts';

type ActiveTab = 'presentation' | 'documentation';

function serializeDocumentationMarkdown(): string {
  const lines: string[] = [
    '# e-Ration India — Technical Documentation & Formal Government Proposal',
    '',
    'Intended Audience:',
    '- Government of Tamil Nadu — Department of Food and Civil Supplies',
    '- Government of India — Department of Food and Public Distribution (DFPD)',
    '',
    `> **Notice:** ${FORMAL_PROPOSAL_NOTICE}`,
    '',
    '---',
    '',
  ];

  for (const sec of TECHNICAL_DOC_SECTIONS) {
    lines.push(`## ${sec.number}. ${sec.title}`);
    lines.push('');
    lines.push(`*${sec.summary}*`);
    lines.push('');
    for (const p of sec.paragraphs) {
      lines.push(p);
      lines.push('');
    }
    if (sec.bullets && sec.bullets.length > 0) {
      for (const b of sec.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
    if (sec.table) {
      lines.push(`| ${sec.table.headers.join(' | ')} |`);
      lines.push(`| ${sec.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of sec.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    }
    if (sec.cautionNote) {
      lines.push(`> **Note:** ${sec.cautionNote}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

function serializePresentationMarkdown(): string {
  const lines: string[] = [
    '# e-Ration India — Government Committee Presentation (18 Slides)',
    '',
    `> **Notice:** ${FORMAL_PROPOSAL_NOTICE}`,
    '',
    '---',
    '',
  ];

  for (const slide of PRESENTATION_SLIDES) {
    lines.push(`## Slide ${slide.number}: ${slide.title}`);
    lines.push(`**Section:** ${slide.sectionLabel}`);
    lines.push('');
    lines.push(`**Key Takeaway:** ${slide.keyTakeaway}`);
    lines.push('');
    for (const b of slide.bullets) {
      lines.push(`- ${b}`);
    }
    lines.push('');
    if (slide.table) {
      lines.push(`| ${slide.table.headers.join(' | ')} |`);
      lines.push(`| ${slide.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of slide.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    }
    lines.push(`**Speaker Notes:** ${slide.speakerNotes}`);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

function triggerMarkdownDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SlideCard: React.FC<{
  slide: PresentationSlide;
  totalSlides: number;
  showSpeakerNotes: boolean;
}> = ({ slide, totalSlides, showSpeakerNotes }) => (
  <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 break-inside-avoid">
    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
      <div className="text-xs font-semibold uppercase tracking-wider text-navy-900">
        Slide {slide.number} of {totalSlides} · {slide.sectionLabel}
      </div>
      <div className="text-xs text-slate-500">
        e-Ration India · Proposal Briefing
      </div>
    </div>

    <div className="space-y-3">
      <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight leading-snug">
        {slide.title}
      </h2>
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
          Key Takeaway
        </p>
        <p className="text-sm sm:text-base font-medium text-navy-950 leading-relaxed">
          {slide.keyTakeaway}
        </p>
      </div>
    </div>

    <ul className="space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed list-disc pl-5">
      {slide.bullets.map((bullet, idx) => (
        <li key={idx}>{bullet}</li>
      ))}
    </ul>

    {slide.table && (
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="bg-navy-950 text-white">
            <tr>
              {slide.table.headers.map((header) => (
                <th key={header} className="px-4 py-3 font-semibold whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {slide.table.rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-4 py-3 align-top text-slate-700 tabular-nums ${
                      cIdx === 0 ? 'font-semibold text-navy-950' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    {slide.diagramId && (
      <div className="pt-2">
        <ProposalDiagram kind={slide.diagramId} />
      </div>
    )}

    {showSpeakerNotes && (
      <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 space-y-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
          <MessageSquareText className="w-3.5 h-3.5" />
          <span>Presenter Speaker Notes</span>
        </div>
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          {slide.speakerNotes}
        </p>
      </div>
    )}
  </article>
);

const DocSectionBlock: React.FC<{ section: TechnicalDocSection }> = ({ section }) => (
  <section
    id={section.id}
    className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 scroll-mt-6"
  >
    <div className="pb-4 border-b border-slate-200 space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
        Section {section.number}
      </p>
      <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
        {section.number}. {section.title}
      </h2>
      <p className="text-sm text-slate-600 leading-relaxed">{section.summary}</p>
    </div>

    <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
      {section.paragraphs.map((para, idx) => (
        <p key={idx}>{para}</p>
      ))}
    </div>

    {section.bullets && section.bullets.length > 0 && (
      <ul className="space-y-2 text-sm sm:text-[15px] text-slate-700 leading-relaxed list-disc pl-5">
        {section.bullets.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    )}

    {section.table && (
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="bg-slate-100 text-navy-950 border-b border-slate-200">
            <tr>
              {section.table.headers.map((header) => (
                <th key={header} className="px-4 py-3 font-semibold whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {section.table.rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/60' : ''}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-4 py-3 align-top text-slate-700 tabular-nums ${
                      cIdx === 0 ? 'font-semibold text-navy-950' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    {section.diagramId && (
      <div className="pt-2">
        <ProposalDiagram kind={section.diagramId} />
      </div>
    )}

    {section.cautionNote && (
      <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 text-xs sm:text-sm text-amber-950 leading-relaxed">
        <span className="font-semibold">Scope &amp; Governance Note: </span>
        {section.cautionNote}
      </div>
    )}
  </section>
);

export const ProposalDocsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('presentation');
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);
  const [showAllSlides, setShowAllSlides] = useState(false);

  const currentSlide = useMemo(
    () => PRESENTATION_SLIDES[currentSlideIdx] || PRESENTATION_SLIDES[0],
    [currentSlideIdx],
  );

  const jumpToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Formal Non-Official Demonstration Notice */}
      <div
        className="bg-amber-50/90 border border-amber-200 rounded-xl p-4 sm:p-5 flex items-start gap-3"
        role="note"
      >
        <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-amber-950 leading-relaxed">
          <p className="font-semibold">
            Formal Proposal &amp; Demonstration Boundary Notice
          </p>
          <p>{FORMAL_PROPOSAL_NOTICE}</p>
        </div>
      </div>

      {/* Header & Export Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              Formal Proposal &amp; Technical Architecture Package
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight">
              e-Ration India: Government Project Presentation &amp; Documentation
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Prepared for evaluation by the Government of Tamil Nadu (Department of Food and Civil Supplies) and the Government of India (Department of Food and Public Distribution). Clearly separates existing statutory infrastructure from proposed citizen-facing extensions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerMarkdownDownload(
                  'e-Ration-India-Technical-Documentation.md',
                  serializeDocumentationMarkdown(),
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-navy-900 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Tech Docs (.md)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerMarkdownDownload(
                  'e-Ration-India-Government-Presentation.md',
                  serializePresentationMarkdown(),
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-navy-900 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Presentation (.md)</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div
          className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 print:hidden"
          role="tablist"
          aria-label="Proposal Package Views"
        >
          <div className="inline-flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'presentation'}
              onClick={() => setActiveTab('presentation')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'presentation'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Presentation className="w-4 h-4" />
              <span>Government Presentation ({PRESENTATION_SLIDES.length} Slides)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'documentation'}
              onClick={() => setActiveTab('documentation')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'documentation'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Technical Documentation ({TECHNICAL_DOC_SECTIONS.length} Sections)</span>
            </button>
          </div>

          {activeTab === 'presentation' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={showSpeakerNotes}
                onClick={() => setShowSpeakerNotes((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  showSpeakerNotes
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>{showSpeakerNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}</span>
              </button>
              <button
                type="button"
                aria-pressed={showAllSlides}
                onClick={() => setShowAllSlides((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  showAllSlides
                    ? 'border-navy-900 bg-navy-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{showAllSlides ? 'Single Slide View' : 'All 18 Slides (Print View)'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Presentation View */}
      {activeTab === 'presentation' && (
        <div className="space-y-6">
          {!showAllSlides ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Slide Index Sidebar */}
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3 print:hidden">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
                  Briefing Deck Index (18 Slides)
                </p>
                <div className="max-h-[540px] overflow-y-auto space-y-1 pr-1">
                  {PRESENTATION_SLIDES.map((s, idx) => {
                    const active = idx === currentSlideIdx;
                    return (
                      <button
                        key={s.number}
                        type="button"
                        onClick={() => setCurrentSlideIdx(idx)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer flex items-start gap-2.5 ${
                          active
                            ? 'bg-navy-900 text-white font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="tabular-nums shrink-0 opacity-80">
                          {String(s.number).padStart(2, '0')}.
                        </span>
                        <span className="leading-snug">{s.title}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Active Slide Canvas */}
              <div className="lg:col-span-8 space-y-4">
                <SlideCard
                  slide={currentSlide}
                  totalSlides={PRESENTATION_SLIDES.length}
                  showSpeakerNotes={showSpeakerNotes}
                />

                <div className="flex items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-4 py-3 print:hidden">
                  <button
                    type="button"
                    disabled={currentSlideIdx === 0}
                    onClick={() => setCurrentSlideIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Slide</span>
                  </button>
                  <p className="text-xs font-semibold text-slate-600 tabular-nums">
                    Slide {currentSlide.number} / {PRESENTATION_SLIDES.length}
                  </p>
                  <button
                    type="button"
                    disabled={currentSlideIdx === PRESENTATION_SLIDES.length - 1}
                    onClick={() =>
                      setCurrentSlideIdx((i) =>
                        Math.min(PRESENTATION_SLIDES.length - 1, i + 1),
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Next Slide</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {PRESENTATION_SLIDES.map((s) => (
                <SlideCard
                  key={s.number}
                  slide={s}
                  totalSlides={PRESENTATION_SLIDES.length}
                  showSpeakerNotes={showSpeakerNotes}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Technical Documentation View (All 19 Sections) */}
      {activeTab === 'documentation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sticky Section Index */}
          <aside className="lg:col-span-3 lg:sticky lg:top-6 bg-white border border-slate-200 rounded-xl p-4 space-y-3 print:hidden">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
              Contents (19 Sections)
            </p>
            <nav aria-label="Technical Documentation Sections" className="max-h-[70vh] overflow-y-auto space-y-1 pr-1">
              {TECHNICAL_DOC_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-slate-700 hover:bg-slate-100 hover:text-navy-950 transition-colors cursor-pointer flex items-start gap-2"
                >
                  <span className="tabular-nums font-semibold text-navy-900 shrink-0">
                    {sec.number}.
                  </span>
                  <span className="leading-snug">{sec.title}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Main 19-Section Dossier */}
          <div className="lg:col-span-9 space-y-6">
            {TECHNICAL_DOC_SECTIONS.map((sec) => (
              <DocSectionBlock key={sec.id} section={sec} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
