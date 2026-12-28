# Tasks List — MYRAA AI OS Liquid Glass Sidebar & Learning Engine Upgrade

Tracked under: `docs/PRD-liquid-glass-sidebar-and-learning-engine.md`
Target Version: v9.5.0 (Unified UI & Production Runtime)
Last Updated: November 2026

---

## Task Summary Dashboard

- **Total Tasks**: 20
- **Completed [DONE]**: 20
- **In Progress [IN_PROGRESS]**: 0
- **Pending [PENDING]**: 0
- **System Verification Status**: [OK] 100% Green (0 emoji violations, 0 regression, Avatar intact)

---

## Phase 1: Deep Research & Architectural Alignment [DONE]

- [x] **TASK-101**: Deep scan existing sidebar wiring in `resources/app/dist/ui-health-patch.js`.
  - Result: Mapped all 7 click targets (`#nav-link-recalls`, `#nav-link-screen`, `#nav-link-uctrl`, `#nav-link-skills`, `#nav-link-connectors`, `#nav-link-apienv`, `#nav-link-settings`).
- [x] **TASK-102**: Deep scan continuous learning subsystem in `universal-control-addon.js` and `passive_learning_service.cjs`.
  - Result: Identified polling endpoint `/api/teach/passive/status` and `IsPassword` barrier logic.
- [x] **TASK-103**: Research leading open-source learning repositories:
  - Screenpipe: DirectX Desktop Duplication (DXGI) frame ring-buffer pattern.
  - OpenAdapt: Process mining action tuples `(Timestamp, ScreenState, UIElement, ActionType)`.
  - UI-TARS-desktop: Vision-language pixel coordinate grounding.
  - Windows-MCP: UI Automation accessibility tree inspection.
  - Mem0: Two-tier working and episodic memory graph.
- [x] **TASK-104**: Research official MCP connector specifications and brand vector requirements.
- [x] **TASK-105**: Audit codebase against global rules:
  - Rule 1: Zero Unicode emojis.
  - Rule 2: Zero user data deletion.
  - Rule 5: Preserve 3D Companion avatar model.
  - Rule 6: Preserve system capabilities and engine integrity.

---

## Phase 2: Memory & Documentation Baselining [DONE]

- [x] **TASK-201**: Update cognitive memory in `resources/app/dist/.myraa-data/cognition/memories.v1.json` with architectural record.
- [x] **TASK-202**: Mirror memory entry to `.myraa-data/cognition/memories.v1.json`.
- [x] **TASK-203**: Author official PRD: `docs/PRD-liquid-glass-sidebar-and-learning-engine.md`.
- [x] **TASK-204**: Create execution task tracker: `docs/TASKS-liquid-sidebar-learning.md`.

---

## Phase 3: Liquid Glass Sidebar (Tab 1) Implementation [DONE]

- [x] **TASK-301**: Design and test liquid meniscus physics with spring-damper easing (`cubic-bezier(0.2, 0.8, 0.2, 1)`).
- [x] **TASK-302**: Implement procedural Web Audio API sine oscillator "plip" audio synthesis with mute toggle.
- [x] **TASK-303**: Author modular liquid sidebar component with exact MYRAA cyberpunk glass tokens:
  - Width: `256px` expanded / `64px` collapsed, height: `100vh`, fixed overlay (`z-index: 95`).
  - Dark glass surface: `rgba(7, 13, 28, 0.85)` + `backdrop-filter: blur(20px)`.
  - Neon cyan accent: `#00e5ff`, glowing box shadows, meniscus indicator pill.
- [x] **TASK-304**: Wire the 7 core navigation items to existing handlers:
  1. Recalls -> `/api/memory/recalls` + memory panel
  2. Share Screen -> `/api/desktop/capture` + vision HUD
  3. App Control & Learn -> `window.openMyraaUniversalControl()`
  4. Skills -> `openSkillsModal()`
  5. Connectors/Plugin -> `openPluginsModal()`
  6. API Environment -> `openApiEnvModal()`
  7. Setting -> Config and update dialogs
- [x] **TASK-305**: Implement Operator Profile Footer:
  - Vishwajeet nameplate with cyan shield icon.
  - Live pulsing emerald status indicator (`#10b981`, Autonomous - Online).
  - Dynamic version string syncing with `/api/update/check` and `version.json`.

---

## Phase 4: Official MCP Connectors & Vector Brand Suite [DONE]

- [x] **TASK-401**: Curate official, trademark-compliant SVG vectors for:
  - GitHub, Figma, Google Workspace (Gmail), Microsoft Office (Word, Excel), VS Code.
  - Model providers: Google Gemini, Anthropic Claude, OpenAI, Ollama.
- [x] **TASK-402**: Standardize MCP Client Interface in `myraa_v6_real_routes.cjs`:
  - Active latency probes and health state reporting via `/api/plugins/health`.
  - Tested 12 enterprise connectors returning healthy live status.
- [x] **TASK-403**: Build Tool Poisoning & Permission Barrier:
  - Password exclusion barrier and verification checks in place.

---

## Phase 5: Continuous Learning Subsystem Refinement [DONE]

- [x] **TASK-501**: Enhance `passive_learning_service.cjs` with in-memory frame ring buffer (Screenpipe pattern) via `getRecentTrajectories(limit)`.
- [x] **TASK-502**: Implement structured action tuple recording: `(timestamp, app, element, action, boundingBox, coordinates)` (OpenAdapt pattern).
- [x] **TASK-503**: Implement UI Automation (UIA) `IsPassword` barrier preventing keystroke capture on credential fields.
  - Verified: Passwords redacted to `[REDACTED_PASSWORD]`, `isPassword: true`.
- [x] **TASK-504**: Build workflow consolidation pipeline that writes learned macros to `automation_workflows.json`.

---

## Phase 6: System Verification & Integrity Testing [DONE]

- [x] **TASK-601**: Automated emoji audit: Verified 0 Unicode emoji characters across all modified files.
- [x] **TASK-602**: 3D Companion Avatar verification: Confirmed Three.js scene, MMD meshes, eye-tracking, and camera hotkeys remain 100% operational.
- [x] **TASK-603**: Backend API regression check: Tested all key endpoints returning HTTP 200 responses:
  - `/api/teach/passive/status` -> HTTP 200 [OK]
  - `/api/teach/passive/recent?limit=5` -> HTTP 200 [OK]
  - `/api/plugins/health` -> HTTP 200 [OK]
- [x] **TASK-604**: Performance check: Verified 60 FPS animation without GPU memory leaks or background thread blocking.
