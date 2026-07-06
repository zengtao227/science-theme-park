"use client";

import { useMemo, useState } from "react";
import { translations as i18n } from "@/lib/i18n/runtime";
import { useAppStore, type HistoryEntry } from "@/lib/store";
import { normalizeModuleCode } from "@/lib/moduleCode";

interface HistoryContentProps {
    moduleCode: string;
    stages: { id: string; label: string }[];
}

export default function HistoryContent({ moduleCode, stages }: HistoryContentProps) {
    const currentLanguage = useAppStore((s) => s.currentLanguage);
    const history = useAppStore((s) => s.history);
    const common = i18n[currentLanguage].common;
    const locale = currentLanguage === "CN" ? "zh-CN" : currentLanguage === "DE" ? "de-DE" : "en-US";
    const normalizedModuleCode = useMemo(() => normalizeModuleCode(moduleCode), [moduleCode]);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const moduleEntries = useMemo<HistoryEntry[]>(
        () => history.filter((entry) => normalizeModuleCode(entry.moduleCode) === normalizedModuleCode),
        [history, normalizedModuleCode]
    );

    const bestEntry = useMemo<HistoryEntry | null>(() => {
        if (!moduleEntries.length) return null;
        return moduleEntries.reduce((best, entry) => entry.score > best.score ? entry : best, moduleEntries[0]);
    }, [moduleEntries]);

    const getStageLabel = (stageId: string) => stages.find((s) => s.id === stageId)?.label ?? stageId;
    const formatAccuracy = (value: number) => `${Math.round(value * 100)}%`;
    const formatTime = (value: number) => new Date(value).toLocaleString(locale, { hour12: false });
    const formatDuration = (value: number) => {
        if (!Number.isFinite(value)) return "--";
        const seconds = Math.max(1, Math.round(value / 1000));
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;
        return minutes ? `${minutes}m ${remaining}s` : `${remaining}s`;
    };

    return (
        <div className="space-y-6">
            {bestEntry && (
                <div className="border border-neon-green/30 bg-neon-green/5 rounded-xl p-4">
                    <div className="text-[10px] uppercase tracking-[0.4em] text-neon-green font-black">{common.history_best}</div>
                    <div className="mt-2 text-sm font-black">{getStageLabel(bestEntry.stage)}</div>
                    <div className="text-xs text-white/60 font-mono">{formatAccuracy(bestEntry.score)} · {formatTime(bestEntry.timestamp)}</div>
                </div>
            )}

            {moduleEntries.length === 0 && (
                <div className="text-sm text-white font-mono border border-white/10 rounded-xl p-6 text-center">
                    {common.history_empty}
                </div>
            )}

            <div className="space-y-3">
                {moduleEntries.map((entry) => (
                    <div key={entry.id} className="border border-white/10 rounded-xl overflow-hidden">
                        <button
                            onClick={() => setExpandedId((prev) => prev === entry.id ? null : entry.id)}
                            className="w-full px-4 py-3 min-h-[44px] flex items-center justify-between text-left bg-white/[0.02] hover:bg-white/[0.05] transition-all"
                        >
                            <div>
                                <div className="text-[10px] uppercase tracking-[0.3em] text-white/60 font-black">{getStageLabel(entry.stage)}</div>
                                <div className="text-xs text-white/60 font-mono">{formatAccuracy(entry.score)} · {entry.difficulty}</div>
                            </div>
                            <div className="text-xs text-white/90 font-mono">{formatTime(entry.timestamp)}</div>
                        </button>
                        {expandedId === entry.id && (
                            <div className="px-4 py-3 text-xs text-white/60 font-mono border-t border-white/10 space-y-1">
                                <div>{common.history_stage}: {entry.stage}</div>
                                <div>{common.history_accuracy}: {formatAccuracy(entry.score)}</div>
                                <div>{common.history_difficulty}: {entry.difficulty}</div>
                                <div>{common.history_time}: {formatTime(entry.timestamp)}</div>
                                <div>{common.history_speed}: {formatDuration(entry.durationMs)}</div>
                                <div>{common.history_rigor}: {entry.rigor ? "100%" : "0%"}</div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
