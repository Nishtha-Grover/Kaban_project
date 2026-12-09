# FlowForge React Frontend (`client/`)

> Technical guide and evaluation defence reference for the React conversion, Sunday Pop design system, and productivity features.

---

## 1. How to Run

### Development (Two Terminals)
1. **Backend API + MongoDB (`http://127.0.0.1:3000`):**
   ```bash
   npm run dev
   ```
2. **React + Vite Dev Server (`http://localhost:5173/app/`):**
   ```bash
   npm run client:dev
   ```
   Open `http://localhost:5173/app/` in your browser. Vite proxies `/api` and `/data` to `http://127.0.0.1:3000` with `changeOrigin: false`, keeping every request same-origin.

### Production Build Served by Express
```bash
npm run client:build
npm start
```
Express serves the React SPA at `http://127.0.0.1:3000/app/` (with `GET /app` redirecting `301` to `/app/`, immutable asset caching on `/app/assets/*`, and SPA fallback for client routes without file extensions).

### Netlify / Combined Site Build
```bash
npm run build
```
`scripts/build-site.js` copies the legacy static files into `dist/`, installs and builds `client/`, and copies `client/dist/` into `dist/app/`. `netlify.toml` serves API functions under `/api/*` and falls back `/app/*` to `/app/index.html`.

### Legacy vs React URLs
- **Legacy vanilla HTML/CSS/JS frontend (byte-for-byte untouched):**
  - `/` (or `/index.html`), `/login.html`, `/signup.html`, `/board.html`, `/studio.html`
- **React SPA (`/app/`):**
  - `/app/` — Landing page (public)
  - `/app/login`, `/app/signup` — Auth pages (`GuestRoute`)
  - `/app/welcome` — 5-step onboarding (`ProtectedRoute`)
  - `/app/workspace/dashboard` — Dashboard (`ProtectedRoute`)
  - `/app/workspace/board` — Kanban Board (`ProtectedRoute`)
  - `/app/workspace/board/tasks/:taskId` — Task Create/Edit Modal over Board (`ProtectedRoute`)
  - `/app/workspace/graph` — Dependency Graph + Critical Path (`ProtectedRoute`)
  - `/app/workspace/activity` — Activity Timeline (`ProtectedRoute`)
  - `/app/workspace/studio` — Database Studio (`ProtectedRoute`)

*Note: The React app uses a single light-only "Sunday Pop" theme deliberately; the legacy frontend retains its original dark-mode toggle.*

---

## 2. Architecture & Folder Structure

```
Browser (http://localhost:5173/app/)
   │
   ├── Vite Dev Proxy (/api, /data -> http://127.0.0.1:3000, changeOrigin: false)
   │      OR Production Express (/app/* static + SPA fallback)
   ▼
Express 5 Server (server/app.js)
   ├── /api/auth/*                  (HttpOnly SameSite=Strict cookie: flowforge_session)
   ├── /api/tasks/*                 (optimistic concurrency __v + workspaceRevision)
   ├── /api/tasks/:id/attachments/* (multipart/form-data single 'file' field)
   └── /api/studio/*                (owner-scoped collections, insights, seed, export)
   ▼
MongoDB Replica Set / Atlas (Mongoose models + transactions)
```

```
client/
├── index.html                      (Google Fonts, SVG favicon, theme-color #FFF8EC)
├── package.json                    (only the 8 syllabus-allowed packages)
├── vite.config.js                  (base: '/app/', proxy /api & /data -> :3000)
├── scripts/                        (Node built-in unit tests: node --test)
│   ├── focus.test.js
│   ├── fuzzy.test.js
│   ├── graph.test.js
│   ├── nextUp.test.js
│   └── parseQuickTask.test.js
└── src/
    ├── index.css                   (Tailwind v4 @theme palette, sticker utilities, keyframes)
    ├── main.jsx                    (BrowserRouter basename="/app" + Context providers)
    ├── App.jsx                     (<Routes>, ProtectedRoute, GuestRoute, nested routes)
    ├── api/                        (http.js Axios instances/interceptors + domain wrappers)
    ├── context/                    (AuthContext, BoardContext, FocusContext, ToastContext, UIContext)
    ├── hooks/                      (useReveal, useInView, useScrollProgress, useCountUp, useTilt, useHotkeys, useLocalStorage, useFocusTrap, useInterval, useReducedMotion)
    ├── routes/                     (ProtectedRoute.jsx, GuestRoute.jsx)
    ├── utils/                      (pure JS: graph, dependencyRules, deadlines, taskSort, taskLabels, metrics, browserMigration, formValidation, parseQuickTask, nextUp, fuzzy, focusMath, format)
    ├── components/
    │   ├── ui/                     (Logo, Flo, Icons, Button, FormControls, Chips, Card, TiltCard, Modal, Drawer, ConfirmDialog, ToastStack, ConfettiLayer, ProgressRing, Avatar, Skeleton, EmptyState, SplashScreen, Kbd, Tooltip, FloatingShapes)
    │   ├── landing/                (LandingNav, HeroScene, HowItWorksSection, BentoSection, UnlockDemo)
    │   ├── layout/                 (AppShell, WorkspaceShell, AuthLayout)
    │   ├── board/                  (BoardColumn, TaskCard, LibraryModal, FilesDrawer, MigrationDialog)
    │   └── features/               (QuickCapture, UpNextCard, FocusMode, CommandPalette, ShortcutsSheet)
    └── pages/                      (Landing, Login, Signup, Onboarding, Dashboard, Board, TaskModal, Graph, Activity, Studio, NotFound, dev-only Kit)
```

---

## 3. Lecture-to-Code Mapping (Syllabus Lectures 42–60)

| Lectures | Syllabus Topic | Where Demonstrated in `client/` |
|---|---|---|
| 42 | Intro to React, SPA, Vite setup, JSX | `client/vite.config.js`, `client/index.html`, `client/src/main.jsx` |
| 43–44 | Functional components, organisation, reusability | `client/src/components/ui/Button.jsx`, `Card.jsx`, `Chips.jsx`, `Modal.jsx`, `EmptyState.jsx` |
| 45 | Props, parent→child communication | `TaskCard.jsx`, `BoardColumn.jsx`, `ProgressRing.jsx`, `UnlockDemo.jsx` |
| 46–47 | `useState()`, multiple state variables | `Login.jsx`, `Signup.jsx`, `TaskModal.jsx`, `Onboarding.jsx`, `Studio.jsx` |
| 48 | Event handling, forms, controlled components | `FormControls.jsx`, `Login.jsx`, `Signup.jsx`, `TaskModal.jsx`, `QuickCapture.jsx` |
| 49 | Conditional rendering, lists & keys | `Board.jsx` (task lists keyed by `task.id`), `Activity.jsx`, `Graph.jsx`, `LibraryModal.jsx` |
| 50–51 | `useEffect()`, side effects, API calls, deps | `AuthContext.jsx` (`/me` & visibility watch), `BoardContext.jsx`, `HowItWorksSection.jsx`, `Studio.jsx` |
| 52 | React Router (`BrowserRouter`, `Routes`, navigation) | `main.jsx` (`basename="/app"`), `App.jsx`, `LandingNav.jsx`, `AppShell.jsx` |
| 53 | Route params, nested routes, layout components | `App.jsx` (`/workspace` layout + `<Outlet />`, `board/tasks/:taskId` nested route), `TaskModal.jsx` (`useParams`) |
| 54 | Context API, `useContext()`, global state | `AuthContext.jsx`, `BoardContext.jsx`, `FocusContext.jsx`, `ToastContext.jsx`, `UIContext.jsx` |
| 55 | Axios, API integration, loading & error states | `src/api/http.js` (`api` & `publicHttp`, interceptors, `ApiError`), `Skeleton.jsx` + error retry cards across all views |
| 56 | Tailwind CSS basics, responsive layouts | `src/index.css` (`@theme` tokens), `Dashboard.jsx` (12-col grid), `Board.jsx` (3-col / mobile snap strip), `AppShell.jsx` (sidebar `<->` bottom nav) |
| 57 | Authentication UI (login, signup, validation) | `Login.jsx`, `Signup.jsx`, `utils/formValidation.js`, password strength meter + live checklist |
| 58–59 | Full project, reusable architecture, best practices | Custom hooks (`src/hooks/*`), pure tested utilities (`src/utils/*`), `BoardContext` optimistic concurrency & rollback |
| 60 | Express APIs, CORS, auth flow, cookie JWT, protected routes | `ProtectedRoute.jsx`, `GuestRoute.jsx`, `AuthContext.jsx` (`withCredentials: true`, 401 redirect), `vite.config.js` proxy |

---

## 4. Exact Installed Client Packages

Only the 8 syllabus-allowed packages are installed in `client/package.json`:

| Role | Package | Exact Installed Version |
|---|---|---|
| Dependency | `react` | `19.3.1` |
| Dependency | `react-dom` | `19.3.1` |
| Dependency | `react-router-dom` | `7.18.7` |
| Dependency | `axios` | `1.22.0` |
| DevDependency | `vite` | `8.4.1` |
| DevDependency | `@vitejs/plugin-react` | `6.3.1` |
| DevDependency | `tailwindcss` | `4.3.5` |
| DevDependency | `@tailwindcss/vite` | `4.3.5` |

---

## 5. Design System & Hand-Built Visuals

- **Aesthetic ("Sunday Pop"):** Light warm cream paper (`#FFF8EC`) with a fixed dot grid, deep aubergine-black ink (`#1A1033`), 2 px ink borders, hard offset sticker shadows (`2px/4px/6px/10px`), display typography (`Bricolage Grotesque`) + body (`Plus Jakarta Sans`), and four primary accent colours: grape (`#6D4AFF`), sun (`#FFC933`), mint (`#2FD9A0`), coral (`#FF5D73`).
- **No extra UI or animation libraries:** All visual effects were hand-built using CSS, SVG, and browser APIs:
  - **Icons:** 47 hand-authored geometric SVG icons (`Icons.jsx`), Logo (`Logo.jsx`), and padlock mascot Flo (`Flo.jsx`).
  - **3D & Tilt:** CSS 3D perspective + `preserve-3d` in `HeroScene.jsx`, pointer-driven glare & tilt via CSS variables in `useTilt.js` / `TiltCard.jsx`.
  - **Scroll & Viewport Motion:** `useScrollProgress.js` + `useReveal.js` + `useInView.js` (pausing off-screen CSS loops), plus `prefers-reduced-motion: reduce` support across CSS and JS hooks.
  - **Confetti & Toasts:** Portal-mounted `ConfettiLayer.jsx` (CSS custom-property trajectories) and `ToastStack.jsx` (pausing timer bars).
  - **Drag & Drop + Charts:** Native HTML5 Drag and Drop API in `Board.jsx`/`BoardColumn.jsx`/`TaskCard.jsx`, SVG Bézier dependency graph in `Graph.jsx`, `scaleX` insight charts in `Studio.jsx`.
  - **Accessibility & Modern Web Guidance:** Semantic landmarks, single `<h1>` per page, skip links, focus traps, `aria-live` status regions, `overscroll-behavior: contain` on overlays, keyboard column arrows (`←`/`→`), and non-colour signals (`hatch` + lock icon).

---

## 6. The Four New Features

1. **Quick Capture (`components/features/QuickCapture.jsx` + `utils/parseQuickTask.js`)**
   - Opens via `N`, `+ New task`, mobile FAB, or column `+`.
   - Parses natural text left-to-right at word boundaries for priorities (`!high`, `!urgent`), up to 6 tags (`#tag`), categories (`@Category` / `@"Multi Word"`), relative/calendar dates (`tomorrow`, `by fri`, `in 3 days`, `15 dec`, `YYYY-MM-DD`, validated with `validCalendarDate`), and prerequisite links (`after:"..."` with fuzzy autocomplete). Remaining unconsumed text becomes the title, and clicking `×` on any parsed chip strips its span from the input.

2. **Up Next + Critical Path (`components/features/UpNextCard.jsx` + `utils/nextUp.js` + `utils/graph.js`)**
   - Scores every unlocked, unfinished task using: priority weight (`10–50`) + deadline urgency (`overdue 60+`, `today 45`, `tomorrow 38`, etc.) + downstream unlock impact (`min(downstream, 8) * 6` via cycle-safe reverse-edge DFS) + in-progress momentum (`+12`) + task age (`min(days, 14) * 0.5`).
   - `criticalPath(tasks)` uses memoised DFS over unfinished dependents to highlight the longest remaining dependency chain on both the Dashboard strip and the Graph view (`Show critical path` toggle).

3. **Focus Sprint (`context/FocusContext.jsx` + `components/features/FocusMode.jsx` + `utils/focusMath.js`)**
   - Starts 15/25/50-minute sprints on unlocked unfinished tasks (optionally moving `todo` → `inprogress`).
   - Uses wall-clock timestamps (`endsAt = Date.now() + durationMs`) sampled every 250 ms so background tab throttling cannot cause timer drift, persists active state in `localStorage` across page reloads, logs sprints ≥ 10 min, and computes consecutive-day streaks.

4. **Command Palette + Global Shortcuts (`components/features/CommandPalette.jsx` + `utils/fuzzy.js` + `hooks/useHotkeys.js`)**
   - `⌘K` / `Ctrl+K` opens the palette; `fuzzyMatch` scores case-insensitive character subsequences (+5 consecutive bonus, +8 word-start bonus, +3 early-index bonus, −0.1 skip penalty) and underlines matched characters.
   - `useHotkeys` handles single keys (`N`, `/`, `F`, `U`, `?`, `Esc`) and 2-key sequences (`G D`, `G B`, `G G`, `G A`, `G S` within 1 s) while safely ignoring focused text inputs.

---

## 7. Teacher Q&A Prep

- **Why Axios instead of `fetch`?**
  Axios provides a single configured client (`api` with `withCredentials: true`, `timeout: 10000`) and response interceptors (`src/api/http.js`) that convert network timeouts, HTTP errors, and structured `/api/tasks` validation/conflict payloads into consistent `ApiError` instances without repeating `AbortController` and `response.ok` boilerplate in every API module. We also keep a separate `publicHttp` instance without cookies for third-party Open-Meteo weather calls.
- **Why is the JWT in an `HttpOnly` cookie rather than `localStorage`?**
  Storing a JWT in `localStorage` exposes it to any JavaScript executing on the page (XSS). FlowForge's backend sets `flowforge_session` as an `HttpOnly`, `SameSite=Strict` cookie so browser JS can never read the token; React keeps only the public `{ id, username, displayName }` profile in `AuthContext` state via `GET /api/auth/me`.
- **Why isn't CORS needed here, and what would you add if it were?**
  Both Vite's dev proxy (`/api` → `127.0.0.1:3000` with `changeOrigin: false`) and production Express (`/app/` on `:3000`) keep frontend and API on the exact same origin. If the React client were ever deployed on a separate origin, Express would need the `cors` middleware configured with `credentials: true` and an explicit `origin` allow-list (never `*` with credentials), plus `SameSite=None; Secure` cookies over HTTPS.
- **What is a protected route and how is it built?**
  `ProtectedRoute.jsx` reads `AuthContext.status`: while checking `/api/auth/me` it shows the loading splash; if unauthenticated (`guest`), it returns `<Navigate to="/login" replace state={{ from }} />`; only when `authed` does it render `<Outlet />`. Meanwhile `AuthContext` also re-checks `/me` on tab focus and intercepts mid-session `401` responses.
- **Why Context instead of prop drilling?**
  Authentication state, the synchronised board store, toast notifications, UI overlays/confetti, and active focus timer state are needed across deeply nested routes and global topbar/sidebar controls (`AppShell`, `Board`, `Dashboard`, `TaskModal`, `CommandPalette`). Context lets components subscribe directly via `useAuth()`, `useBoard()`, `useFocus()`, `useToast()`, and `useUI()`.
- **Why is `useEffect`'s dependency array what it is in `BoardContext`?**
  The initial load effect depends on `[authStatus, owner, loadState]` so the board automatically fetches when a user logs in or switches accounts, clears state cleanly on logout, and never enters an infinite loop (`loadState` is stabilised with `useCallback`).
- **How does optimistic concurrency (`version`) prevent lost updates?**
  Every Mongoose `Task` carries `__v` (`version`). `tasksApi.updateDatabaseTask` and `deleteDatabaseTask` send the task's `version` back to Express. If another tab edited the task in between, MongoDB rejects the stale version with HTTP `409`, `BoardContext` rolls back any optimistic UI move, marks `ready = false`, and prompts the user to reload before retrying.
- **How are cycles prevented (DFS) client- and server-side?**
  `wouldCreateCycle(tasks, taskId, depId)` runs an iterative Depth-First Search starting from the candidate prerequisite `depId` following existing `dependsOn` links. If `taskId` is reachable, adding `taskId -> depId` would close a loop, so `TaskModal` blocks the selection and displays the cycle path; the server runs the same graph check inside a serialised MongoDB transaction.
- **Why did you keep the legacy frontend?**
  The legacy vanilla HTML/CSS/JS pages remain intact at `/`, `/login.html`, `/signup.html`, `/board.html`, and `/studio.html` so both implementations can be evaluated side by side and all existing integration tests continue passing against the original DOM contract.

---

## 8. Baseline vs Final Verification Results

### Phase 0 Baseline (`main` @ `0c6a520`)

| Command / Suite | Result | Notes |
|---|---|---|
| `npm ci` | Passed | 149 root packages |
| `npm run check` | Passed | 95 JS files |
| `npm run config:check` | Passed | `development`, `127.0.0.1:3000` (no `.env`) |
| `npm run build` | Passed | 47 public files |
| `npm run test:frontend` | Passed (8/8) | Studio DOM integration |
| `npm run test:frontend:auth` | Passed (1/1) | Auth cookie integration |
| `npm run test:frontend:board` | Passed (13/13) | Board CRUD, undo, library, migration, files |
| `npm run test:api:auth` | Passed (7/7) | Registration, login, tasks CRUD, isolation |
| `npm run test:api:files` | Passed (7/7) | Dependency cycles, uploads, downloads, rollback |
| `npm run test:hosting` | Passed (2/2) | Netlify adapter & public `dist/` audit |
| Standalone `scripts/*.test.js` (22 unit files) | 102/105 passed | 3 pre-existing failures in `scripts/uploads.test.js` (`req.app` undefined in unit mock) |

### Phase 10 Final Verification (`feat/react-frontend`)

| Command / Suite | Result | Notes |
|---|---|---|
| `npm run check` | Passed | 95 JS files syntax-checked |
| `npm run config:check` | Passed | `development`, `127.0.0.1:3000` |
| `npm run build` | Passed | `client/dist/` (176.66 kB gzip JS, 12.80 kB gzip CSS) + `dist/app/index.html` + 47 legacy files |
| `npm run test:hosting` | Passed (2/2) | Netlify adapter & `dist/` privacy exclusions |
| `npm --prefix client test` | Passed (16/16) | Pure-logic tests: `parseQuickTask`, `nextUp`, `graph`, `fuzzy`, `focusMath` |
| `npm run test:frontend` | Passed (8/8) | Studio DOM integration |
| `npm run test:frontend:auth` | Passed (1/1) | Auth cookie integration |
| `npm run test:frontend:board` | Passed (13/13) | Board CRUD, undo, library, migration, files |
| `npm run test:api:auth` | Passed (7/7) | Auth + CRUD isolation on isolated MongoDB replica set |
| `npm run test:api:files` | Passed (7/7) | Dependency rules, uploads, downloads, rollback |
| Legacy & backend freeze audit | Passed (0 diffs) | `git diff --stat main -- index.html login.html signup.html board.html studio.html css js data server/models server/routes server/services` returned empty |

### Known Limitations
- Live interactive Chrome DevTools verification could not attach because Google Chrome remote debugging (`DevToolsActivePort`) was not running on the host during this session; end-to-end API, routing, build, and pure-logic unit tests were verified against Node and isolated MongoDB replica sets.
- `FocusMode` timer persistence and daily goal preferences live in browser `localStorage` (because the backend schema was kept frozen per project scope) and degrade cleanly if storage is unavailable.
