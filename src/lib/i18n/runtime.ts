/**
 * i18n Runtime — registry-based translation store.
 *
 * Holds only `common` translations statically. Subject data (math/physics/
 * chemistry/biology) is registered at module-load time by the per-subject
 * entries (./math, ./physics, ./chemistry, ./biology), so a page's bundle
 * carries just its own subject instead of all four.
 *
 * Shared components (ChamberLayout, toasts, …) must import from HERE, never
 * from the legacy full barrel (./index), or they drag every subject's data
 * back into every page chunk.
 */

import { useCallback, useMemo } from "react";
import { useAppStore } from "@/lib/store";

import { enCommon } from "./en/common";
import { cnCommon } from "./cn/common";
import { deCommon } from "./de/common";

export type { Language, Translations, AllTranslations } from "./types";
export type { Language as LanguageType } from "./types";

type LangData = Record<string, any>;

/**
 * Mutable translation registry, seeded with common. `translations` keeps the
 * name the rest of the codebase already uses for direct lookups.
 */
export const translations: Record<string, LangData> = {
  EN: { ...enCommon, common: { ...(enCommon as LangData).common } },
  CN: { ...cnCommon, common: { ...(cnCommon as LangData).common } },
  DE: { ...deCommon, common: { ...(deCommon as LangData).common } },
};

/**
 * Bumped on every registerSubject so caches derived from the registry
 * (e.g. freeTextLocale's map cache) can detect new data.
 */
export let registryVersion = 0;

/**
 * Merge one subject's namespaces into the registry.
 * Mirrors the legacy index.ts semantics: subject namespaces win top-level
 * collisions against common, but common's own `common.*` base keys win
 * against a subject's `common` contribution (legacy merge order ended with
 * enCommon), while `labels`/`achievements` merge cumulatively.
 */
export function registerSubject(subject: { EN: LangData; CN: LangData; DE: LangData }): void {
  for (const lang of ["EN", "CN", "DE"] as const) {
    const target = translations[lang];
    const data = subject[lang];
    for (const [ns, value] of Object.entries(data)) {
      if (ns !== "common") {
        target[ns] = value;
        continue;
      }
      const subjCommon = value as LangData;
      target.common = {
        ...subjCommon,
        ...target.common,
        labels: { ...(subjCommon.labels || {}), ...(target.common.labels || {}) },
        achievements: { ...(subjCommon.achievements || {}), ...(target.common.achievements || {}) },
      };
    }
  }
  registryVersion++;
}

/**
 * Hook to access language functionality.
 * @returns Object with translation function, current language, and language setter
 */
export function useLanguage() {
  const currentLanguage = useAppStore((s) => s.currentLanguage);
  const setLanguage = useAppStore((s) => s.setLanguage);
  // useCallback: 全库有 200+ 处 useMemo/useCallback 以 [t] 为依赖，
  // t 若每次 render 重建，这些 memo 全部失效。
  const t = useCallback((path: string, params?: Record<string, string | number>): any => {
    const segments = path.split(".");

    // SSR 安全: 确保 currentLanguage 有效，默认使用 EN
    const safeLang = (currentLanguage && currentLanguage in translations)
      ? currentLanguage
      : "EN";

    let node: unknown = translations[safeLang];

    for (const segment of segments) {
      if (!node || typeof node !== "object") {
        return path;
      }
      const record = node as Record<string, unknown>;
      if (!(segment in record)) {
        return path;
      }
      node = record[segment];
    }

    if (typeof node === "string") {
      let val = node;
      if (params) {
        const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        Object.entries(params).forEach(([key, value]) => {
          const safeKey = escapeRegex(key);
          const normalizedValue = String(value);
          val = val.replace(new RegExp(`\\{${safeKey}\\}`, "g"), normalizedValue);
          val = val.replace(new RegExp(`\\$\\{${safeKey}\\}`, "g"), normalizedValue);
        });
      }
      return val;
    }
    return node ?? path;
  }, [currentLanguage]);

  return { t, currentLanguage, setLanguage };
}

/**
 * Returns the translation sub-tree for a given namespace (e.g. "sm1_01").
 */
export function useNamespace(namespace: string): Record<string, any> {
  const currentLanguage = useAppStore((s) => s.currentLanguage);
  // useMemo: namespace 缺失时 `?? {}` 每次 render 返回新对象，
  // 会导致以返回值为依赖的下游 memo 失效。
  return useMemo(() => {
    const safeLang = (currentLanguage && currentLanguage in translations) ? currentLanguage : "EN";
    return ((translations[safeLang] as Record<string, any>)[namespace]) ?? {};
  }, [currentLanguage, namespace]);
}

/**
 * Get translations for a specific language
 * @param lang - Language code (optional, defaults to current language)
 */
export function getTranslations(lang?: string) {
  const currentLang = lang || useAppStore.getState().currentLanguage;
  return translations[currentLang] || translations.EN;
}

/**
 * Type definition for translation consumers
 */
export type TranslationKeys = typeof translations.EN;
