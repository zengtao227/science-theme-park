# Codex Collaboration Rules

## Command Review First
- Even when the user provides ready-to-run commands, review each command/script before execution.
- If any command is risky, brittle, unclear, or likely to cause side effects, do not run it directly.
- Explain the issue and provide a safer equivalent command/script.

## Execute Only After Agreement
- Start execution only after the proposed approach and the user's intent are aligned.
- If there is any mismatch, pause and clarify first.

## Safety Baseline
- Prefer minimal, reversible edits.
- Avoid destructive actions unless explicitly requested.
- Validate changes with project checks before commit.
- After any code changes, push to GitHub.

## Rendering Hard Rules
- Rule 1: `promptLatex` must be rendered via `renderMixedText`, and new modules must not use `\text{${t(...)}}` wrappers. Use `t(...)` directly for prompt text.
- Rule 2: `expressionLatex` / `targetLatex` / `correctLatex` must be rendered via `<InlineMath math={...} />`, and source strings must use double backslashes.
- Rule 3: Run `scripts/audit-rendering.sh` before merge; any hit outside the `sc2-01` exemption must be fixed before push.

## Bugfix Workflow Rules
- **No Bugfix Specs**: When the user provides a direct fix plan with root cause analysis and specific implementation steps, execute it immediately without creating bugfix spec files (`.kiro/specs/*/bugfix.md`, `design.md`, `tasks.md`).
- **Direct Execution**: Follow the user's fix plan exactly as provided, make the changes, validate with audit scripts, and push to GitHub.
- **When to Use Specs**: Only create bugfix specs when the user explicitly requests a formal spec workflow, or when the issue requires investigation and no fix plan is provided.

## Proactive Issue Detection
- **After Every Fix**: When you complete any bugfix or code change, automatically search ALL modules for similar issues using the same pattern.
- **Search Scope**: Check all relevant files across the entire codebase (e.g., all `src/app/chamber/*/page.tsx` files, all Canvas components in `src/components/chamber/*/`).
- **Report Format**: Present findings with:
  1. List of affected modules/files
  2. Specific locations and hardcoded content found
  3. Proposed fix plan following the same pattern as the original fix
- **Wait for Approval**: DO NOT implement any fixes automatically. Report findings and wait for explicit user approval before proceeding.
- **Batch Fixes**: When multiple similar issues are found, propose fixing them all in a single batch operation for efficiency.

---

## 严格变更控制协议（MUST FOLLOW）

> 迁移自全局 `~/.codex/AGENTS.md`（2026-09-14），因为本节只对本项目生效，不该占用每个 Codex 会话的全局预算。

1. **禁止未经明确指令修改任何文件**（包括"看起来正确的修复"、"顺手优化"、"消除 warning"）
2. **禁止跨文件扩散修改**：任务只说 A 文件，就只改 A 文件，不因引用链去改 B
3. **修改前必须显式列出**：修改文件 / 原因 / 影响范围，等确认后再动手
4. **受保护核心层**（必须二次确认才能修改）：
   - `src/components/ui/AchievementVault.tsx`
   - `src/lib/i18n/index.ts`、`src/lib/i18n/home-i18n.ts`
   - `src/app/layout.tsx`、`src/app/page.tsx`
   - `src/lib/store.ts`
5. **当前阶段禁止**：架构重构 / 性能优化 / 推测性修复；只允许明确授权的 bug fix 和验证工作

### 架构合约（HARD RULES）

| 规则 | 内容 |
|------|------|
| i18n 首页 | homepage-scope 文件只能用 `@/lib/i18n/home-i18n` → `useHomeLanguage()`，禁止 import `@/lib/i18n` 桶 |
| i18n chamber | chamber 页面可以用 `@/lib/i18n/index.ts` |
| Three.js 隔离 | Three.js / @react-three 只能出现在 `src/app/chamber/` 和 `src/components/chamber/`，且必须用 `next/dynamic({ ssr: false })` 加载 |
| Bundle 基线 | 首页 First Load JS ≤ 316 kB gz（基线 275 kB，+15% 容忍）|

完整规则：项目内 `docs/ARCHITECTURE_CONTRACT.md`

### 反回归检测门（运行时机）

```bash
# 本地 pre-commit（首次激活）
git config core.hooksPath .husky

# 手动跑架构检查（全量扫描 src/）
node scripts/architecture-check.mjs

# 手动跑 bundle 检查（需先 build）
npm run build && node scripts/bundle-check.mjs

# 绕过锁定文件（需明确授权）
LOCK_OVERRIDE=1 git commit -m "..."
```

CI 在每个 PR 自动触发：`.github/workflows/anti-regression.yml`
