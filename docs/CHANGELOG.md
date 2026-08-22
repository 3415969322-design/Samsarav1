# Changelog

## 2026-07-23 - Smart Vocabulary

- Added protected vocabulary dashboard, TXT import preview, personal library, daily review, three test modes, source reading, statistics, and settings pages.
- Added server-side UTF-8, UTF-16LE, and GB18030 decoding with text cleanup, frequency analysis, inflection merging, phrase extraction, difficulty estimates, and duplicate-file detection.
- Added shared lexeme caching, user-isolated source/word/review/settings records, an SM-2-style scheduler, and persistent learning history across devices.
- Added batched server-side Dictionary API enrichment with timeouts, browser speech fallback, loading states, keyboard controls, touch gestures, and responsive Mac/iPhone layouts.
- Added migration `20260723090000_smart_vocabulary` and automated extraction/scheduling regression tests.

## 2026-07-23 - AI Fund Manager (Unreleased)

- Added real-data fund catalog, NAV, market environment, financial news, analysis, forecast, portfolio, plan, report, notification, and backtest models.
- Added protected fund overview, plan, assets, analysis, report, and backtest pages.
- Added an AKShare worker for fund, index, gold, oil, FX, LPR, and RSS ingestion with retries and provider health records.
- Added transparent opportunity/risk scores, probability forecasts, forecast evaluation, news impact mapping, plan allocation refresh, and optional Resend email reports.
- Added secure idempotent job APIs and deployment documentation without changing the existing authentication system.

## 2026-06-27 - Registration Simplification

- Removed invite-code input and `INVITE_CODE` validation from `/register`.
- Registration now requires only email, display name, password, and password confirmation.
- Removed `INVITE_CODE` from `.env.example` and current README environment guidance.

## 2026-06-17 - v1.1 Multi-user Accounts

- Added invite-code registration at `/register` with email, display name, password, confirmation, and `INVITE_CODE` validation.
- Changed login to email + password authentication while keeping httpOnly session cookies.
- Added authenticated redirects for `/login` and `/register`.
- Tightened tag and file association helpers so relation reads/replacements/deletes are scoped through the current user's Tag/File records.
- Removed application fallback to a localhost PostgreSQL URL; `DATABASE_URL` is now required at runtime and for seeding.
- Updated README environment guidance for the deployed Supabase/Vercel setup.

## 2026-06-15 - Bilingual UI

- Added a lightweight English/Chinese language provider with local browser persistence.
- Added an in-app language toggle for public, auth, and protected OS surfaces.
- Localized primary navigation, command palette, public profile, login, Dashboard, Settings, and core module UI text.
- Added translated form controls for placeholders and select options without changing existing server actions or database models.

## 2026-06-15 - Release Readiness Follow-up

- Added Docker Compose PostgreSQL setup for local development and release validation.
- Added a `release:check` script that runs schema validation, type checks, linting, production build, and optional database migration/seed checks.
- Documented database startup requirements in `README.md`.

## 2026-06-15 - v1.0 Release

- Added the public profile and product introduction pages.
- Completed Settings for profile, password, theme preference, and reserved AI/Storage configuration surfaces.
- Updated Dashboard, navigation, login, and module labels for v1.0.
- Consolidated Markdown plain-text conversion into `src/lib/markdown/text.ts`.
- Replaced default README content and added v1.0 product, architecture, roadmap, and data model documentation.
- Improved login behavior when PostgreSQL is unreachable by showing a user-facing database error.

## 2026-06-15 - Phase 5: AI Workbench

- Added the AI Workbench homepage with AI Chat active and reserved cards for Daily Summary, Study Assistant, File Assistant, Todo Planner, and Prompt Library.
- Added continuous AI Chat with Markdown replies, code block styling, conversation history, new conversations, and conversation deletion.
- Persisted chat turns through `AIHistory` without adding module-specific AI calls to Todo, Diary, Documents, or Files.
- Added a centralized `AIService`, provider interface, local fallback provider, OpenAI-compatible provider boundary, context provider interface, and prompt library.

## 2026-06-15 - Phase 4: Diary

- Added the Diary workspace with create, edit, delete, auto-save, Markdown editing, live preview, date/month/year browsing, full-text search, mood, weather, favorite, and archive.
- Reused the shared Tag system for Diary tags and extended workspace search to include Diary entries.
- Reused Files through `FileOnEntity` attachment links so journal entries can attach existing `FileAsset` records without duplicating file upload logic.
- Added `favorite` and `archived` fields to the `Diary` model with a supporting migration.

## 2026-06-15 - Phase 3: Files

- Added the Files workspace with upload, list, detail, rename, delete, download, search, type filtering, and tag association.
- Implemented local file persistence through the existing `StorageProvider` boundary, including metadata reads and protected object retrieval.
- Added protected file content and download API routes for previews and downloads.
- Added inline previews for images and PDF files, with download fallback for Office, Markdown, text, ZIP, and other supported types.
- Extended workspace search and tag management to include Files without changing the Phase 1 database schema.

## 2026-06-15 - Milestone Review: Phase 0-2

- Verified the Samsara foundation through TypeScript, ESLint, Prisma schema validation, production build, and runtime smoke tests.
- Added `prisma/migrations/migration_lock.toml` so Prisma recognizes the migrations directory as PostgreSQL-backed.
- Added `SHADOW_DATABASE_URL` to `.env.example` and `prisma.config.ts` for future migration drift checks.
- Updated the local ignored `.env` from Prisma's default `johndoe/mydb` sample to Samsara local development values.
- Confirmed Phase 3 can build on existing `FileAsset`, `FileOnEntity`, and `StorageProvider` boundaries without a schema redesign.

## 2026-06-15 - Phase 2: Todo, Documents, Tags, Search

- Added Todo CRUD, completion toggles, priority, due dates, filters, sorting, search, and tag association.
- Added Documents as the Markdown writing module with create, edit, delete, auto-save, live preview, pinning, archive, tags, and search.
- Added unified Tag management for global, Todo, and Document tags.
- Added basic workspace search across Todo and Documents.
- Updated Command Palette to route searches to `/search`.
- Kept `/notes` as a compatibility redirect to `/documents`.

## 2026-06-15 - Phase 1: Core Data And OS Shell

- Added the core Prisma schema and initial migration for User, Setting, Tag, Todo, Note, Diary, FileAsset, AIHistory, and generic entity association tables.
- Added User-backed password login, session cookies, route middleware, and the protected OS layout.
- Added Dashboard, Sidebar, Top Bar, Theme Provider, and Command Palette shell.
- Added placeholder shells for future Files, Diary, AI, and Settings work.

## 2026-06-15 - Phase 0: Project Foundation

- Initialized Samsara as a Next.js App Router project with TypeScript, Tailwind CSS, ESLint, Prisma, and PostgreSQL adapter support.
- Added the modular `src/app`, `src/components`, `src/features`, and `src/lib` structure.
- Added initial StorageProvider and AI type boundaries.
- Added architecture, data model, and AI roadmap docs.
