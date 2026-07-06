"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Home, Sigma, X, Printer } from "lucide-react";
import { clsx } from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import ConceptIcon from "@/components/ConceptIcon";
import ResizableLayout from "@/components/layout/ResizableLayout";
import { useAppStore } from "@/lib/store";
import { Difficulty } from "@/hooks/useQuestManager";
import type { FeedbackLevel, FeedbackContent, FeedbackPolicy } from "@/hooks/useQuestManager";
import { translations as i18n, useLanguage } from "@/lib/i18n/runtime";
import "katex/dist/katex.min.css";
import { MODULE_DEPENDENCIES } from "@/lib/curriculum/dependencies";
import { normalizeModuleCode } from "@/lib/moduleCode";
import CoopPanel from "@/components/coop/CoopPanel";
import HUDAlert from "@/components/shared/HUDAlert";
import LayeredFeedbackPanel from "@/components/feedback/LayeredFeedbackPanel";
import { getDefaultHistoryModuleId } from "@/lib/historyDisplay";
import { renderMixedText } from "@/lib/latex-utils";
import HistoryContent from "@/components/layout/HistoryContent";

const PrintSystem = dynamic(
    () => import("@/components/layout/PrintSystem"),
    { ssr: false }
);

interface ChamberLayoutProps {
    title: string;
    moduleCode: string;
    historyModuleId?: string;
    difficulty: Difficulty;
    onDifficultyChange: (d: Difficulty) => void;
    stages: { id: string; label: string }[];
    currentStage: string;
    onStageChange: (s: string) => void;
    children: React.ReactNode;
    monitorContent?: React.ReactNode;
    printContent?: React.ReactNode;
    printSections?: { id: string; label: string; content: React.ReactNode }[];
    printSectionsBuilder?: () => { id: string; label: string; content: React.ReactNode }[];
    defaultLeftWidth?: number;
    minLeftWidth?: number;
    maxLeftWidth?: number;
    checkStatus?: { ok: boolean; correct: string } | null;
    onVerify?: () => void;
    onNext?: () => void;
    successRate?: number;
    translations: {
        back: string;
        check: string;
        next: string;
        correct: string;
        incorrect: string;
        monitor_title?: string;
        difficulty: Record<string, string>;
    };
    adaptiveRecommendation?: {
        recommendedDifficulty: string;
        confidence: number;
        reason: string;
    } | null;
    aiFeedback?: string | null;
    isRequestingAi?: boolean;
    onAiDiagnosisRequested?: () => void;
    // Layered feedback props
    feedbackContent?: FeedbackContent;
    feedbackLevel?: FeedbackLevel;
    feedbackAvailability?: { canShowHint: boolean; canShowSteps: boolean; canShowFull: boolean };
    feedbackPolicy?: FeedbackPolicy;
    onShowHint?: () => void;
    onShowSteps?: () => void;
    onShowFull?: () => void;
    questNonce?: number;
}

function StageSelectorButtons({
    stages,
    currentStage,
    onStageChange,
}: {
    stages: { id: string; label: string }[];
    currentStage: string;
    onStageChange: (s: string) => void;
}) {
    return (
        <div className="flex flex-wrap gap-3 justify-center">
            {stages.map((s) => (
                <button
                    key={s.id}
                    onClick={() => onStageChange(s.id)}
                    className={clsx(
                        "min-h-[44px] px-4 py-2 border text-[10px] font-black tracking-[0.25em] uppercase transition-all",
                        currentStage === s.id ? "border-white bg-white text-black" : "border-white/70 text-white hover:border-white/50"
                    )}
                >
                    {s.label}
                </button>
            ))}
        </div>
    );
}

function DifficultyButtons({
    difficulty,
    onDifficultyChange,
    translations,
    compact = false,
}: {
    difficulty: Difficulty;
    onDifficultyChange: (d: Difficulty) => void;
    translations: { difficulty: Record<string, string> };
    compact?: boolean;
}) {
    return (
        <>
            {(["BASIC", "CORE", "ADVANCED", "ELITE"] as const).map((d) => (
                <button
                    key={d}
                    onClick={() => onDifficultyChange(d)}
                    className={clsx(
                        "min-h-[44px] text-[9px] font-black tracking-[0.2em] uppercase transition-all border",
                        compact ? "px-2 py-1" : "px-3 py-2",
                        difficulty === d
                            ? "border-white bg-white text-black"
                            : "border-white/70 text-white hover:border-white/50"
                    )}
                >
                    {translations.difficulty[d.toLowerCase()]}
                </button>
            ))}
        </>
    );
}

export default function ChamberLayout({
    title,
    moduleCode,
    historyModuleId,
    difficulty,
    onDifficultyChange,
    stages,
    currentStage,
    onStageChange,
    children,
    monitorContent,
    printContent,
    printSections,
    printSectionsBuilder,
    defaultLeftWidth,
    minLeftWidth,
    maxLeftWidth,
    checkStatus,
    onVerify,
    onNext,
    successRate,
    translations,
    adaptiveRecommendation,
    aiFeedback,
    isRequestingAi,
    onAiDiagnosisRequested,
    feedbackContent,
    feedbackLevel,
    feedbackAvailability,
    feedbackPolicy,
    onShowHint,
    onShowSteps,
    onShowFull,
    questNonce,
}: ChamberLayoutProps) {
    const currentLanguage = useAppStore((s) => s.currentLanguage);
    const setLanguage = useAppStore((s) => s.setLanguage);
    const history = useAppStore((s) => s.history);
    const addHistory = useAppStore((s) => s.addHistory);
    const normalizedModuleCode = normalizeModuleCode(moduleCode);
    const { t } = useLanguage();
    const common = i18n[currentLanguage].common;
    const historyToggleLabel = typeof common?.history_toggle === "string" && common.history_toggle.trim().length > 0
        ? common.history_toggle
        : (typeof common?.history_title === "string" && common.history_title.trim().length > 0 ? common.history_title : "History");

    const [historyOpen, setHistoryOpen] = useState(false);
    const [activePanel, setActivePanel] = useState<"controls" | "monitor" | "history">("controls");
    const [aiFeedbackOpen, setAiFeedbackOpen] = useState(false);
    const aiFeedbackRef = useRef<HTMLDivElement>(null);
    const prevOkRef = useRef(false);
    const stageStartRef = useRef(0);
    const hadFailureRef = useRef(false);
    const printSelectorPortalRef = useRef<HTMLDivElement>(null);
    const printHandlerRef = useRef<(() => void) | null>(null);

    const hasPrintContent = !!printContent || !!(printSections?.length) || !!printSectionsBuilder;
    const hasSectionsOrBuilder = !!(printSections?.length) || !!printSectionsBuilder;

    // Check Prerequisites — both keys and dep.moduleCode are lowercase-hyphen (see dependencies.ts)
    const prerequisites = useMemo(() => {
        const deps = MODULE_DEPENDENCIES[normalizedModuleCode] || [];
        return deps.map(dep => {
            const isCompleted = history.some(h => normalizeModuleCode(h.moduleCode) === dep.moduleCode);
            return { ...dep, isCompleted };
        });
    }, [normalizedModuleCode, history]);

    const allPrereqsMet = useMemo(() => prerequisites.every(p => p.isCompleted), [prerequisites]);
    const missingPrereqCodes = useMemo(
        () => prerequisites.filter(p => !p.isCompleted).map(p => p.moduleCode),
        [prerequisites]
    );
    const missingPrereqLabel = missingPrereqCodes.join(", ");

    const getDifficultyLabel = useCallback((value?: string) => {
        if (!value) return t("common.ai_recommendation_difficulty_unknown");
        const key = value.toLowerCase();
        const moduleLabel = translations?.difficulty?.[key];
        if (moduleLabel) return moduleLabel;
        const commonLabel = common?.difficulty?.[key];
        if (commonLabel) return commonLabel;
        return t("common.ai_recommendation_difficulty_unknown");
    }, [common, t, translations]);

    const getRecommendationReason = useCallback((reason?: string) => {
        if (!reason) return t("common.ai_recommendation_reason_unknown");
        const key = `common.ai_recommendation_reason.${reason}`;
        const translated = t(key);
        if (translated === key) return t("common.ai_recommendation_reason_unknown");
        return translated;
    }, [t]);

    const registerPrintHandler = useCallback((fn: () => void) => {
        printHandlerRef.current = fn;
    }, []);

    useEffect(() => {
        stageStartRef.current = Date.now();
        hadFailureRef.current = false;
    }, [currentStage, difficulty, questNonce]);

    useEffect(() => {
        if (checkStatus && !checkStatus.ok) {
            hadFailureRef.current = true;
        }
    }, [checkStatus]);

    useEffect(() => {
        const ok = !!checkStatus?.ok;
        if (ok && !prevOkRef.current) {
            const durationMs = Date.now() - stageStartRef.current;
            addHistory({
                id: `${normalizedModuleCode}-${currentStage}-${Date.now()}`,
                timestamp: Date.now(),
                moduleCode: normalizedModuleCode,
                moduleId: historyModuleId ?? getDefaultHistoryModuleId(normalizedModuleCode),
                stage: currentStage,
                difficulty,
                score: hadFailureRef.current ? 0 : 1,
                durationMs,
                rigor: !hadFailureRef.current,
            });
        }
        prevOkRef.current = ok;
    }, [addHistory, checkStatus, currentStage, difficulty, historyModuleId, normalizedModuleCode]);

    // Scroll AI feedback into view when it first arrives
    useEffect(() => {
        if (aiFeedback && aiFeedbackRef.current) {
            aiFeedbackRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [aiFeedback]);

    const panelLabels = {
        controls: t("common.chamber_layout.panels.controls"),
        monitor: t("common.chamber_layout.panels.monitor"),
        history: t("common.chamber_layout.panels.history"),
    };

    const moduleNavLabels: {
        ariaLabel: string;
        home: string;
        homeAria: string;
        nexus: string;
        nexusAria: string;
    } = {
        ariaLabel: t("common.module_nav.aria_label"),
        home: t("common.module_nav.home"),
        homeAria: t("common.module_nav.home_aria"),
        nexus: t("common.module_nav.nexus"),
        nexusAria: t("common.module_nav.nexus_aria"),
    };

    const actionPanel = (onVerify || onNext) ? (
        <div className="p-6 bg-white/[0.02] border border-white/10 rounded-2xl max-w-3xl mx-auto w-full space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-4">
                {onVerify && (
                    <button
                        onClick={onVerify}
                        className="min-h-[44px] px-6 py-3 border-2 border-white text-[10px] font-black tracking-[0.4em] uppercase transition-all hover:bg-white hover:text-black shadow-[0_0_15px_rgba(255,255,255,0.1)] active:scale-95"
                    >
                        {translations.check}
                    </button>
                )}
                {onNext && (
                    <button
                        onClick={onNext}
                        className="min-h-[44px] px-6 py-3 border-2 border-white/50 text-[10px] font-black tracking-[0.4em] uppercase transition-all hover:bg-white hover:text-black active:scale-95 flex items-center gap-2"
                    >
                        {translations.next}
                    </button>
                )}
            </div>

            {checkStatus && (
                <div className="text-center animate-in fade-in slide-in-from-bottom-2">
                    <div className={clsx(
                        "text-[10px] font-black tracking-[0.4em] uppercase mb-2",
                        checkStatus.ok ? "text-neon-green" : "text-orange-400"
                    )}>
                        {checkStatus.ok ? translations.correct : translations.incorrect}
                    </div>
                    {!checkStatus.ok && onAiDiagnosisRequested && (
                        <div className="text-white/70 font-black break-words max-w-lg mx-auto p-3 bg-white/[0.03] rounded border border-white/5 relative">
                            <div className="w-full flex flex-col items-center">
                                {!aiFeedback && (
                                    <div className="flex flex-col items-center gap-3">
                                        <button
                                            onClick={onAiDiagnosisRequested}
                                            disabled={isRequestingAi}
                                            className="px-4 py-2 border border-neon-purple/50 bg-neon-purple/10 text-neon-purple text-[10px] font-black tracking-widest uppercase rounded hover:bg-neon-purple/20 transition-colors disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {isRequestingAi ? (
                                                <span className="animate-pulse">{common.profile?.ai_provider?.diagnosing ?? "✨ AI Diagnosing..."}</span>
                                            ) : (
                                                <span>{common.profile?.ai_provider?.ask_button ?? "🪄 Ask AI for Explanation"}</span>
                                            )}
                                        </button>
                                        <Link
                                            href="/profile#ai-settings"
                                            className="text-[10px] font-black tracking-[0.25em] uppercase text-white/50 hover:text-white transition-colors"
                                        >
                                            {common.profile?.ai_provider?.open_settings ?? "OPEN SETTINGS & AI"}
                                        </Link>
                                    </div>
                                )}
                                {aiFeedback && (
                                    <div ref={aiFeedbackRef} className="w-full max-w-3xl text-left bg-black/40 border border-neon-purple/30 rounded-lg mt-2 shadow-[0_0_15px_rgba(var(--color-neon-purple),0.15)]">
                                        <div className="px-4 pt-4 pb-2 border-b border-neon-purple/20">
                                            <div className="flex items-center justify-between gap-4">
                                                <div className="text-[10px] uppercase font-black text-neon-purple tracking-[0.3em] flex items-center gap-2">
                                                    {common.profile?.ai_provider?.assistant_title ?? "🪄 Nexus AI Assistant"}
                                                </div>
                                                <button
                                                    onClick={() => setAiFeedbackOpen(true)}
                                                    className="px-2 py-1 border border-neon-purple/40 text-[9px] font-black tracking-[0.2em] uppercase text-neon-purple hover:bg-neon-purple/10 transition-colors"
                                                >
                                                    {common.expand_view ?? "EXPAND VIEW ⬡"}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="px-4 py-3">
                                            <div className="text-sm font-sans leading-relaxed text-white/90 break-words space-y-2">
                                                {aiFeedback!.split("\n").map((line, i) =>
                                                    line.trim() === "" ? (
                                                        <div key={i} className="h-2" />
                                                    ) : (
                                                        <div key={i}>
                                                            {renderMixedText(line, "font-sans tracking-normal whitespace-pre-wrap")}
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                        <div className="px-4 py-3 border-t border-neon-purple/20 bg-black/20">
                                            <Link
                                                href="/profile#ai-settings"
                                                className="text-[10px] font-black tracking-[0.25em] uppercase text-white/50 hover:text-white transition-colors"
                                            >
                                                {common.profile?.ai_provider?.open_settings ?? "OPEN SETTINGS & AI"}
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Layered Feedback Panel */}
            {feedbackContent && feedbackLevel && feedbackAvailability && feedbackPolicy && onShowHint && onShowSteps && onShowFull && (
                <LayeredFeedbackPanel
                    feedbackContent={feedbackContent}
                    feedbackLevel={feedbackLevel}
                    feedbackAvailability={feedbackAvailability}
                    policy={feedbackPolicy}
                    isCorrect={checkStatus?.ok === true}
                    onShowHint={onShowHint}
                    onShowSteps={onShowSteps}
                    onShowFull={onShowFull}
                    translations={{
                        view_hint: common.chamber_layout?.feedback?.view_hint ?? "VIEW HINT",
                        view_steps: common.chamber_layout?.feedback?.view_steps ?? "VIEW STEPS",
                        view_full_solution: common.chamber_layout?.feedback?.view_full_solution ?? "FULL SOLUTION",
                        hint_title: common.chamber_layout?.feedback?.hint_title ?? "HINT",
                        steps_title: common.chamber_layout?.feedback?.steps_title ?? "SOLUTION STEPS",
                        full_solution_title: common.chamber_layout?.feedback?.full_solution_title ?? "COMPLETE SOLUTION",
                        correct_answer_title: common.chamber_layout?.feedback?.correct_answer_title ?? "CORRECT ANSWER",
                        step_label: common.chamber_layout?.feedback?.step_label ?? "Step",
                        confirm_full_solution: common.chamber_layout?.feedback?.confirm_full_solution ?? "Are you sure you want to see the full solution?",
                        confirm_yes: common.chamber_layout?.feedback?.confirm_yes ?? "YES, SHOW ME",
                        confirm_cancel: common.chamber_layout?.feedback?.confirm_cancel ?? "CANCEL",
                    }}
                />
            )}
        </div>
    ) : null;

    return (
        <div className={clsx("chamber-root w-full h-screen bg-black text-white overflow-hidden flex flex-col font-mono", hasPrintContent && "has-print-content")}>
            <header className="relative p-4 border-b-2 border-white flex justify-between items-center bg-black z-30 shadow-2xl h-20">
                <nav aria-label={moduleNavLabels.ariaLabel} className="flex flex-shrink-0 items-center gap-2 z-20">
                    <Link
                        href="/"
                        aria-label={moduleNavLabels.homeAria}
                        title={moduleNavLabels.homeAria}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 border border-white bg-white px-3 py-1.5 text-black transition-all hover:bg-white/90 active:scale-95"
                    >
                        <Home className="h-4 w-4" />
                        <span className="hidden text-xs font-black uppercase tracking-[0.2em] sm:inline">{moduleNavLabels.home}</span>
                    </Link>
                    <Link
                        href="/nexus"
                        aria-label={moduleNavLabels.nexusAria}
                        title={moduleNavLabels.nexusAria}
                        className="group inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 border border-white/70 px-3 py-1.5 text-white/70 transition-all hover:border-white hover:text-white active:scale-95"
                    >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                        <span className="hidden text-xs font-black uppercase tracking-[0.2em] sm:inline">{moduleNavLabels.nexus}</span>
                    </Link>
                </nav>

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none flex flex-col items-center">
                    <ConceptIcon code={moduleCode} className="w-8 h-8 text-white mb-1" />
                    <div className="text-[10px] font-black tracking-[0.35em] uppercase text-white/60 text-nowrap">
                        {moduleCode}
                    </div>
                    <div className="text-lg font-black tracking-[0.25em] uppercase text-white shadow-neon text-nowrap">
                        {title}
                    </div>
                </div>

                <div className="flex items-center gap-4 z-10">
                    <button
                        onClick={() => setHistoryOpen((v) => !v)}
                        title={historyToggleLabel}
                        className={clsx(
                            "hidden md:inline-flex items-center justify-center min-h-[44px] min-w-[6.5rem] px-3 py-1.5 text-[10px] font-black tracking-[0.2em] uppercase whitespace-nowrap transition-all border",
                            historyOpen ? "border-white bg-white text-black" : "border-white/70 text-white hover:border-white/50"
                        )}
                    >
                        {historyToggleLabel}
                    </button>

                    {/* Print selector portal target — PrintSystem injects its dropdown here */}
                    {hasSectionsOrBuilder && (
                        <div ref={printSelectorPortalRef} className="relative hidden md:block no-print" />
                    )}

                    <button
                        onClick={() => printHandlerRef.current?.()}
                        disabled={!hasPrintContent}
                        className={clsx(
                            "inline-flex items-center justify-center min-h-[44px] px-3 py-1.5 text-[9px] font-black tracking-[0.3em] uppercase transition-all border",
                            hasPrintContent
                                ? "border-white/70 text-white hover:border-white/50"
                                : "border-white/20 text-white/30 cursor-not-allowed"
                        )}
                        title="Export as PDF / Print"
                    >
                        <Printer className="w-4 h-4" />
                    </button>

                    <div className="hidden md:flex items-center gap-1 no-print">
                        <DifficultyButtons
                            difficulty={difficulty}
                            onDifficultyChange={onDifficultyChange}
                            translations={translations}
                            compact
                        />
                    </div>

                    <div className="w-px h-4 bg-white/60 hidden md:block" />

                    <div className="flex items-center gap-2 no-print">
                        {(['DE', 'EN', 'CN'] as const).map((lang) => (
                            <button
                                key={lang}
                                onClick={() => setLanguage(lang)}
                                className={clsx(
                                    "text-[10px] font-black w-6 h-6 flex items-center justify-center rounded transition-all border",
                                    currentLanguage === lang
                                        ? "bg-white text-black border-white"
                                        : "text-white border-white/70 hover:border-white/50"
                                )}
                            >
                                {lang}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            <div className="chamber-body flex-1 flex flex-col md:flex-row overflow-hidden relative">
                {/* 桌面端：可拖动布局 */}
                <div className="chamber-desktop hidden md:flex flex-1 overflow-hidden">
                    <ResizableLayout
                        moduleCode={moduleCode}
                        defaultLeftWidth={defaultLeftWidth}
                        minLeftWidth={minLeftWidth}
                        maxLeftWidth={maxLeftWidth}
                        leftContent={
                            <main className="h-full p-6 flex flex-col gap-4 bg-black overflow-y-auto items-center">
                                <div className="w-full max-w-5xl space-y-10">
                                    <StageSelectorButtons
                                        stages={stages}
                                        currentStage={currentStage}
                                        onStageChange={onStageChange}
                                    />

                                    {/* Pathway Connection Alert */}
                                    {prerequisites.length > 0 && (
                                        <HUDAlert
                                            type={allPrereqsMet ? "success" : "warning"}
                                            title={t("common.chamber_layout.pathway_connection")}
                                            className="max-w-2xl mx-auto"
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[8px] font-mono opacity-60">
                                                    {allPrereqsMet ? t("quest.link_stable") : t("quest.prereq_required")}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {prerequisites.map((p, idx) => (
                                                    <div key={idx} className="flex items-center gap-2">
                                                        <div className={clsx(
                                                            "w-2 h-2 rounded-full",
                                                            p.isCompleted ? "bg-neon-green shadow-[0_0_5px_green]" : "bg-white/20"
                                                        )} />
                                                        <span className={clsx(
                                                            "text-[10px] font-bold tracking-widest",
                                                            p.isCompleted ? "text-white" : "text-white/40"
                                                        )}>
                                                            {p.moduleCode}
                                                        </span>
                                                    </div>
                                                ))}
                                                <div className="h-px flex-1 bg-white/10" />
                                                <div className="w-4 h-4 border border-white/20 rounded flex items-center justify-center text-[8px] font-mono">
                                                    {moduleCode}
                                                </div>
                                            </div>
                                            {!allPrereqsMet && (
                                                <p className="text-[10px] text-white/60 leading-relaxed italic mt-2">
                                                    {t("common.prereq_recommendation", { modules: missingPrereqLabel })}
                                                </p>
                                            )}
                                        </HUDAlert>
                                    )}

                                    {adaptiveRecommendation && adaptiveRecommendation.recommendedDifficulty !== difficulty && (
                                        <HUDAlert
                                            type="info"
                                            title={t("common.ai_recommendation_title")}
                                            className="mb-6 border-cyan-500/50 bg-cyan-500/5"
                                        >
                                            <div className="flex flex-col gap-1">
                                                <div className="text-[11px] font-bold text-cyan-300">
                                                    {t("common.ai_recommendation_switch_to", { difficulty: getDifficultyLabel(adaptiveRecommendation.recommendedDifficulty) })}
                                                </div>
                                                <div className="text-[9px] text-white/60">
                                                    {getRecommendationReason(adaptiveRecommendation.reason)}
                                                </div>
                                                <button
                                                    onClick={() => onDifficultyChange(adaptiveRecommendation.recommendedDifficulty as Difficulty)}
                                                    className="mt-2 self-start px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-500/50 text-cyan-300 text-[9px] font-black uppercase tracking-widest rounded"
                                                >
                                                    {t("common.ai_recommendation_apply")}
                                                </button>
                                            </div>
                                        </HUDAlert>
                                    )}

                                    {children}

                                    {actionPanel && (
                                        <div>
                                            {actionPanel}
                                        </div>
                                    )}
                                </div>
                            </main>
                        }
                        rightContent={
                            <aside className="h-full relative bg-black flex flex-col">
                                <div className="p-4 border-b border-white/10 text-[9px] uppercase tracking-[0.4em] text-white font-black flex justify-between items-center">
                                    <span>{translations.monitor_title || "SYSTEM MONITOR"}</span>
                                    <div className="flex gap-2">
                                        <div className="w-1 h-1 bg-white" />
                                        <div className="w-1 h-1 bg-white/40" />
                                    </div>
                                </div>
                                <div className="flex-1 p-6 overflow-y-auto">
                                    <div className="border-2 border-white/10 rounded-xl p-6 bg-white/[0.02] min-h-full flex flex-col gap-6">
                                        {monitorContent}
                                    </div>
                                </div>
                            </aside>
                        }
                    />
                </div>

                {/* 移动端：原有布局 */}
                <main className="chamber-mobile-main flex-1 md:hidden p-6 flex flex-col gap-4 bg-black z-10 overflow-y-auto items-center">
                    <div className="w-full max-w-5xl space-y-10">
                        <StageSelectorButtons
                            stages={stages}
                            currentStage={currentStage}
                            onStageChange={onStageChange}
                        />

                        {/* Pathway Connection Alert (Mobile) */}
                        {prerequisites.length > 0 && (
                            <HUDAlert
                                type={allPrereqsMet ? "success" : "warning"}
                                title={t("common.chamber_layout.pathway_connection")}
                                className="opacity-60"
                            >
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                    {prerequisites.map((p, idx) => (
                                        <div key={idx} className="flex items-center gap-1.5">
                                            <div className={clsx("w-1.5 h-1.5 rounded-full", p.isCompleted ? "bg-neon-green" : "bg-white/20")} />
                                            <span className={clsx("text-[9px] font-bold", p.isCompleted ? "text-white" : "text-white/40")}>
                                                {p.moduleCode}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </HUDAlert>
                        )}

                        {children}

                        {actionPanel && (
                            <div>
                                {actionPanel}
                            </div>
                        )}
                    </div>
                </main>

                <aside className="w-full md:hidden relative bg-black flex flex-col border-t border-white/10">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
                        {(["controls", "monitor", "history"] as const).map((key) => (
                            <button
                                key={key}
                                onClick={() => setActivePanel(key)}
                                className={clsx(
                                    "min-h-[44px] px-3 text-[9px] font-black tracking-[0.3em] uppercase transition-all border flex-1",
                                    activePanel === key
                                        ? "border-white bg-white text-black"
                                        : "border-white/70 text-white hover:border-white/50"
                                )}
                            >
                                {panelLabels[key]}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {activePanel === "controls" && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <DifficultyButtons
                                        difficulty={difficulty}
                                        onDifficultyChange={onDifficultyChange}
                                        translations={translations}
                                    />
                                </div>
                                {actionPanel}
                            </div>
                        )}
                        {activePanel === "monitor" && (
                            <div className="border-2 border-white/10 rounded-xl p-5 bg-white/[0.02] min-h-[200px] flex flex-col gap-6">
                                {monitorContent}
                            </div>
                        )}
                        {activePanel === "history" && (
                            <HistoryContent moduleCode={moduleCode} stages={stages} />
                        )}
                    </div>
                </aside>
            </div>

            <AnimatePresence>
                {aiFeedback && aiFeedbackOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-sm p-4 md:p-8"
                    >
                        <div className="mx-auto flex h-full w-full max-w-5xl flex-col rounded-2xl border border-neon-purple/30 bg-black shadow-[0_0_30px_rgba(var(--color-neon-purple),0.2)]">
                            <div className="flex items-center justify-between gap-4 border-b border-neon-purple/20 px-5 py-4">
                                <div className="text-[10px] uppercase font-black text-neon-purple tracking-[0.3em] flex items-center gap-2">
                                    {common.profile?.ai_provider?.assistant_title ?? "🪄 Nexus AI Assistant"}
                                </div>
                                <button
                                    onClick={() => setAiFeedbackOpen(false)}
                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition-colors"
                                    aria-label="Close AI explanation"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto px-5 py-4">
                                <div className="mx-auto w-full max-w-4xl text-sm font-sans leading-relaxed text-white/90 break-words space-y-4">
                                    {aiFeedback!.split("\n").map((line, i) =>
                                        line.trim() === "" ? (
                                            <div key={i} className="h-2" />
                                        ) : (
                                            <div key={i}>
                                                {renderMixedText(line, "font-sans tracking-normal whitespace-pre-wrap")}
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                            <div className="border-t border-neon-purple/20 bg-black/40 px-5 py-4">
                                <Link
                                    href="/profile#ai-settings"
                                    className="text-[10px] font-black tracking-[0.25em] uppercase text-white/50 hover:text-white transition-colors"
                                >
                                    {common.profile?.ai_provider?.open_settings ?? "OPEN SETTINGS & AI"}
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}
                {historyOpen && (
                    <motion.aside
                        initial={{ x: 420, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 420, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-black border-l border-white/10 z-[60] flex flex-col"
                    >
                        <div className="h-20 flex items-center justify-between px-6 border-b border-white/10">
                            <div className="text-[10px] uppercase tracking-[0.4em] text-white/60 font-black">{common.history_title}</div>
                            <button
                                onClick={() => setHistoryOpen(false)}
                                className="w-8 h-8 min-h-[44px] min-w-[44px] flex items-center justify-center border border-white/60 hover:border-white/50 transition-all"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <HistoryContent moduleCode={moduleCode} stages={stages} />
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            <CoopPanel lastCheckCorrect={checkStatus ? checkStatus.ok : null} />

            {hasPrintContent && (
                <PrintSystem
                    printContent={printContent}
                    printSections={printSections}
                    printSectionsBuilder={printSectionsBuilder}
                    title={title}
                    moduleCode={moduleCode}
                    selectorPortalRef={printSelectorPortalRef}
                    registerPrintHandler={registerPrintHandler}
                />
            )}

            {checkStatus && (
                <footer className="p-3 border-t-2 border-white bg-black text-[10px] font-black flex justify-end tracking-[0.4em] text-white/80 uppercase">
                    <span className="flex items-center gap-2">
                        <Sigma className="w-3 h-3 text-white" />
                        {checkStatus.ok ? translations.correct : translations.incorrect}
                    </span>
                </footer>
            )}
        </div>
    );
}
