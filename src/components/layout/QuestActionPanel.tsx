"use client";

import Link from "next/link";
import { clsx } from "clsx";
import LayeredFeedbackPanel from "@/components/feedback/LayeredFeedbackPanel";
import type { FeedbackLevel, FeedbackContent, FeedbackPolicy } from "@/hooks/useQuestManager";
import { renderMixedText } from "@/lib/latex-utils";

interface QuestActionPanelProps {
    onVerify?: () => void;
    onNext?: () => void;
    translations: { check: string; next: string; correct: string; incorrect: string };
    checkStatus?: { ok: boolean; correct: string } | null;
    onAiDiagnosisRequested?: () => void;
    isRequestingAi?: boolean;
    aiFeedback?: string | null;
    aiFeedbackRef: React.RefObject<HTMLDivElement | null>;
    onExpandAiFeedback: () => void;
    common: Record<string, any>;
    feedbackContent?: FeedbackContent;
    feedbackLevel?: FeedbackLevel;
    feedbackAvailability?: { canShowHint: boolean; canShowSteps: boolean; canShowFull: boolean };
    feedbackPolicy?: FeedbackPolicy;
    onShowHint?: () => void;
    onShowSteps?: () => void;
    onShowFull?: () => void;
}

export default function QuestActionPanel({
    onVerify,
    onNext,
    translations,
    checkStatus,
    onAiDiagnosisRequested,
    isRequestingAi,
    aiFeedback,
    aiFeedbackRef,
    onExpandAiFeedback,
    common,
    feedbackContent,
    feedbackLevel,
    feedbackAvailability,
    feedbackPolicy,
    onShowHint,
    onShowSteps,
    onShowFull,
}: QuestActionPanelProps) {
    if (!onVerify && !onNext) return null;

    return (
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
                                                    onClick={onExpandAiFeedback}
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
    );
}
