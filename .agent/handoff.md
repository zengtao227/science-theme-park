# Handoff — science-theme-park 全面代码审查改进计划

## Completed（2026-07-05 性能审查批次）

- ✅ 审查项1 — audit-rendering.sh 加 ripgrep 硬检查（此前静默假通过），本机已装 rg 15.1.0，commit `240130cb`
- ✅ 审查项2 — i18n hooks memo 化（t 用 useCallback[currentLanguage]，useNamespace/useHomeLanguage 同步处理），修复了原失败的 translation-performance 测试，commit `240130cb`
- ✅ 审查项6 — setNonce deps 修复 + 一次性脚本移出 lint（0 errors）+ 根目录杂物清理 + @next/bundle-analyzer（ANALYZE=true npm run build），commit `240130cb`
- ✅ 审查项4 — 28 个页面 three.js canvas 改 next/dynamic({ssr:false})，每页首屏省约 880KB；含 gm2-02 相对路径漏网补漏，commit `2f35c2c7`
- ✅ 审查项3 — i18n 按学科注册表拆分：新 runtime.ts（registry+hooks）+ 4 学科入口，147 处 import 重写，quest 命名空间 math→common，删除 math.ts 中 gp3_03/gp2_02/sc3_04 陈旧重复块（SSR worker 模块缓存下会导致顺序依赖崩溃），freeTextLocale 版本感知缓存。首屏 3636KB → 1565-1959KB（-46%~-57%），commit `ec11db55`

### 关键经验
- 构建验证不能用 `npm run build | tail`（管道吃掉退出码），要 `; echo EXIT=$?`
- i18n 顶层命名空间审计用 node --experimental-strip-types 加载真对象看 Object.keys，正则解析不可靠
- 新页面/组件必须 import 对应学科入口（@/lib/i18n/math 等）或 runtime（共享组件），禁止再 import @/lib/i18n 全量 barrel

---

## Next Steps（全部完成）

- ✅ 审查项5 — ChamberLayout 拆分（1045行 → 694行）：
  - PrintSystem（258行，next/dynamic ssr:false，portal注入header selector），commit `bdd07eaa`
  - HistoryContent（86行，owns expandedId，desktop drawer + mobile tab 共享），commit `bdd07eaa`
  - QuestActionPanel（175行，纯JSX展示层抽离；aiFeedbackOpen state/ref/fullscreen modal 仍留在 ChamberLayout，避免打破桌面/mobile main/mobile controls-tab 三处重复渲染共享同一闭包的既有行为），commit TBD
  - 浏览器实测（Comet extension）：print selector portal 渲染正常、分区切换正常；history 抽屉 DOM/状态正确（动画在自动化 tab 里因 rAF 节流卡住，属测试环境artifact，非重构引入的 bug，该 motion 代码本次未改动）；mobile tab 栏（STEUERUNG/BESCHREIBUNG/VERLAUF）DOM 结构确认正确。

## 遗留小项（非阻塞）
- 11 个 tsc error 在测试文件（NODE_ENV 只读赋值、mock 类型），不影响构建
- 525 个 lint warning（几乎全是未使用变量），建议分批清
- three.js 仍有两份相同的 861KB lazy chunk（0e12d9b/9b24d0bc），懒加载后影响小；深究需 ANALYZE=true 看入口

---

## 更早批次记录

- ✅ SSRF 修复：Codex 用白名单方案重写 `isAllowedBaseUrl()`（`normalizeBaseUrl` + `ALLOWED_BASE_URLS` Set + `redirect:'manual'` + 30s timeout），commit `640025b3`
- ✅ AI 路由限速：在 `src/app/api/ai/feedback/route.ts` 加入内存限速器（20 req/min per IP），commit `08747709`
- ✅ Step 1 — ChamberLayout 4处 AI 硬编码字符串改为 i18n（en/de/cn），commit `44d83eb5`
- ✅ Step 3 — completeStage 提取进 useQuestManager.verify()，67个文件移除 useEffect，commit `fc04a523`
- ✅ Step 6 — useNamespace helper 添加到 i18n/index.ts，26个文件的 useMemo 翻译块替换，commit `8d247620`
- ✅ Step 4 — chamberLayoutProps bundle 在 useQuestManager 返回，95个页面改为 `{...chamberLayoutProps}` spread，commit `f8258555`
- ✅ Opus review 修复 — commit `e5e5d3cc`：
  - 移除 13 个页面的重复 completeStage useEffect（已被 useQuestManager.verify() 内化）
  - 修复 12 个页面的 moduleCode 格式（uppercase-dot → lowercase-hyphen）
  - 修复 sc1-06 的 key 错字（'sc1_06' → 'sc1-06'）
  - 修复 sm2-09 的无条件 completeStage（按题目导航就触发）
  - chamberLayoutProps 包裹 useMemo + onStageChange 提取为 useCallback
  - useLanguage/useNamespace 改用 store selector，避免全量订阅
- ✅ Step 2 — gp2-03/ModuleContainer.tsx 加注释说明相对容差例外，commit `4e1af0c4`

---

## Current State

两个高优先级安全问题已修复并推送 GitHub（main 分支）。
接下来是结构修复 + 代码简化，按以下顺序执行。

---

## Next Steps

### Step 1 — i18n Bug：ChamberLayout 硬编码英文字符串（小，1文件）

**文件**：`src/components/layout/ChamberLayout.tsx`  
**问题**：4处 AI 按钮标签硬编码英文（`"✨ AI Diagnosing..."` 等），从未经过 `t()`，德语用户看到英文  
**做法**：
1. 在 `src/lib/i18n.ts` 找到合适位置，添加对应 key（如 `chamber.ai_diagnosing`）的 de/en/zh 翻译
2. 在 ChamberLayout 中用 `t("chamber.ai_diagnosing")` 替换硬编码字符串  
**验证**：`npm run lint && npx tsc --noEmit`

---

### Step 2 — AGENTS.md 违规：gp2-03 迁移到 useQuestManager ⛔ BLOCKED

**结论**：无法安全迁移，记录为接受的架构例外。

**分析**：
- `useQuestManager.verify()` 使用**绝对容差**：`|student - expected| <= tolerance`
- `gp2-03/QuestValidator` 使用**相对容差**：`|student - expected| / expected <= 0.02`
- 对于 100 kPa 的答案，绝对容差 0.02 → 允许范围 ±0.02（极端严格）；相对容差 2% → 允许范围 ±2（物理正确）
- 若强制迁移，Gas Law 模块所有大数值题目的答案验证将全部失败
- 修复此问题需要给 `useQuestManager` 增加 per-quest 相对容差支持（影响所有 97 个模块，风险过高）

**已接受例外**：gp2-03 保留自定义 QuestValidator（相对容差），属于物理模块的合理差异。  
**✅ 已完成**：注释已加入 gp2-03/ModuleContainer.tsx:164，commit `4e1af0c4`。

---

### Step 3 — completeStage useEffect 提取（大，~80个文件）

**问题**：每个页面文件都重复写了同一个 `useEffect(() => { if(stageComplete) completeStage() }, [stageComplete])`  
**做法**：
1. 在 `useQuestManager` 中内化这个 effect（读 useQuestManager.ts 确认接缝）
2. 批量移除所有页面文件的重复 useEffect（先做10个验证，再全量）  
**验证**：`npm run test && scripts/audit-rendering.sh`，人工抽查3个模块

---

### Step 4 — layoutProps 对象提取（大，~97个文件）

**问题**：每个页面把 ~12 个 props 逐一从 hook 透传给 `<ChamberLayout>`  
**做法**：
1. 让 `useQuestManager` 返回一个 `chamberLayoutProps` 对象
2. 每个页面改为 `<ChamberLayout {...chamberLayoutProps} />`（97文件机械替换）  
**验证**：`npm run build`（能 build 通过即可）

---

### Step 5 — SlotInputs 组件提取（大，~87个文件）⛔ DEFERRED

**结论**：暂缓，slot 渲染模式差异太大，无法安全批量提取。

**分析**：
- 86个文件有 `slots.map()` 但至少5种不同的容器/样式模式（sp3/gb1 的 neon 样式、sc1/gm1 的 InlineMath label、sb1/sp2 的 plain label 等）
- 26个文件有 `onKeyDown Enter→verify` 逻辑，其余没有（静默回退）
- 部分文件有 `disabled={lastCheck?.ok}`，部分没有
- 提取通用 `<SlotInputs>` 需要大量 variant props，违反"最简方案"原则
- 验证需要浏览器渲染测试（CLAUDE.md 要求），当前环境无法执行

**待处理**：只在有充分浏览器测试环境时再做，或让 Opus review 给出具体提取方案。

---

### ~~Step 6~~ ✅ DONE — useNamespace 已完成

已完成。26个文件替换。5个文件例外：sm1-04（useMemo内有 `.replace()`），gp1-0[1-4]（用 `gp1_0x_prompts` 子命名空间模式）。

---

### Step 7 — ChamberLayout 拆分（架构）⛔ DEFERRED

**结论**：暂缓，需要浏览器渲染验证（动画、modal、键盘交互），当前环境无法执行。

**分析**：
- `<AiFeedbackPanel>` 内容在 ChamberLayout 出现两次（inline card + fullscreen modal）
- 提取需要 threading: `aiFeedbackRef`、`aiFeedbackOpen`/`setAiFeedbackOpen`、`isRequestingAi`、`renderMixedText` 等状态
- historyPanel const 已是局部 JSX 变量，提取为组件需要传入 9+ props
- print section 状态最复杂，涉及 lazy loading + print API
- 验证需要实际打开3+个模块确认渲染正常（CLAUDE.md 要求）

**待处理**：在有浏览器测试环境时执行。建议先提取 `<AiFeedbackModal>` (≈45行) 作为最小安全步骤。

---

### Step 8 — useQuestManager 拆分（架构）✅ COMPLETED

**完成日期**：2026-06-27

**完成内容**：
- Task 0：8个 characterization tests（C1–C8）锁定行为契约，commit `64cae9a8`
- Task 1：`parseNumberLike` + `normalizeAnswer` 提取至 `lib/quest/answerMatching.ts`，commit `e012e3af`（含 useAiFeedback）
- Task 2：`useAiFeedback` 子 hook 提取，commit `e012e3af`
- Task 3：`useStageProgress` 子 hook 提取（`recordAttempt` 原子写），commit `4e48f876`
- Task 4：`useQuestNonce` 子 hook 提取（C8 通过，nonce 时序契约保留），commit `5c77bc98`

**最终状态**：440 tests pass（32 suites），已推送 GitHub。34个返回字段向后兼容，105个消费页面零改动。

---

## Key Decisions

- **SSRF 用白名单而非黑名单**：Codex 的方案（allowlist）比 DNS 解析的黑名单更强，不会有 DNS 重绑定漏洞
- **Steps 3-8 的批量修改**：每步先做10个文件验证，再全量；务必在每个 Step 之间运行 `scripts/audit-rendering.sh`
- **不做 Step 7/8 除非 Steps 1-6 全部通过**：架构拆分风险最高，放在最后

---

## Validation Commands

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
npm run validate:translations
scripts/audit-rendering.sh
```
