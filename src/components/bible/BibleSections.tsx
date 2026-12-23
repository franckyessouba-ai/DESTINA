import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { ADVENTIST_DOCTRINAL_DISCLAIMER, ADVENTIST_STUDIES, STUDY_GROUPS } from '../../data/adventistStudies';
import {
  ADVENTIST_DOCTRINAL_DISCLAIMER_EN,
  ADVENTIST_STUDIES_EN,
  STUDY_GROUPS_EN,
} from '../../data/adventistStudiesEn';
import { TOTAL_BIBLE_CHAPTERS } from '../../data/bibleBooks';
import {
  EGW_CATALOG,
  MEDITATIONS,
  MEDITATION_THEMES,
  READING_PLANS,
} from '../../data/bibleContent';
import {
  EGW_CATALOG_EN,
  MEDITATIONS_EN,
  MEDITATION_THEMES_EN,
  READING_PLANS_EN,
} from '../../data/bibleContentEn';
import { getBibleUI, localizeBibleRef } from '../../data/bibleLocalizedBooks';
import { useUI } from '../../context/LanguageContext';
import { getCachedChaptersCount } from '../../services/bibleApi';
import type {
  AdventistStudy,
  BibleProgressState,
  BibleResourceDoc,
  BibleUserItem,
  EGWBookEntry,
  MeditationItem,
  ReadingPlan,
} from '../../types/bible';

// Shared clickable Bible reference link
const RefLink: React.FC<{ refText: string; onOpenRef: (r: string) => void }> = ({
  refText,
  onOpenRef,
}) => (
  <button
    type="button"
    onClick={() => onOpenRef(refText)}
    className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2.5 py-1 text-xs font-medium text-[#E5CA70] transition hover:bg-[#D4AF37]/25"
  >
    <BookOpen className="h-3 w-3 shrink-0" />
    <span>{refText}</span>
  </button>
);

// 1. 28 Adventist Fundamental Beliefs Studies
export const AdventistStudiesTab: React.FC<{
  completedStudies: Record<string, boolean>;
  onToggleComplete: (studyId: string) => void;
  onOpenRef: (ref: string) => void;
  customResources: BibleResourceDoc[];
}> = ({ completedStudies, onToggleComplete, onOpenRef, customResources }) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const isEn = lang === 'en';
  const allLabel = bui.allFeminine;
  const studyGroups = isEn ? STUDY_GROUPS_EN : STUDY_GROUPS;
  const disclaimer = isEn ? ADVENTIST_DOCTRINAL_DISCLAIMER_EN : ADVENTIST_DOCTRINAL_DISCLAIMER;

  const [groupFilter, setGroupFilter] = useState<string>('__ALL__');
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    setGroupFilter('__ALL__');
  }, [isEn]);

  const allStudies = useMemo<AdventistStudy[]>(() => {
    const base = isEn ? ADVENTIST_STUDIES_EN : ADVENTIST_STUDIES;
    const extras: AdventistStudy[] = customResources
      .filter((r) => r.type === 'bible_study')
      .map((r, idx) => ({
        id: `custom-study-${r.id}`,
        number: 29 + idx,
        title: r.title,
        group: r.theme || (isEn ? 'Added studies' : 'Études ajoutées'),
        intro: r.subtitle || r.content.slice(0, 180),
        passages: r.reference ? r.reference.split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [],
        sections: [{ heading: isEn ? 'Bible study' : 'Étude biblique', content: r.content }],
        extraRefs: [],
        questions: r.extra ? [r.extra] : [],
        application: isEn
          ? 'Meditate on the suggested passages and pray to put them into practice.'
          : 'Méditez les passages proposés et priez pour les mettre en pratique.',
        conclusion: isEn
          ? 'May God’s Word illuminate your daily walk.'
          : 'Que la Parole de Dieu éclaire votre marche quotidienne.',
        isCustom: true,
      }));
    return [...base, ...extras];
  }, [customResources, isEn]);

  const filtered = useMemo(
    () =>
      groupFilter === '__ALL__'
        ? allStudies
        : allStudies.filter((s) => s.group === groupFilter),
    [allStudies, groupFilter]
  );

  const active = allStudies.find((s) => s.id === activeId) || null;
  const completedCount = allStudies.filter((s) => completedStudies[s.id]).length;

  if (active) {
    const done = Boolean(completedStudies[active.id]);
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setActiveId(null)}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{bui.backToStudies}</span>
        </button>

        <article className="rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/85 p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#A9C5DC]/15 pb-4">
            <div className="space-y-1">
              <p className="text-xs text-[#D4AF37]">
                {bui.studyLabel(active.number, active.group)}
              </p>
              <h2 className="font-display text-3xl text-white">{active.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => onToggleComplete(active.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
                done
                  ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'bg-[#D4AF37] text-[#0A1633] hover:bg-[#E5CA70]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{done ? bui.studyDoneBtn : bui.markStudyDoneBtn}</span>
            </button>
          </div>

          <p className="text-sm leading-relaxed text-white/95">{active.intro}</p>

          {active.passages.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#A9C5DC]">{bui.passagesToRead}</h3>
              <div className="flex flex-wrap gap-2">
                {active.passages.map((p) => (
                  <RefLink key={p} refText={p} onOpenRef={onOpenRef} />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {active.sections.map((sec) => (
              <div key={sec.heading} className="rounded-2xl bg-[#0A1633]/60 p-4 space-y-1.5">
                <h3 className="font-display text-xl text-[#E5CA70]">{sec.heading}</h3>
                <p className="text-sm leading-relaxed text-white/90 whitespace-pre-wrap">
                  {sec.content}
                </p>
              </div>
            ))}
          </div>

          {active.extraRefs.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#A9C5DC]">{bui.extraRefs}</h3>
              <div className="flex flex-wrap gap-2">
                {active.extraRefs.map((r) => (
                  <RefLink key={r} refText={r} onOpenRef={onOpenRef} />
                ))}
              </div>
            </div>
          )}

          {active.questions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#D4AF37]">{bui.reflectionQuestions}</h3>
              <ul className="space-y-2 text-sm text-white/90 list-disc pl-5">
                {active.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#A9C5DC]/15">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-[#D4AF37]">{bui.practicalApplication}</h3>
              <p className="text-sm leading-relaxed text-white/90">{active.application}</p>
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-[#A9C5DC]">{bui.spiritualConclusion}</h3>
              <p className="text-sm leading-relaxed text-white/90">{active.conclusion}</p>
            </div>
          </div>

          <p className="text-[11px] text-[#A9C5DC]/75 border-t border-[#A9C5DC]/10 pt-3">
            {disclaimer}
          </p>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#A9C5DC]/18 bg-[#142B50]/65 p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#E5CA70]">
            {bui.studiesProgress(completedCount, allStudies.length)}
          </span>
          <span className="text-[#A9C5DC] tabular-nums">
            {Math.round((completedCount / Math.max(1, allStudies.length)) * 100)} %
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A1633]">
          <div
            className="h-full rounded-full bg-[#D4AF37] transition-all"
            style={{ width: `${Math.round((completedCount / Math.max(1, allStudies.length)) * 100)}%` }}
          />
        </div>
        <p className="text-xs text-[#A9C5DC]/85 leading-relaxed">{disclaimer}</p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setGroupFilter('__ALL__')}
          className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition ${
            groupFilter === '__ALL__'
              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
              : 'border-[#A9C5DC]/18 bg-[#142B50]/55 text-[#A9C5DC] hover:text-white'
          }`}
        >
          {allLabel}
        </button>
        {studyGroups.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroupFilter(g)}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition ${
              groupFilter === g
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                : 'border-[#A9C5DC]/18 bg-[#142B50]/55 text-[#A9C5DC] hover:text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((s) => {
          const done = Boolean(completedStudies[s.id]);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/75 p-4 text-left transition hover:border-[#D4AF37]/55"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[#D4AF37] tabular-nums">
                    {s.number}. {s.group}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-semibold text-white">
                    {s.title}
                  </h3>
                </div>
                {done ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                ) : (
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#A9C5DC]/60" />
                )}
              </div>
              <p className="text-xs text-[#A9C5DC] line-clamp-2 leading-relaxed">{s.intro}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// 2. Christian Meditations Tab (all 12 themes + admin additions)
export const MeditationsTab: React.FC<{
  onOpenRef: (ref: string) => void;
  customResources: BibleResourceDoc[];
}> = ({ onOpenRef, customResources }) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const isEn = lang === 'en';
  const themes = isEn ? MEDITATION_THEMES_EN : MEDITATION_THEMES;
  const [themeFilter, setThemeFilter] = useState<string>('__ALL__');

  useEffect(() => {
    setThemeFilter('__ALL__');
  }, [isEn]);

  const items = useMemo<MeditationItem[]>(() => {
    const base = isEn ? MEDITATIONS_EN : MEDITATIONS;
    const extras: MeditationItem[] = customResources
      .filter((r) => r.type === 'meditation')
      .map((r) => ({
        id: `custom-med-${r.id}`,
        theme: r.theme || (isEn ? 'Meditation' : 'Méditation'),
        title: r.title,
        verseRef: r.reference || '',
        verseText: r.subtitle || '',
        body: r.content,
        explanation: '',
        application:
          r.extra ||
          (isEn
            ? 'Meditate on this passage in prayer today.'
            : 'Méditez ce passage dans la prière aujourd’hui.'),
        prayer: '',
        isCustom: true,
      }));
    return [...extras, ...base];
  }, [customResources, isEn]);

  const filtered =
    themeFilter === '__ALL__' ? items : items.filter((m) => m.theme === themeFilter);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setThemeFilter('__ALL__')}
          className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition ${
            themeFilter === '__ALL__'
              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
              : 'border-[#A9C5DC]/18 bg-[#142B50]/55 text-[#A9C5DC] hover:text-white'
          }`}
        >
          {bui.allMasculine}
        </button>
        {themes.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setThemeFilter(t)}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition ${
              themeFilter === t
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                : 'border-[#A9C5DC]/18 bg-[#142B50]/55 text-[#A9C5DC] hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((m) => (
          <article
            key={m.id}
            className="rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/80 p-5 sm:p-6 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#D4AF37]">{m.theme}</span>
              {m.verseRef && <RefLink refText={m.verseRef} onOpenRef={onOpenRef} />}
            </div>
            <h3 className="font-display text-2xl font-semibold text-white">{m.title}</h3>
            {m.verseText && (
              <p className="rounded-xl bg-[#0A1633]/65 p-3 font-display text-lg italic text-white/95 leading-snug">
                « {m.verseText} »
              </p>
            )}
            <p className="text-sm leading-relaxed text-white/90 whitespace-pre-wrap">{m.body}</p>
            {m.explanation && (
              <p className="text-xs leading-relaxed text-[#A9C5DC]">{m.explanation}</p>
            )}
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0A1633]/45 p-3 space-y-1 text-xs">
              <p className="font-semibold text-[#E5CA70]">{bui.concreteApplication}</p>
              <p className="text-white/90 leading-relaxed">{m.application}</p>
            </div>
            {m.prayer && (
              <p className="text-xs text-[#A9C5DC] leading-relaxed">
                <span className="font-medium text-[#E5CA70]">{bui.prayerLabel}:</span> {m.prayer}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};

// 4. Reading Plans Tab (8 plans including 365-day Bible plan)
export const ReadingPlansTab: React.FC<{
  readingPlansProgress: BibleProgressState['readingPlans'];
  onTogglePlanDay: (planId: string, day: number) => void;
  onOpenRef: (ref: string) => void;
  customResources: BibleResourceDoc[];
}> = ({ readingPlansProgress, onTogglePlanDay, onOpenRef, customResources }) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const isEn = lang === 'en';
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [pageStart, setPageStart] = useState(0);

  const plans = useMemo<ReadingPlan[]>(() => {
    const base = isEn ? READING_PLANS_EN : READING_PLANS;
    const extras: ReadingPlan[] = customResources
      .filter((r) => r.type === 'reading_plan')
      .map((r) => {
        const lines = r.content
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        return {
          id: `custom-plan-${r.id}`,
          title: r.title,
          subtitle:
            r.subtitle ||
            r.extra ||
            (isEn ? 'Plan added by the community.' : 'Plan ajouté par la communauté.'),
          durationLabel: isEn ? `${lines.length} days` : `${lines.length} jours`,
          category: r.theme || (isEn ? 'Plan' : 'Parcours'),
          days: lines.map((line, i) => ({
            day: i + 1,
            title: line,
            passages: [line],
          })),
          isCustom: true,
        };
      });
    return [...base, ...extras];
  }, [customResources, isEn]);

  const activePlan = plans.find((p) => p.id === activePlanId) || null;

  if (activePlan) {
    const prog = readingPlansProgress[activePlan.id]?.completedDays || [];
    const pct = Math.round((prog.length / Math.max(1, activePlan.days.length)) * 100);
    const pageSize = 30;
    const slice = activePlan.days.slice(pageStart, pageStart + pageSize);

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setActivePlanId(null);
            setPageStart(0);
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{bui.backToPlans}</span>
        </button>

        <div className="rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/85 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs text-[#D4AF37]">
                {activePlan.category} · {activePlan.durationLabel}
              </p>
              <h2 className="mt-0.5 font-display text-3xl text-white">{activePlan.title}</h2>
              <p className="mt-1 text-xs text-[#A9C5DC]">{activePlan.subtitle}</p>
            </div>
            <span className="text-sm font-semibold text-[#E5CA70] tabular-nums">
              {prog.length}/{activePlan.days.length} ({pct} %)
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A1633]">
            <div className="h-full rounded-full bg-[#D4AF37] transition-all" style={{ width: `${pct}%` }} />
          </div>

          <div className="space-y-2">
            {slice.map((d) => {
              const done = prog.includes(d.day);
              return (
                <div
                  key={d.day}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#0A1633]/65 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onTogglePlanDay(activePlan.id, d.day)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        done ? 'text-emerald-300' : 'text-[#A9C5DC]/45'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#D4AF37] tabular-nums">{bui.dayLabel(d.day)}</p>
                      <p className={`text-sm truncate ${done ? 'line-through text-[#A9C5DC]' : 'text-white'}`}>
                        {d.title}
                      </p>
                    </div>
                  </button>
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {d.passages.slice(0, 3).map((p) => (
                      <RefLink key={p} refText={p} onOpenRef={onOpenRef} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {activePlan.days.length > pageSize && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={pageStart === 0}
                onClick={() => setPageStart(Math.max(0, pageStart - pageSize))}
                className="min-h-[40px] rounded-xl border border-[#A9C5DC]/25 px-3 text-xs text-white disabled:opacity-35"
              >
                {bui.prevDays}
              </button>
              <span className="text-xs text-[#A9C5DC] tabular-nums">
                {bui.daysRange(pageStart + 1, Math.min(activePlan.days.length, pageStart + pageSize))}
              </span>
              <button
                type="button"
                disabled={pageStart + pageSize >= activePlan.days.length}
                onClick={() => setPageStart(pageStart + pageSize)}
                className="min-h-[40px] rounded-xl border border-[#A9C5DC]/25 px-3 text-xs text-white disabled:opacity-35"
              >
                {bui.nextDays}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      {plans.map((p) => {
        const doneCount = readingPlansProgress[p.id]?.completedDays?.length || 0;
        const pct = Math.round((doneCount / Math.max(1, p.days.length)) * 100);
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setActivePlanId(p.id);
              setPageStart(0);
            }}
            className="flex flex-col justify-between gap-3 rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 p-5 text-left transition hover:border-[#D4AF37]/55"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#D4AF37]">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {p.durationLabel}
                </span>
                <span className="tabular-nums">{pct} %</span>
              </div>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-white">{p.title}</h3>
              <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">{p.subtitle}</p>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A1633]">
              <div className="h-full rounded-full bg-[#D4AF37] transition-all" style={{ width: `${pct}%` }} />
            </div>
          </button>
        );
      })}
    </div>
  );
};

// 5. Ellen G. White Library (legally clean catalog distinguishing Bible vs EGW writings)
export const EGWLibraryTab: React.FC<{
  onOpenRef: (ref: string) => void;
  customResources: BibleResourceDoc[];
}> = ({ onOpenRef, customResources }) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const isEn = lang === 'en';

  const books = useMemo<EGWBookEntry[]>(() => {
    const base = isEn ? EGW_CATALOG_EN : EGW_CATALOG;
    const extras: EGWBookEntry[] = customResources
      .filter((r) => r.type === 'egw_resource')
      .map((r) => ({
        id: `custom-egw-${r.id}`,
        title: r.title,
        originalTitle: r.subtitle || (isEn ? 'Authorized resource' : 'Ressource autorisée'),
        year: new Date(r.createdAtMs).getFullYear(),
        category: r.theme || (isEn ? 'Verified excerpt' : 'Extrait vérifié'),
        summary:
          r.extra ||
          (isEn
            ? 'Excerpt added by moderation with verified reference.'
            : 'Extrait ajouté par la modération avec référence vérifiée.'),
        chaptersOutline: [],
        biblicalThemes: r.reference ? r.reference.split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [],
        officialUrl: isEn ? 'https://m.egwwritings.org/en' : 'https://m.egwwritings.org/fr',
        bibliographicNote:
          r.extra ||
          (isEn
            ? 'Resource added by DESTINA admin.'
            : 'Ressource ajoutée par l’administrateur DESTINA.'),
        isCustomExcerpt: true,
        excerptText: r.content,
        excerptChapter: r.subtitle,
      }));
    return [...extras, ...base];
  }, [customResources, isEn]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#A9C5DC]/20 bg-[#142B50]/65 p-4 text-xs text-[#A9C5DC] leading-relaxed">
        <p className="font-semibold text-[#E5CA70] mb-1">{bui.egwNoticeTitle}</p>
        {bui.egwNoticeBody}
        <strong>egwwritings.org</strong>.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {books.map((b) => (
          <article
            key={b.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#A9C5DC]/18 bg-[#142B50]/78 p-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#D4AF37]">
                <span>{b.category}</span>
                <span className="tabular-nums">{b.year}</span>
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-white">{b.title}</h3>
                {b.originalTitle !== b.title && (
                  <p className="text-xs italic text-[#A9C5DC]/80">{b.originalTitle}</p>
                )}
              </div>
              {b.isCustomExcerpt && b.excerptText ? (
                <div className="rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/70 p-3 space-y-1">
                  {b.excerptChapter && (
                    <p className="text-[11px] font-semibold text-[#E5CA70]">{b.excerptChapter}</p>
                  )}
                  <p className="text-sm italic text-white/90 leading-relaxed whitespace-pre-wrap">
                    {b.excerptText}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-white/88 leading-relaxed">{b.summary}</p>
              )}

              {b.chaptersOutline.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#A9C5DC]">{bui.chaptersOutline}</p>
                  <p className="text-xs text-[#A9C5DC]/85 leading-relaxed">
                    {b.chaptersOutline.join(' · ')}
                  </p>
                </div>
              )}

              {b.biblicalThemes.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {b.biblicalThemes.map((t) => (
                    <RefLink key={t} refText={t} onOpenRef={onOpenRef} />
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#A9C5DC]/12 pt-3">
              <span className="text-[11px] text-[#A9C5DC]/70 max-w-[68%]">
                {b.bibliographicNote}
              </span>
              <a
                href={b.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-3 text-xs font-semibold text-[#E5CA70] hover:bg-[#D4AF37]/25"
              >
                <span>{bui.readOfficially}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

// 6. Favorites, Personal Notes, Progress & History
export const BibleLibraryTab: React.FC<{
  progress: BibleProgressState;
  userItems: BibleUserItem[];
  onDeleteItem: (id: string) => Promise<void>;
  onOpenRef: (ref: string) => void;
}> = ({ progress, userItems, onDeleteItem, onOpenRef }) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const favorites = userItems.filter((i) => i.kind === 'favorite');
  const notes = userItems.filter((i) => i.kind === 'note');
  const readCount = Object.values(progress.readChapters).filter(Boolean).length;
  const studiedCount = Object.values(progress.completedStudies).filter(Boolean).length;
  const cachedCount = getCachedChaptersCount();

  return (
    <div className="space-y-6">
      {/* KPI summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: bui.kpiReadChapters, val: `${readCount}/${TOTAL_BIBLE_CHAPTERS}` },
          { label: bui.kpiFavorites, val: String(favorites.length) },
          { label: bui.kpiNotes, val: String(notes.length) },
          { label: bui.kpiStudiesDone, val: `${studiedCount}/28` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-4"
          >
            <p className="text-xs text-[#A9C5DC]">{kpi.label}</p>
            <p className="mt-1 font-display text-2xl text-[#D4AF37] tabular-nums">{kpi.val}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-[#A9C5DC]/80">{bui.syncedLine(cachedCount)}</p>

      {/* Favorites */}
      <section className="space-y-2.5">
        <h3 className="font-display text-2xl text-white flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-[#D4AF37]" />
          <span>{bui.favoritesHeading}</span>
        </h3>
        {favorites.length === 0 ? (
          <p className="rounded-2xl border border-[#A9C5DC]/12 bg-[#142B50]/40 p-4 text-xs text-[#A9C5DC]">
            {bui.favoritesEmpty}
          </p>
        ) : (
          <div className="space-y-2">
            {favorites.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-4"
              >
                <div className="space-y-1 min-w-0">
                  <RefLink refText={localizeBibleRef(item.reference, lang)} onOpenRef={onOpenRef} />
                  <p className="text-sm font-display italic text-white/95 leading-snug">
                    « {item.verseText} »
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteItem(item.id)}
                  aria-label={bui.deleteFavAria}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Notes */}
      <section className="space-y-2.5">
        <h3 className="font-display text-2xl text-white flex items-center gap-2">
          <StickyNote className="h-5 w-5 text-[#D4AF37]" />
          <span>{bui.notesHeading}</span>
        </h3>
        {notes.length === 0 ? (
          <p className="rounded-2xl border border-[#A9C5DC]/12 bg-[#142B50]/40 p-4 text-xs text-[#A9C5DC]">
            {bui.notesEmpty}
          </p>
        ) : (
          <div className="space-y-2">
            {notes.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <RefLink refText={localizeBibleRef(item.reference, lang)} onOpenRef={onOpenRef} />
                  <p className="text-sm text-white/95 whitespace-pre-wrap">{item.noteText}</p>
                  <p className="text-xs italic text-[#A9C5DC]/80 line-clamp-2">
                    « {item.verseText} »
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteItem(item.id)}
                  aria-label={bui.deleteNoteAria}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved daily verses */}
      {progress.savedDailyVerses.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="font-display text-2xl text-white">{bui.savedDailyVersesHeading}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {progress.savedDailyVerses.map((v) => (
              <div
                key={`${v.dateKey}_${v.reference}`}
                className="rounded-2xl border border-[#A9C5DC]/15 bg-[#142B50]/65 p-4 space-y-1"
              >
                <RefLink refText={localizeBibleRef(v.reference, lang)} onOpenRef={onOpenRef} />
                <p className="text-sm font-display italic text-white/92">« {v.text} »</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reading history */}
      {progress.history.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="font-display text-2xl text-white flex items-center gap-2">
            <History className="h-5 w-5 text-[#D4AF37]" />
            <span>{bui.recentHistoryHeading}</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {progress.history.slice(0, 15).map((h) => (
              <RefLink
                key={`${h.bookNr}_${h.chapter}_${h.visitedAtMs}`}
                refText={`${localizeBibleRef(h.bookName, lang)} ${h.chapter}`}
                onOpenRef={onOpenRef}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
