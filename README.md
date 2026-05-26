<div align="center">

# 🤖 AI Story-to-Test Generator

**Transform user stories into production-ready Playwright tests — entirely offline.**

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Playwright](https://img.shields.io/badge/Playwright-Latest-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev)
[![Ollama](https://img.shields.io/badge/Ollama-llama3-FF6B35?style=flat-square)](https://ollama.com)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

A lightweight, **100% offline** web application for QA automation engineers. Paste a user story → get structured test scenarios + executable TypeScript Playwright scripts. Powered by a local Ollama LLM. No cloud. No cost. No data leaves your machine.

[Quick Start](#-quick-start) · [Features](#-features) · [Architecture](#-architecture) · [Implementation Guide](#️-implementation-guide) · [Folder Structure](#-folder-structure)

</div>

---

## ✨ Features

| Capability | Details |
|---|---|
| 🧠 **AI Test Scenario Generation** | Produces Happy Path, Negative Path, and Edge/Boundary test cases from raw user stories |
| 🎭 **Playwright Script Authoring** | Generates executable `.spec.ts` files with inline Page Object Model (POM) structure |
| 🔒 **Stable Selectors** | Uses `getByRole`, `getByLabel`, `data-testid` — no brittle CSS selectors |
| ⚡ **Auto-wait Built-in** | Avoids flaky timeouts with Playwright's smart waiting strategies |
| 📋 **Copy & Download** | One-click download of `.spec.ts` files directly into your test workspace |
| 🔌 **100% Offline** | Runs entirely on your local machine via Node.js + Ollama. Zero cloud APIs |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    Browser (port 5173)                   │
│              React + Vite + Tailwind UI                  │
└──────────────────┬───────────────────────────────────────┘
                   │ /api proxy (Vite)
┌──────────────────▼───────────────────────────────────────┐
│              Express Server (port 3001)                  │
│    CORS · Request Validation · Retry Logic               │
└──────────────────┬───────────────────────────────────────┘
                   │ POST http://localhost:11434/api/generate
┌──────────────────▼───────────────────────────────────────┐
│               Ollama (llama3:latest)                     │
│          Local LLM — JSON structured output              │
└──────────────────────────────────────────────────────────┘
```

### Why this stack?

**🔐 Data Security & Zero Cost (Local Ollama)**
Your requirement specs, user stories, and acceptance criteria never leave your machine. Perfect for regulated industries (healthcare, finance, legal). No token limits, no subscription fees — just free local inference with `llama3:latest`.

**🥒 Native Playwright BDD (`test.step`)**
Uses Playwright's built-in `test.step()` for Given-When-Then scenarios — no Cucumber, no Gherkin transpilers, no extra dependencies. The default HTML reporter renders steps as collapsible accordion nodes with execution times, readable by non-technical stakeholders. Full parallel execution and trace support are preserved.

**⚡ Isolated & Responsive Architecture (Vite + Express)**
Vite's dev proxy eliminates CORS headaches. Express encapsulates all Ollama request handling — validation, retries, and timeout management — in a single file. Hot reload keeps the feedback loop instant during development.

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org) 20+
- [Ollama](https://ollama.com) installed and running

### 1. Pull the model

```bash
ollama pull llama3:latest
```

### 2. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install

# Playwright (from project root)
cd .. && npm install @playwright/test
```

### 3. Launch the app

```bash
node start.js
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

### 4. Run generated tests

Place downloaded `.spec.ts` files in `/generated-tests/`, then:

```bash
# Run tests (headless)
npx playwright test

# View HTML report
npx playwright show-report
```

---

## 🛠️ Implementation Guide

> Follow these steps to build the application from scratch in your own workspace.

### Step 1 — Initialize folder structure

```bash
mkdir story-to-test-generator && cd story-to-test-generator
mkdir backend backend/prompts backend/services frontend generated-tests
```

### Step 2 — Backend server

**`backend/package.json`**
```json
{
  "name": "story-to-test-backend",
  "version": "1.0.0",
  "main": "dist/server.js",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only server.ts",
    "build": "tsc"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.12.12",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  }
}
```

**`backend/tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "exclude": ["node_modules", "dist"]
}
```

**Key backend files to implement:**

- `backend/prompts/testGenPrompt.ts` — Senior QA persona prompt. Enforces JSON output, `test.step()` BDD format, and restricts locators to `getByRole` / `getByLabel`.
- `backend/services/ollamaService.ts` — POST to `http://localhost:11434/api/generate` with `"format": "json"`, 120-second `AbortController` timeout, and recursive retry logic.
- `backend/server.ts` — Express entry point: CORS, routing, and error handling.

### Step 3 — Frontend client

1. Initialize React app in `/frontend` with `package.json` referencing Tailwind, Vite, and Lucide icons.
2. Configure `frontend/vite.config.ts` to proxy `/api` → `http://localhost:3001`.
3. Set up `frontend/tailwind.config.js` and `frontend/postcss.config.js`.
4. Add dark-mode styles and glassmorphic panels in `frontend/src/index.css`.
5. Build `frontend/src/App.tsx` with:
   - Text input and Ollama status check
   - Step-by-step progress spinner during inference
   - Checklist render for Happy Path / Negative Path / Edge Cases
   - Code editor panel with copy and `.spec.ts` download handlers

### Step 4 — Root automation config

- `start.js` — Uses Node's `child_process.spawn()` to boot backend and frontend concurrently with one command.
- `playwright.config.ts` — Points test runner at the `./generated-tests` output directory.

---

## 📂 Folder Structure

```
story-to-test-generator/
├── backend/
│   ├── prompts/
│   │   └── testGenPrompt.ts      # Senior QA persona & BDD enforcement
│   ├── services/
│   │   └── ollamaService.ts      # Ollama client (timeout, retry)
│   ├── server.ts                 # Express endpoints & CORS
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx               # UI panels, checklists, copy/download
│   │   ├── index.css             # Dark mode & glassmorphic styling
│   │   └── main.tsx              # React root
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.ts            # Dev server & /api proxy
├── generated-tests/              # Output directory for .spec.ts files
├── playwright.config.ts
└── start.js                      # Concurrent launcher
```

---

## 📖 Commands Reference

### Ollama

```bash
ollama pull llama3:latest          # Pull the model (one-time)
ollama list                        # Verify model is available
```

### Dependencies

```bash
cd backend && npm install          # Backend packages
cd ../frontend && npm install      # Frontend packages
cd .. && npm install @playwright/test  # Playwright runner
```

### Development

```bash
node start.js                      # Start both servers (recommended)

# Or individually:
cd backend && npm run dev          # Backend on :3001
cd frontend && npm run dev         # Frontend on :5173
```

### Testing

```bash
npx playwright test                # Run all specs (headless)
npx playwright test --headed       # Run with visible browser
npx playwright test --ui           # Open Playwright UI mode
npx playwright show-report         # Launch HTML report dashboard
```

---

## 🔄 Workflow

```
1. Paste user story or acceptance criteria
        ↓
2. Click "Generate Tests"
        ↓
3. AI synthesizes structured test scenarios
   ├── ✅ Happy Path cases
   ├── ❌ Negative Path cases
   └── ⚠️  Edge / Boundary cases
        ↓
4. Playwright TypeScript script generated
        ↓
5. Download .spec.ts → /generated-tests/
        ↓
6. npx playwright test
        ↓
7. npx playwright show-report
```

---

## 🧩 Generated Test Structure

Each generated `.spec.ts` follows this pattern:

```typescript
import { test, expect } from '@playwright/test';

// Inline Page Object Model
const LoginPage = {
  goto: (page) => page.goto('/login'),
  emailInput: (page) => page.getByLabel('Email'),
  passwordInput: (page) => page.getByLabel('Password'),
  submitButton: (page) => page.getByRole('button', { name: 'Sign in' }),
};

test('Happy Path: User logs in with valid credentials', async ({ page }) => {
  await test.step('Given I am on the login page', async () => {
    await LoginPage.goto(page);
  });

  await test.step('When I enter valid credentials', async () => {
    await LoginPage.emailInput(page).fill('user@example.com');
    await LoginPage.passwordInput(page).fill('securePassword');
  });

  await test.step('Then I should be redirected to the dashboard', async () => {
    await LoginPage.submitButton(page).click();
    await expect(page).toHaveURL('/dashboard');
  });
});
```

---

## 🤝 Contributing

Contributions are welcome. Please open an issue first to discuss what you'd like to change. Ensure all generated specs pass `npx playwright test` before submitting a PR.

---

## 📄 License

MIT © Saran