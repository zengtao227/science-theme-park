"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { createPortal } from "react-dom";
import { clsx } from "clsx";
import { useLanguage } from "@/lib/i18n/runtime";

type PrintSection = { id: string; label: string; content: React.ReactNode };

interface PrintSystemProps {
    printContent?: React.ReactNode;
    printSections?: PrintSection[];
    printSectionsBuilder?: () => PrintSection[];
    title: string;
    moduleCode: string;
    selectorPortalRef: React.RefObject<HTMLDivElement | null>;
    registerPrintHandler: (fn: () => void) => void;
}

export default function PrintSystem({
    printContent,
    printSections,
    printSectionsBuilder,
    title,
    moduleCode,
    selectorPortalRef,
    registerPrintHandler,
}: PrintSystemProps) {
    const { t } = useLanguage();
    const [printSelectorOpen, setPrintSelectorOpen] = useState(false);
    const [selectedPrintSectionIds, setSelectedPrintSectionIds] = useState<string[]>([]);
    const [lazyPrintSections, setLazyPrintSections] = useState<PrintSection[] | null>(null);
    const [portalTarget, setPortalTarget] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        setPortalTarget(selectorPortalRef.current);
    }, [selectorPortalRef]);

    const resolvedPrintSections = useMemo(
        () => printSections ?? lazyPrintSections ?? [],
        [lazyPrintSections, printSections]
    );
    const hasPrintSections = resolvedPrintSections.length > 0;
    const hasSectionsOrBuilder = !!(printSections?.length) || !!printSectionsBuilder;

    const selectedPrintSections = useMemo(() => {
        if (!hasPrintSections) return [];
        return resolvedPrintSections.filter((section) => selectedPrintSectionIds.includes(section.id));
    }, [hasPrintSections, resolvedPrintSections, selectedPrintSectionIds]);

    const printLabels = {
        selector: t("common.chamber_layout.print.selector"),
        all: t("common.chamber_layout.print.all"),
        clear: t("common.chamber_layout.print.clear"),
        selected: t("common.chamber_layout.print.selected"),
    };

    useEffect(() => {
        if (!hasPrintSections) {
            setSelectedPrintSectionIds([]);
            return;
        }
        setSelectedPrintSectionIds((prev) => {
            if (prev.length > 0) return prev.filter((id) => resolvedPrintSections.some((s) => s.id === id));
            return resolvedPrintSections.map((s) => s.id);
        });
    }, [hasPrintSections, resolvedPrintSections]);

    const ensurePrintSectionsLoaded = useCallback(() => {
        if (printSections) return printSections;
        if (lazyPrintSections) return lazyPrintSections;
        if (!printSectionsBuilder) return [];
        const built = printSectionsBuilder();
        setLazyPrintSections(built);
        return built;
    }, [lazyPrintSections, printSections, printSectionsBuilder]);

    const togglePrintSection = useCallback((sectionId: string) => {
        setSelectedPrintSectionIds((prev) =>
            prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId]
        );
    }, []);

    const handlePrintSelectorToggle = useCallback(() => {
        if (!printSelectorOpen) {
            const sections = ensurePrintSectionsLoaded();
            if (!selectedPrintSectionIds.length && sections.length) {
                setSelectedPrintSectionIds(sections.map((s) => s.id));
            }
        }
        setPrintSelectorOpen((prev) => !prev);
    }, [ensurePrintSectionsLoaded, printSelectorOpen, selectedPrintSectionIds.length]);

    const handlePrint = useCallback(() => {
        const sections = ensurePrintSectionsLoaded();
        const nextSelectedIds = selectedPrintSectionIds.length
            ? selectedPrintSectionIds.filter((id) => sections.some((s) => s.id === id))
            : sections.map((s) => s.id);
        if (!printContent && sections.length > 0 && nextSelectedIds.length === 0) return;
        flushSync(() => {
            if (sections.length > 0) setSelectedPrintSectionIds(nextSelectedIds);
        });
        window.print();
    }, [ensurePrintSectionsLoaded, printContent, selectedPrintSectionIds]);

    useEffect(() => {
        registerPrintHandler(handlePrint);
    }, [handlePrint, registerPrintHandler]);

    const selectorUI = hasSectionsOrBuilder ? (
        <>
            <button
                onClick={handlePrintSelectorToggle}
                className={clsx(
                    "inline-flex items-center justify-center min-h-[44px] px-3 py-1.5 text-[9px] font-black tracking-[0.2em] uppercase transition-all border",
                    printSelectorOpen ? "border-white bg-white text-black" : "border-white/70 text-white hover:border-white/50"
                )}
                title={printLabels.selector}
            >
                {printLabels.selector}
            </button>
            {printSelectorOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 border border-white/20 bg-black/95 backdrop-blur z-[70] p-3 space-y-3 shadow-2xl">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] uppercase tracking-[0.2em] text-white/70 font-black">
                            {printLabels.selected}: {selectedPrintSections.length}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setSelectedPrintSectionIds(resolvedPrintSections.map((s) => s.id))}
                                className="min-h-[32px] px-2 border border-white/50 text-[9px] font-black tracking-[0.2em] uppercase hover:border-white/80"
                            >
                                {printLabels.all}
                            </button>
                            <button
                                onClick={() => setSelectedPrintSectionIds([])}
                                className="min-h-[32px] px-2 border border-white/30 text-[9px] font-black tracking-[0.2em] uppercase hover:border-white/60"
                            >
                                {printLabels.clear}
                            </button>
                        </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        {resolvedPrintSections.map((section) => {
                            const selected = selectedPrintSectionIds.includes(section.id);
                            return (
                                <button
                                    key={section.id}
                                    onClick={() => togglePrintSection(section.id)}
                                    className={clsx(
                                        "w-full min-h-[36px] px-3 border text-left text-[10px] font-black tracking-[0.15em] uppercase transition-all",
                                        selected ? "border-white bg-white/10 text-white" : "border-white/25 text-white/70 hover:border-white/50"
                                    )}
                                >
                                    {section.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    ) : null;

    return (
        <>
            {portalTarget && selectorUI && createPortal(selectorUI, portalTarget)}

            {/* Only visible during print */}
            <div className="hidden print:block mb-10 border-b-4 border-black pb-6 text-black">
                <div className="text-4xl font-black uppercase tracking-tighter leading-none mb-2">{title}</div>
                <div className="text-xs font-mono opacity-70">{moduleCode}</div>
            </div>

            <div className="print-questlist-wrapper hidden">
                {printContent}
                {hasPrintSections && selectedPrintSections.map((section) => (
                    <section key={section.id} className="print-section">
                        {section.content}
                    </section>
                ))}
            </div>

            <style jsx global>{`
                @media print {
                    header, footer, nav, button, .no-print, [role="button"], .fixed, .absolute, aside, .hud-overlay {
                        display: none !important;
                    }
                    html, body {
                        background: white !important;
                        color: black !important;
                    }
                    .chamber-root {
                        display: block !important;
                        height: auto !important;
                        min-height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        color: black !important;
                    }
                    .chamber-body,
                    .chamber-desktop,
                    .chamber-mobile-main {
                        height: auto !important;
                        min-height: auto !important;
                        overflow: visible !important;
                        display: block !important;
                    }
                    main, .print-content {
                        display: block !important;
                        position: static !important;
                        width: 100% !important;
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        color: black !important;
                        padding: 2rem !important;
                    }
                    .print-questlist-wrapper {
                        display: none !important;
                        padding: 1rem 2rem 2rem !important;
                        color: black !important;
                        background: white !important;
                    }
                    .print-section {
                        break-after: page;
                        page-break-after: always;
                    }
                    .print-section:last-child {
                        break-after: auto;
                        page-break-after: auto;
                    }
                    .has-print-content .chamber-body {
                        display: none !important;
                    }
                    .has-print-content .print-questlist-wrapper {
                        display: block !important;
                    }
                    .katex {
                        font-size: 1.4em !important;
                        color: black !important;
                    }
                    * {
                        box-shadow: none !important;
                        text-shadow: none !important;
                        background: transparent !important;
                        border-color: black !important;
                    }
                    input {
                        border: 1px solid black !important;
                        background: white !important;
                    }
                }
            `}</style>
        </>
    );
}
