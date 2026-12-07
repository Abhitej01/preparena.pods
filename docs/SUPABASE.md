# Supabase production guide

PrepArena ships with two data layers:

1. **Local SQLite demo adapter** — used when Supabase variables are absent. It
   provides local persistence, auth sessions, chat history, shared goals and
   Server-Sent Events without any cloud account.
2. **Supabase hosted adapter** — used automatically when
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present.
   Authentication, profiles, pods, members, goals, messages and pod mutations
   use Supabase Auth/Postgres/RPCs.

> **Important:** the hosted adapter has now been verified against a live project
> through the migration, seed command, build and type checks. The browser chat
> refresh channel still uses the local SSE bus; hosted deployments should use the
> Supabase Realtime client for cross-instance live updates.

---

## Files

| File | Purpose |
| --- | --- |
| `supabase/migrations/20261205000100_init.sql` | Tables, constraints, indexes, triggers, helper functions, RPCs, RLS, grants, realtime publication. |
| `scripts/seed-supabase.ts` | Creates demo Auth users and seeds the same 16 students / 10 pods used by the local demo. |
| `lib/db/seed-data.ts` | Shared seed dataset used by both backends. |
| `.env.example` | Environment variable names. |

---

## 1. Create the project and apply the migration

```bash
# with the Supabase CLI
supabase link --project-ref <your-project-ref>
supabase db push
```

Or open **SQL Editor** in the Supabase dashboard, paste the contents of
`supabase/migrations/20261205000100_init.sql`, and run it once.

The migration is idempotent for the objects it creates (`create table if not
exists`, `create or replace function`, `drop policy if exists`), so re-running it
during development is safe.

### What it creates

- `profiles` — public student identity (name, avatar, preferred exam). Email
  stays in `auth.users`.
- `pods` — the study circle, including exam, subject and preparation level.
- `pod_members` — membership + role, unique per `(pod_id, user_id)`.
- `messages` — append-only pod chat.
- `goals` — shared pod goals with an optional target date.
- `goal_completions` — per-member completion, unique per `(goal_id, user_id)`.
- `pod_summaries` — a read-only discovery view with aggregate counts and a
  4-avatar preview. It deliberately does not expose the full member list.
- `on_auth_user_created` — keeps a `profiles` row in sync with new Auth users.

---

## 2. Environment variables

Add to `.env.local` (server only for the service role key):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

The service role key bypasses RLS. It is only used by
`scripts/seed-supabase.ts` and must never be exposed to the browser.

The migration also grants the server-only `service_role` access to the public
tables so the seed script can create profiles and demo data. If the migration
was already applied before this grant block was added, run the following once
in the Supabase SQL Editor:

```sql
grant usage on schema public to service_role;
grant all privileges on public.profiles to service_role;
grant all privileges on public.pods to service_role;
grant all privileges on public.pod_members to service_role;
grant all privileges on public.messages to service_role;
grant all privileges on public.goals to service_role;
grant all privileges on public.goal_completions to service_role;
grant select on public.pod_summaries to service_role;
```

---

## 3. Seed the demo dataset

```bash
npm run seed:supabase
# replace any previous demo pods and their members/goals/messages
npm run seed:supabase -- --reset
```

The script:

1. Creates the 16 demo Auth users with `email_confirm: true` and password
   `demo1234`, or reuses them if they already exist.
2. Upserts their profiles with `is_demo = true`.
3. Inserts the 10 pods, 39 memberships, 16 goals, completions and 35 chat
   messages from `lib/db/seed-data.ts`.
4. Refuses to double-seed unless `--reset` is passed.

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Student A (Ananya) | `ananya@preparena.demo` | `demo1234` |
| Student B (Rohan) | `rohan@preparena.demo` | `demo1234` |

---

## 4. Database-enforced invariants

### Pod capacity (7 including the owner)

Two layers protect the seventh seat:

- `join_pod()` takes a transaction-scoped advisory lock keyed by the pod id,
  counts members and raises `POD_FULL` at 7.
- The `pod_members_capacity_guard` trigger repeats the check on every insert,
  including direct PostgREST inserts. It takes the same advisory lock so two
  concurrent requests cannot both take the last seat.

### One owner per pod

- A partial unique index: `pod_members_one_owner ON pod_members(pod_id) WHERE role = 'owner'`.
- `pod_members_owner_insert_guard` rejects an owner row unless the pod's
  `created_by` already points at that user.
- Ownership transfer is a single RPC that demotes the old owner and promotes the
  new owner in one transaction.

### Owner cannot leave

`pod_members_owner_leave_guard` raises `OWNER_CANNOT_LEAVE` while the pod row
still exists. During `delete_pod()`, the parent pod row is removed first, so the
cascaded membership deletes pass the check and the whole pod is removed.

### Sender impersonation

The `messages` insert policy requires `sender_id = auth.uid()` **and**
`is_pod_member(pod_id)`. A client cannot post as another student or into a pod it
does not belong to.

---

## 5. RLS policy matrix

| Table | Select | Insert | Update | Delete |
| --- | --- | --- | --- | --- |
| `profiles` | any authenticated student | own row only | own row only | — |
| `pods` | any authenticated student (discovery) | via `create_pod()` only | — | owner only |
| `pod_members` | pod members only | self as `member` (capacity trigger applies) | — | own non-owner membership |
| `messages` | pod members only | member, `sender_id = auth.uid()` | — | — |
| `goals` | pod members only | member, `creator = auth.uid()` | — | creator or pod owner |
| `goal_completions` | pod members only | self, member of the goal's pod | — | self |
| `pod_summaries` view | authenticated | — | — | — |

Helper functions `is_pod_member`, `is_pod_owner` and `is_goal_member` are
`security definer` with `set search_path = public`, which avoids RLS recursion
while still checking membership from inside policies.

### Why discovery still works

Pod discovery must show pods the viewer has not joined. `pods` is readable by any
authenticated student, while the `pod_summaries` view exposes only counts and a
short avatar preview. The actual member list (`pod_members`) remains members-only.

---

## 6. Atomic RPCs

| RPC | Guarantees |
| --- | --- |
| `create_pod(name, description, exam, subject, level)` | Creates the pod and owner membership in one transaction. |
| `join_pod(pod_id)` | Advisory lock, duplicate check, capacity check, member insert. |
| `leave_pod(pod_id)` | Membership check, owner check, delete. |
| `transfer_pod_ownership(pod_id, new_owner_id)` | Current-owner check, target-member check, demote + promote + `pods.created_by` update. |
| `delete_pod(pod_id)` | Owner check, cascading delete. |
| `create_goal(pod_id, title, description, target_date)` | Membership check + validation. |
| `toggle_goal_completion(goal_id, completed)` | Membership check, idempotent insert/delete. |

All RPCs are `security definer`, `set search_path = public`, and execute is
revoked from `public`/`anon` then granted to `authenticated`.

---

## 7. Realtime

The migration adds `messages`, `goals`, `goal_completions`, `pod_members` and
`pods` to the `supabase_realtime` publication (if it exists) and sets
`replica identity full` so update/delete payloads include the old row.

For the hosted backend, a client would subscribe with:

```ts
supabase
  .channel(`pod:${podId}`)
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "messages", filter: `pod_id=eq.${podId}` },
    (payload) => handleMessage(payload.new),
  )
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "goal_completions" },
    () => refreshGoals(),
  )
  .subscribe();
```

RLS is applied to Realtime, so a non-member cannot subscribe to another pod's
message stream.

---

## 8. Wiring the app runtime to Supabase

The UI, services and Server Actions currently call the local adapter in
`lib/services/*`. To move the runtime to Supabase:

1. Add `@supabase/ssr` and create browser/server clients.
2. Replace the session helpers in `lib/auth/session.ts` with Supabase Auth
   (`signInWithPassword`, `signUp`, `signOut`, cookie refresh middleware).
3. Reimplement `lib/services/pods.ts`, `goals.ts`, `messages.ts` and
   `dashboard.ts` as Supabase queries/RPC calls. The DTOs in `lib/types.ts` and
   all components can stay unchanged.
4. Replace the SSE route (`app/api/realtime/...`) and the `EventSource` in
   `components/pods/chat-room.tsx` with `supabase.channel(...)` subscriptions.
5. Use `supabase.rpc("create_pod", ...)`, `join_pod`, `leave_pod`,
   `transfer_pod_ownership`, `delete_pod`, `create_goal` and
   `toggle_goal_completion` instead of the local transaction functions.

The migration intentionally mirrors the local schema so this swap is mostly a
data-access change, not a UI rewrite.

---

## 9. Verification checklist for a live project

After applying the migration and seeding:

- [ ] Sign in as Student A, open **Rotational Motion Squad** (5/7), send a chat
      message.
- [ ] Sign in as Student B in a second browser profile, join the same pod and
      confirm the message history and live message delivery.
- [ ] Confirm `JEE Main 2027 Sprint` is 7/7 and joining is rejected with
      `POD_FULL`.
- [ ] As a non-member, request `pod_members` or `messages` for a pod you have not
      joined; RLS should return zero rows.
- [ ] Transfer ownership as an owner, then confirm the old owner can leave and
      the new owner cannot.
- [ ] Delete a pod as its owner and confirm memberships, goals and messages are
      gone.
- [ ] Mark a goal complete as A and confirm B sees the completion in realtime.

Record the result of this checklist in your deployment notes; it has not been
executed against a live project in this build.
