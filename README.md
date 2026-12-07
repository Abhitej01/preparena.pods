# PrepArena

**Small study pods for serious aspirants.** PrepArena is a functional product prototype for JEE, NEET and UPSC students who want a focused study community instead of another social feed.

Each pod is capped at **seven students including the owner**. Members get a private group chat, shared goals with per-member completion, and a member list. Pod discovery stays public so students can find a room before joining.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![React](https://img.shields.io/badge/React-19-149eca)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8)
![SQLite](https://img.shields.io/badge/Local_backend-SQLite-003b57)

---

## Contents

- [What is implemented](#what-is-implemented)
- [Quick start](#quick-start)
- [Demo accounts](#demo-accounts)
- [Two-browser demo script](#two-browser-demo-script)
- [Architecture](#architecture)
- [Data model and business rules](#data-model-and-business-rules)
- [Security model](#security-model)
- [Testing and verification](#testing-and-verification)
- [Supabase production path](#supabase-production-path)
- [Project structure](#project-structure)
- [Limitations and next steps](#limitations-and-next-steps)

---

## What is implemented

### Authentication
- Email + password registration and login.
- Password hashing with Node's `scrypt`; plaintext passwords are never stored.
- HTTP-only, SameSite=Lax cookie sessions with SHA-256 token hashes in the database.
- One-click demo login for Student A and Student B.
- Protected app routes redirect to `/login` when signed out.

### Pod discovery
- Search by name, description or subject.
- Filter by exam (JEE / NEET / UPSC) and preparation level.
- Capacity state on every card: `5/7`, `Full`, `Joined`.
- Exam-prioritised ordering based on the viewer's preferred exam.
- Rich seed data: 10 pods across three exam tracks, including one full pod.

### Pod lifecycle
- Create a pod and become its owner in one transaction.
- Join a pod with a seat available.
- Leave a pod as a non-owner.
- Transfer ownership to another member.
- Delete a pod as its owner (cascades members, goals, completions and messages).
- Owners cannot leave without transferring ownership or deleting the pod.

### Pod workspace
- **Overview** — description, owner, members, capacity, recent activity and goals.
- **Chat** — real-time messaging with persisted history, day dividers, grouped messages and a live/connecting/offline indicator.
- **Goals** — shared goals, per-member completion, overall pod progress ring, completion avatars and a "Pod complete" state.
- **Members** — member list, owner badge, transfer and leave/delete controls.

### UI
- Custom premium EdTech visual language: warm sand background, JupiteX-inspired midnight navy and electric blue, ember accents, display serif headings.
- Fully responsive: desktop sidebar, mobile header + bottom navigation, stacked pod views.
- Accessible shadcn-style Radix primitives: dialogs, alert dialogs, select, tabs, dropdowns, sheets, labels, progress, avatars.
- Light theme only, by design.
- Loading, error and not-found states.

### Real-time
- Server-Sent Events (`SSE`) stream per pod.
- Chat messages appear instantly in every open browser session.
- Goal creation/completion and membership changes trigger a refresh in open pod views.
- Connection state is shown in the chat header.

### Data and tooling
- Local SQLite schema with real constraints, indexes and triggers.
- Auto-seeding on first run; explicit seed and reset scripts.
- Shared seed dataset reused by the Supabase seeder.
- Full Supabase/Postgres migration with RLS, RPCs and realtime publication.
- Integration test suite covering auth, capacity, privacy, ownership and goals.
- Type-check, lint and production build all pass.

---

## Quick start

### Requirements
- Node.js 20+
- npm 10+

No Supabase account, Docker daemon or external database is needed for the local demo.

```bash
# 1. Install dependencies
npm install

# 2. Start the app
npm run dev
```

Open **http://localhost:3000**.

On first run the app creates `data/preparena.db` and seeds it with 16 students, 10 pods, memberships, goals and chat history. Nothing is hardcoded in the live chat UI — every message comes from the database.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server. |
| `npm run build` | Production build. |
| `npm start` | Serve the production build. |
| `npm run typecheck` | TypeScript check with no emit. |
| `npm run lint` | ESLint via `next lint`. |
| `npm test` | Run the local integration suite against an isolated temporary database. |
| `npm run test:realtime` | Check SSE delivery against a running server (see below). |
| `npm run db:seed` | Ensure the local database exists and is seeded. |
| `npm run db:reset` | Delete the local database and reseed from scratch. |
| `npm run seed:supabase` | Seed a hosted Supabase project (requires credentials). |

Reset the demo at any time:

```bash
npm run db:reset
```

---

## Demo accounts

All demo accounts use the password **`demo1234`**.

| Role | Name | Email | Exam |
| --- | --- | --- | --- |
| **Student A** | Ananya Sharma | `ananya@preparena.demo` | JEE |
| **Student B** | Rohan Mehta | `rohan@preparena.demo` | JEE |

The login page also has one-click buttons for both accounts.

### Seed highlights

- **Rotational Motion Squad** — JEE Physics, Advanced, owned by Aarav, **5/7** members. Student A is already a member; Student B can join.
- **JEE Main 2027 Sprint** — JEE Mathematics, **7/7** members. Joining must fail with `POD_FULL`.
- **Organic Chemistry Lab** — JEE Chemistry, 4/7.
- **NEET Biology Blitz** — NEET Biology, 5/7.
- **UPSC Prelims 2027** — UPSC Polity, 4/7.
- Plus five more pods across beginner, intermediate and advanced levels.

---

## Two-browser demo script

This is the core acceptance flow. Use two different browser profiles, or one normal window and one private window, so each session has its own cookie.

### Setup

1. Run `npm run db:reset` for a clean dataset.
2. Start `npm run dev`.
3. Open **http://localhost:3000/login** in **Browser A**.
4. Open **http://localhost:3000/login** in **Browser B**.

### Flow

1. **Browser A** — sign in as **Student A (Ananya)**.
2. **Browser B** — sign in as **Student B (Rohan)**.
3. **Browser A** — open **Discover pods** and select **Rotational Motion Squad** (5/7).
   - Confirm the chat, goals and member list are visible.
4. **Browser B** — open the same pod. Confirm the members-only preview is shown and the private chat/goals are not.
5. **Browser B** — click **Join pod**. The pod becomes 6/7.
6. **Browser A** — the open pod view updates membership to 6/7 through the real-time event.
7. **Browser A** — open **Chat**, send a message such as `Live check from Ananya`.
8. **Browser B** — open **Chat**. The message appears immediately without a refresh, with Ananya as the sender.
9. **Browser B** — reply with `Got it — Rohan here`.
10. **Browser A** — the reply appears live in the open chat.
11. **Browser A** — open **Goals**, create a goal, then click **Mark complete**.
12. **Browser B** — open **Goals**. The new goal and the updated completion count appear; mark the same goal complete as Rohan.
13. **Browser A** — the goal progress updates to 2 completions.
14. **Browser A** — open **JEE Physics Zero to Hero** (Ananya is the owner, 2/7). The
    Members tab shows **Owner controls** and no Leave button, because owners must
    transfer ownership or delete the pod.
15. **Browser A** — click **Make owner** next to Rohan and confirm. Ananya can now
    leave the pod; after leaving, Rohan is shown as the owner and Ananya as a
    former member.

### Expected security checks

- Open the full pod **JEE Main 2027 Sprint** as Student B and try to join. The action is rejected with a `POD_FULL` message; the database trigger also rejects direct inserts.
- While signed in as a non-member, request a pod's chat API directly:
  `GET /api/pods/<podId>/messages` returns `403` with `NOT_MEMBER`.
- Sending a message always uses the authenticated session's user id. The API accepts only `{ content }`; a client cannot choose `sender_id`.

---

## Architecture

```
Browser
  │
  ├── React Server Components (pages, layouts, data reads)
  ├── Client Components (chat, goals, filters, dialogs)
  │       │
  │       ├── Server Actions (mutations + revalidation)
  │       └── fetch / EventSource
  │
Next.js App Router (Node runtime)
  │
  ├── Auth session helpers (HTTP-only cookie → sessions table)
  ├── Service layer (pods, goals, messages, membership, dashboard)
  ├── SQLite (better-sqlite3, WAL, foreign keys, triggers)
  └── In-process SSE event bus
```

### Why SQLite for the demo

The environment used to build this prototype had no Supabase project credentials, Docker daemon or Supabase CLI. Rather than shipping a mock UI, the local backend provides **real persistence, real auth sessions, real capacity enforcement and real cross-browser real-time updates** via SSE.

The hosted Supabase schema is included and mirrors the local model, but it was **not executed against a live project** in this build. See [Supabase production path](#supabase-production-path).

### Key directories

| Path | Purpose |
| --- | --- |
| `app/` | App Router routes, layouts, API routes. |
| `components/` | UI primitives, shared components and feature components. |
| `lib/actions/` | Server Actions for auth, pods, goals and profile. |
| `lib/services/` | Data access and business rules. |
| `lib/db/` | SQLite schema, singleton, seed logic and shared seed dataset. |
| `lib/auth/` | Password hashing and cookie sessions. |
| `lib/realtime/` | In-process pub/sub bus for SSE. |
| `supabase/migrations/` | Production Postgres schema, RLS, RPCs, realtime. |
| `scripts/` | Local seeder, integration tests and Supabase seeder. |

---

## Data model and business rules

### Tables

| Table | Purpose |
| --- | --- |
| `users` | Local credentials (email + scrypt hash). |
| `profiles` | Public identity: name, avatar, preferred exam. |
| `sessions` | Hashed session tokens with expiry. |
| `pods` | Study circle metadata and owner (`created_by`). |
| `pod_members` | Membership + `owner` / `member` role, unique per pod/user. |
| `messages` | Append-only pod chat. |
| `goals` | Shared pod goals with optional target date. |
| `goal_completions` | Per-member completion, unique per goal/user. |

### Enforced rules

- **Maximum 7 members including the owner.** Enforced by a SQLite trigger (`pod_members_capacity_guard`) *and* by an immediate transaction in `joinPod`. The service rejects the eighth member, and a direct SQL insert is also rejected.
- **No duplicate membership.** `UNIQUE (pod_id, user_id)`.
- **Exactly one owner.** Partial unique index `pod_members_one_owner` on `(pod_id) WHERE role = 'owner'`.
- **No owner spoofing.** `pod_members_owner_insert_guard` only allows an owner row when the pod's `created_by` already matches that user.
- **Owners cannot leave.** `leavePod` rejects the owner with `OWNER_CANNOT_LEAVE`. Ownership must be transferred or the pod deleted.
- **Only the owner can transfer or delete.** `assertPodOwner` runs before both operations; transfer is atomic and also updates `pods.created_by`.
- **Pod data is private.** Chat history, goals and the member list all call `assertPodMember`; non-members receive `NOT_MEMBER`.
- **Sender identity is server-side.** The messages API accepts only message content and uses the session user id.
- **Cascade delete.** Deleting a pod removes memberships, goals, completions and messages via foreign keys.

### Validation

- Zod schemas for registration, login, pod creation and goals.
- Database `CHECK` constraints for string lengths, exam values and preparation levels.
- Message content trimmed, required, and capped at 2,000 characters.
- Friendly, user-facing error messages mapped from internal error codes.

---

## Security model

### Local demo

- Passwords hashed with `scrypt` and a per-password random salt.
- Session tokens are random 256-bit values; only their SHA-256 hash is stored.
- Cookies are `httpOnly`, `sameSite=lax`, and `secure` in production.
- Every protected page calls `requireUser()`.
- Every private data service calls `assertPodMember()`.
- Server Actions re-check the session; they never trust a client-supplied user id.

### Supabase production

The included migration adds:

- Row Level Security on every table.
- Members-only select policies for `pod_members`, `messages`, `goals` and `goal_completions`.
- `sender_id = auth.uid()` on message inserts.
- Owner-only pod deletion.
- A `pod_summaries` view that exposes aggregate counts and a four-avatar preview without leaking the full member list.
- `security definer` helper functions with a fixed `search_path`.
- Atomic RPCs for create/join/leave/transfer/delete and goals.
- Advisory-lock-based capacity enforcement in `join_pod` and the capacity trigger.
- Realtime publication for messages, goals, completions, members and pods.

Full details: [`docs/SUPABASE.md`](docs/SUPABASE.md).

---

## Testing and verification

### Commands run

```bash
npm run typecheck   # passes
npm run lint        # passes
npm test            # 33 integration tests pass
npm run db:reset    # reseeds 16 students, 10 pods, 39 memberships, 16 goals, 35 messages
npm run build       # production build succeeds
```

### Live real-time check

With the production server running (`npm start`):

```bash
npm run test:realtime
```

The script creates short-lived authenticated sessions directly in the local
database, opens the pod SSE stream as Student B, sends a message as Student A,
and waits for the `message.created` event to arrive. It then posts a reply as
Student B and confirms a third, non-member account receives `403` from the pod
messages API.

Observed output (against the final production build):

```text
PrepArena real-time end-to-end check

  Server:              http://localhost:3000
  Pod:                 Rotational Motion Squad (12c637a7-f28d-4049-8095-4747a2de1fc8)
  Student A message:   b93f287e-db76-41ab-950a-b32b1d395306
  Student B SSE event: message.created
  Student B reply:     e7c40895-c4cf-42bc-a1cb-dbaeee12300c
  Non-member GET:      403 (expected 403)

  PASS: Student A's message reached Student B over SSE.
```

Pod IDs are regenerated by `db:reset`, so your local IDs will differ.

The check joins Student B to the demo pod and writes test messages, so run
`npm run db:reset` afterwards to restore the clean demo state.

### Integration suite coverage

`scripts/test-local.ts` runs against an isolated temporary SQLite database and covers:

**Auth**
- Seed counts and idempotent seeding.
- Demo account login.
- Wrong password rejection.
- Password hashing never stores plaintext.
- Duplicate email rejection.
- Registration and profile updates.

**Discovery**
- Realistic pod capacities (5/7 and 7/7).
- Search and exam filters.
- Correct non-member discovery state.

**Joining and capacity**
- Successful join.
- Duplicate join rejection.
- Service-level rejection of the eighth member.
- Database-trigger rejection of an eighth member on direct insert.
- Database-trigger rejection of owner spoofing.

**Privacy**
- Non-members cannot read chat, goals or the dashboard.
- Non-members cannot send messages.

**Chat**
- Correct sender identity.
- New messages visible to other members.
- Empty and oversized messages rejected.

**Goals**
- Member can create a goal visible to another member.
- Per-member completion is idempotent.
- Completion can be removed.
- Non-members cannot complete goals.

**Ownership**
- Owner cannot leave.
- Non-owner cannot transfer ownership.
- New pod has exactly one owner.
- Ownership transfer is atomic and updates `created_by`.
- Former owner can leave after transferring.
- New owner still cannot leave.
- Non-owner cannot delete.
- Delete cascades memberships, goals and messages.

### Manual browser verification

The environment used for this build exposes one browser profile, so Student A's
UI was exercised in the in-app browser while Student B was driven by a second
authenticated HTTP session. This verifies the same server-side session boundary
that two browser windows would use. The following were confirmed against the
running production server:

- Student A signing in with the demo button and landing on the dashboard.
- The pod overview, chat, goals and members pages rendering with seeded data.
- Student B's membership row appearing in the pod (6/7 after joining) and the
  member list showing Rohan.
- Student A sending a message through the UI and seeing it persisted.
- Student B sending a message that appeared in Student A's open chat over SSE
  without a refresh.
- Creating a goal through the dialog and marking it complete, including the
  progress count moving to `1/6` and the "You marked this complete" state.
- A non-member request to the pod messages API returning `403`.
- No console errors on the final production build.

> A literal two-window click-through is still recommended before a live demo.
> The product supports it: use two browser profiles (or a normal and a private
> window) so each session has its own cookie, then follow the script above.

> **Not verified here:** live Supabase Auth, RLS and Realtime. The SQL and seed script are included but require your own project credentials. Do not treat them as runtime-tested in this environment.

---

## Supabase production path

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Apply `supabase/migrations/20261205000100_init.sql` with `supabase db push` or the SQL editor.
3. Add credentials to `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```

4. Seed the demo dataset:

   ```bash
   npm run seed:supabase
   # or, to replace existing demo pods:
   npm run seed:supabase -- --reset
   ```

5. Follow the runtime-wiring checklist in [`docs/SUPABASE.md`](docs/SUPABASE.md) to swap the local service layer for Supabase Auth, queries and Realtime channels.

The service role key bypasses RLS and must stay server-side. Never prefix it with `NEXT_PUBLIC_`.

---

## Project structure

```text
PrepArena/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── register/
│   │   └── layout.tsx
│   ├── (app)/
│   │   ├── dashboard/
│   │   ├── discover/
│   │   ├── pods/
│   │   │   ├── new/
│   │   │   └── [podId]/
│   │   │       ├── chat/
│   │   │       ├── goals/
│   │   │       ├── members/
│   │   │       ├── layout.tsx
│   │   │       └── page.tsx
│   │   ├── profile/
│   │   ├── error.tsx
│   │   └── loading.tsx
│   ├── api/
│   │   ├── pods/[podId]/messages/route.ts
│   │   └── realtime/pods/[podId]/route.ts
│   ├── layout.tsx
│   ├── page.tsx
│   └── not-found.tsx
├── components/
│   ├── auth/
│   ├── brand/
│   ├── pods/
│   └── ui/
├── lib/
│   ├── actions/
│   ├── auth/
│   ├── db/
│   ├── realtime/
│   └── services/
├── scripts/
│   ├── seed-local.ts
│   ├── seed-supabase.ts
│   ├── test-local.ts
│   └── test-realtime.ts
├── supabase/
│   └── migrations/
├── docs/
│   └── SUPABASE.md
├── .env.example
├── package.json
└── README.md
```

---

## Limitations and next steps

### Known limitations

1. **Local backend, not Supabase at runtime.** SQLite is used for the working demo. The Supabase migration, RLS, RPCs and seeder are included but were not executed against a live project in this environment.
2. **SSE is single-process.** The in-process event bus works for one `next dev` / `next start` process. Multi-instance deployments need Supabase Realtime or a shared pub/sub layer.
3. **No password reset or email verification** in local mode. Supabase Auth provides both when wired up.
4. **No avatars upload.** The UI supports avatar URLs in the data model; seed users use generated initials.
5. **No goal editing or deletion UI.** Goals can be created and completed; editing is intentionally out of MVP scope.
6. **No chat pagination.** History loads in full. Fine for a demo pod; production should paginate.
7. **No rate limiting** on login or message endpoints. Add it before any public deployment.
8. **Demo pods are marked `is_demo`** and can be reset with the scripts.

### Deliberately out of scope

Leaderboards, AI features, voice/video, reactions, typing indicators, payments, notifications and admin dashboards are not implemented, per the MVP brief.

### Suggested next steps

- Wire the runtime to Supabase using [`docs/SUPABASE.md`](docs/SUPABASE.md).
- Replace SSE with Supabase Realtime channels.
- Add pagination and rate limiting.
- Add email verification and password reset through Supabase Auth.
- Add Playwright end-to-end tests for the two-browser flow.

---

## License

Private prototype. Not licensed for redistribution.
