# PRD — MYRAA AI OS Liquid Glass Sidebar & Autonomous Learning Engine

Document Status: APPROVED
Target Version: v9.5.0 (Unified UI & Production Runtime)
Author: Vishwajeet & Open Source Community
Date: November 2026

---

## 1. Executive Summary & Vision

MYRAA AI OS requires an executive-tier, hyper-responsive navigation interface (Tab 1: Liquid Glass Sidebar) and a continuous desktop observation and learning subsystem. This upgrade bridges raw desktop perception and agentic execution into a cohesive, fluid glassmorphic visual presence without compromising existing services or altering the 3D companion character.

---

## 2. Non-Negotiable System Guardrails & Rules

All design, code, and architectural executions must strictly adhere to the following project mandates:

1. **NEVER USE EMOJIS (Rule 1)**:
   - Strictly zero Unicode emoji characters (U+1F000+) across all UI components, HTML, JS, CSS, console logs, toasts, and responses.
   - All visual states must use approved SVG icons or ASCII markers (`[OK]`, `[X]`, `[!]`, `[*]`, `[-]`, `[>]`, `[+]`).
2. **NEVER DELETE USER DATA (Rule 2)**:
   - All filesystem, memory, and database actions are additive or read-only. No destructive operations on user directories.
3. **PRESERVE 3D COMPANION / GIRL AVATAR (Rule 5)**:
   - The 3D avatar character model, Three.js scene, MMD meshes, materials, textures, shaders, and lighting parameters must remain 100% active, visible, and unmodified.
   - Character eye-tracking (`EYES AUTO`), camera control hotkeys (`WASD`, `Q/E`, views 1-4), and character shine settings must remain intact without obstruction.
4. **PRESERVE SYSTEM CAPABILITIES & ENGINE INTEGRITY (Rule 6)**:
   - Zero regression across all 8 core services: Gemini Live voice loop, desktop screen vision, universal app control, memory recalls, cognitive skills fleet, MCP connectors, coding orchestrator, and Word engine.
   - All frontend navigation must function as non-destructive overlays wired directly to existing API routes.
5. **BRAND INTEGRITY**:
   - Palette: Deep space obsidian `#050814`, translucent glass slate `rgba(7, 13, 28, 0.85)`, neon cyan `#00e5ff` (with glow `rgba(0, 229, 255, 0.35)`), and electric blue accent `#2563eb`.

---

## 3. Tab 1 Specification: Liquid Glass Sidebar

### 3.1 Visual & Spatial Layout
- **Dimensions**: Fixed width `256px`, height `100vh`, fixed overlay pinned to the left edge (`z-index: 40`).
- **Surface Material**:
  - `background: rgba(7, 13, 28, 0.85)`
  - `-webkit-backdrop-filter: blur(20px) saturate(1.2)`
  - `box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7), 0 0 30px rgba(0, 229, 255, 0.08)`
  - `border-right: 1px solid rgba(0, 229, 255, 0.2)`

### 3.2 Header & Brand Presence
- **Avatar Badge**: Square `36x36px` rounded container with gradient `linear-gradient(135deg, #00e5ff, #1d4ed8)`, bold letter `M`, glowing shadow `0 0 16px rgba(0, 229, 255, 0.45)`.
- **Title**: `MYRAA AI OS` (bold Rajdhani / uppercase sans, `#ffffff`).
- **Version Badge**: Dynamic version string `#sidebar-version-badge` reading dynamically from `/api/update/check` or `version.json` (displays `v9.3.1`).
- **Audio Feedback Toggle**: Subtle icon button to toggle procedural Web Audio sound on/off.

### 3.3 Core Navigation Tabs (The 7 Pillars)
Each navigation item represents an essential OS subsystem:

1. **Recalls (`#nav-link-recalls`)**:
   - Icon: Cylinder database stack (`lucide-react` Database).
   - Action: Opens the memory and episodic recollection database.
2. **Share Screen (`#nav-link-screen`)**:
   - Icon: Monitor display (`lucide-react` Monitor).
   - Action: Toggles continuous desktop screen vision and display capture.
3. **App Control & Learn (`#nav-link-uctrl`)**:
   - Icon: Lightning bolt / Zap (`lucide-react` Zap).
   - Action: Launches the Universal Control and Continuous Learning modal (`window.openMyraaUniversalControl()`).
4. **Skills (`#nav-link-skills`)**:
   - Icon: Five-point star (`lucide-react` Star).
   - Action: Opens the Cognitive Skills Fleet modal (`openSkillsModal()`).
5. **Connectors/Plugin (`#nav-link-connectors`)**:
   - Icon: Code brackets / Terminal (`lucide-react` Code2).
   - Action: Opens the Enterprise Connectors and MCP Plugin Hub (`openPluginsModal()`).
6. **API Environment (`#nav-link-apienv`)**:
   - Icon: Multi-server rack (`lucide-react` Server).
   - Action: Opens the Multi-Model API Switcher (`openApiEnvModal()`).
7. **Setting (`#nav-link-settings`)**:
   - Icon: Gear cog (`lucide-react` Settings).
   - Action: Launches system preferences, wake-word sensitivity, and audio parameters.

### 3.4 Dynamic Liquid Meniscus Indicator
- An absolute background pill positioned behind the active and hovered navigation item.
- Animates along the vertical axis using spring-damper physics (`stiffness: 350`, `damping: 28`).
- Features a glowing `4px` cyan meniscus teardrop on its left rim with `box-shadow: 0 0 14px #00e5ff`.
- When switching between tabs, the pill stretches vertically toward the destination target before snapping into its final resting boundary.

### 3.5 Procedural Audio Feedback ("Plip")
- Uses the native browser Web Audio API `AudioContext` with zero external audio assets.
- Procedural sine wave oscillator ramping from `440Hz` to `1200Hz` over `70ms` with exponential gain decay.
- Audio toggle in the sidebar header allows the user to mute sound feedback at will.

### 3.6 Operator Footer Card
- Fixed card at the bottom of the sidebar.
- Avatar: Shield icon inside a circular cyan glow badge with a live pulsing emerald status indicator dot (`#10b981`).
- Text:
  - Line 1: **Vishwajeet** (`#ffffff`, font-weight 700).
  - Line 2: **Autonomous • Online** (`#38bdf8`, monospace, font-weight 600).
- Action: Clicking opens the system update and diagnostic panel.

---

## 4. Continuous Learning Engine Architecture

MYRAA elevates its passive observation loop (`passive_learning_service.cjs`) into an enterprise learning system by synthesizing verified patterns from leading open-source repositories:

```
[Screenpipe: DXGI Frame Ring]  ──┐
                                 ├─► [Context Fusion & Action Tuples] ─► [Mem0 Recalls] ─► [Autonomous Replay]
[OpenAdapt: Trajectory Tuples] ──┤   - UI-TARS Grounding
                                 │   - UIA Password Exclusion
[Windows-MCP: UIA Inspection]  ──┘
```

### 4.1 Screenpipe (Continuous 24/7 Local Vision Ring Buffer)
- **Pattern**: Local Rust core capturing desktop screen frames via DirectX Desktop Duplication API (DXGI) with zero cloud egress.
- **Implementation in MYRAA**: Replaces static screenshot polling with an in-memory ring buffer of the last 30 seconds of user activity.
- **Privacy Barrier**: Real-time password and PII masking before indexing.

### 4.2 OpenAdapt (Process Mining & Action Recording)
- **Pattern**: Captures user workflows as structured trajectory tuples: `(Timestamp, ScreenState, UIElement, UserInput, ActionType)`.
- **Implementation in MYRAA**: Converts passive observation into replayable automation macros stored in `automation_workflows.json`.

### 4.3 UI-TARS-desktop (ByteDance Vision-Language GUI Agent)
- **Pattern**: Uses visual perception to ground UI coordinates directly on raw screen pixels without requiring accessible DOM trees.
- **Implementation in MYRAA**: Enables control over legacy Windows desktop applications, canvas apps, and IDEs that do not expose standard accessibility hooks.

### 4.4 Windows-MCP & UI Automation (UIA)
- **Pattern**: Queries `IUIAutomation` to extract accessibility trees, bounding boxes, element types, and control patterns.
- **Safety Critical**: Queries `IsPassword` property on active input fields to permanently disable keylogging when entering credentials.

### 4.5 Mem0 / Letta (Episodic & Procedural Memory)
- **Pattern**: Two-tier memory model:
  - *Short-Term Working Memory*: Current application context, active task goal, and recent sub-steps.
  - *Long-Term Recalls*: User preferences, frequently used app paths, and historical task patterns.

---

## 5. Official MCP Connectors & Vector Brand Icons

All connectors must use official, trademark-compliant SVG vectors (pure vectors, zero emoji characters, zero raster bitmaps):

| Connector | Category | Protocol / Transport | Official Capabilities |
| :--- | :--- | :--- | :--- |
| **GitHub** | Code & CI/CD | MCP stdio / REST v3 | Repository search, PR creation, git sync |
| **Figma** | Design & UI/UX | MCP stdio / REST v1 | Wireframe generation, component token extraction |
| **Google Workspace** | Productivity | Google APIs (OAuth 2.0 PKCE) | Gmail drafting, calendar scheduling, Drive search |
| **Microsoft Office** | Documents & Data | Native COM Automation / Win32 | Word docx generation, Excel spreadsheet formulas |
| **VS Code** | Dev Environment | IPC Socket / CLI Extension | File opening, workspace navigation, terminal tasks |
| **Google Gemini** | Model Provider | @google/genai WebSocket | Gemini Live 2-way streaming, multimodal vision |
| **Anthropic Claude** | Model Provider | Official SDK / SSE | High-reasoning code analysis, prompt refactoring |
| **OpenAI** | Model Provider | Official SDK / SSE | GPT-4o tool execution, vector embeddings |
| **Ollama** | Local Engine | Local REST (11434) | 100% offline private inference, Llama/Mistral |

---

## 6. Implementation & Safety Verification Matrix

| Validation Gate | Requirement | Method | Pass Criteria |
| :--- | :--- | :--- | :--- |
| **Emoji Lint** | Zero Unicode U+1F000+ characters | Automated grep over all output files | 0 matches found |
| **3D Avatar Render** | Character model remains visible and interactive | Visual inspection of canvas overlay | MMD meshes and Three.js loop unblocked |
| **API Integrity** | All 7 tab click events fire real backend hooks | Network fetch verification | 200 OK responses on all endpoints |
| **Password Shield** | Credentials never logged in passive learning | UI Automation `IsPassword` check | Zero keystroke capture on password inputs |
| **Audio Synthesis** | Sine wave sound plays cleanly on click | Web Audio API execution | Audio buffers release cleanly without memory leak |
