# FE — FlowForge React Frontend

React + Vite + Tailwind CSS conversion of the CE1 vanilla JavaScript application:

- **Stack:** React 19, React Router v7 (`BrowserRouter`, nested routes, params, protected/guest guards), Context API (`AuthContext`, `BoardContext`, `ToastContext`, `UIContext`, `FocusContext`), Axios, Tailwind CSS v4 (`@theme` "Sunday Pop" tokens)
- **Core Views (`src/pages/`):** Landing (`/`), Login (`/login`), Signup (`/signup`), 5-step Onboarding (`/welcome`), Dashboard (`/workspace/dashboard`), Kanban Board (`/workspace/board` + nested `tasks/:taskId`), Dependency Graph (`/workspace/graph`), Activity Timeline (`/workspace/activity`), Database Studio (`/workspace/studio`)
- **Features (`src/components/features/`):** Quick Capture (`N`), Up Next + Critical Path, Focus Sprint (`F`), Command Palette & Keyboard Shortcuts (`⌘K` / `Ctrl+K`)
- **Unit Tests (`scripts/*.test.js`):** Run via `npm --prefix FE test`
