# Flagship — LaunchDarkly-style feature flags (reference implementation)

A reference implementation inspired by **LaunchDarkly**. Flagship is a local,
fully working feature-decision control center: projects with environments and
SDK keys, typed flags with variations, targeting rules with precedence,
deterministic percentage rollouts, server-side evaluation, evaluation counters,
an audit trail and an overview dashboard.

> **Simulation notice:** this project does not call LaunchDarkly or any other
> hosted flag service. Evaluation and SDK keys are implemented locally behind a
> swappable adapter. See [Simulation boundary](#simulation-boundary).

## Features

- Projects with `development`, `staging` and `production` environments and
  generated SDK keys (rotatable).
- Flags with `boolean`, `string`, `number` and `json` variations, a default
  variation, on/off state and archived state.
- Targeting by `email`, `country` or `plan`, with `equals`, `notEquals`, `in`
  and `contains` operators, enabled/disabled rules and explicit precedence.
- Percentage rollouts using a deterministic FNV-1a hash of flag key + user key:
  the same user always lands in the same bucket.
- Public evaluation endpoint: SDK key + user context → variation, index and
  reason (`archived`, `off`, `targeting-rule`, `rollout`, `rollout-fallthrough`,
  `default`).
- Evaluation counters (atomic `$inc`) with per-variation breakdown and recent
  events; audit log of every flag, rule, rollout, environment and project
  change.
- Dashboard with totals, type distribution, most-evaluated flags, latest
  evaluations and recent changes.
- Session auth (bcrypt + `jose` JWT in an HTTP-only cookie), membership-based
  authorization, empty/loading/error states and a responsive custom UI.

## Stack

Next.js 16.4.6 App Router · React 19 · Tailwind 4 · TypeScript · MongoDB +
Mongoose · bcryptjs · jose · zod.

## Setup

```bash
npm install
cp .env.example .env.local      # .env.local is already present in this repo's dev setup
npm run seed
npm run dev                     # http://localhost:3000
```

Environment variables (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/launchdarkly_ref` | MongoDB connection; the seed script refuses any database other than `launchdarkly_ref` |
| `JWT_SECRET` | dev-only placeholder | HMAC secret for session JWTs — set a real value before deploying |

Seed is re-runnable: it creates indexes, wipes only `launchdarkly_ref`
collections, and inserts 3 users, 3 projects, 9 environments, 9 flags, 18 flag
stats and 12 audit entries. All demo passwords are `password123`.

### Demo accounts

| Email | Access |
| --- | --- |
| `admin@flagship.dev` | Member of all three projects |
| `viewer@flagship.dev` | Member of Checkout Experience and Mobile Onboarding |
| `outsider@flagship.dev` | Member of no project (isolation checks) |

Example SDK key: `sdk-checkout-prod-c3a05f6d`. Seeds are deterministic, so this
key is stable across re-runs unless you rotate it in the UI.

## Local deploy

```bash
npm run build && npm start                 # default port 3000
npm run start -- -p 3235                   # this reference's assigned port
npm run lint
npm run typecheck
```

## API

All endpoints are under `/api`. "Session" means the HTTP-only cookie; "Public"
means no session required.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create account, set session (409 on duplicate email) |
| POST | `/auth/login` | Public | Verify password, set session |
| POST | `/auth/logout` | Session | Clear session |
| GET | `/auth/me` | Session | Current user |
| GET | `/projects` | Session | List projects (`q`, `page`, `limit`, `sort`) |
| POST | `/projects` | Session | Create project (`name`, `key`, `description`) |
| GET | `/projects/[id]` | Session | Project, environments and flags |
| PATCH | `/projects/[id]` | Session | Update project |
| DELETE | `/projects/[id]` | Session | Delete project and its children |
| GET | `/projects/[id]/environments` | Session | List environments and SDK keys |
| POST | `/projects/[id]/environments` | Session | Add environment |
| POST | `/environments/[id]/rotate-key` | Session | Rotate SDK key |
| GET | `/flags` | Session | List flags (`q`, `status`, `type`, `projectId`, `page`, `limit`, `sort`, `order`) |
| POST | `/flags` | Session | Create flag with variations |
| GET | `/flags/[id]` | Session | Flag detail |
| PATCH | `/flags/[id]` | Session | Update flag (partial) |
| DELETE | `/flags/[id]` | Session | Archive flag |
| POST | `/flags/[id]/toggle` | Session | `{ on }` |
| POST | `/flags/[id]/rules` | Session | Append targeting rule |
| PATCH | `/flags/[id]/rules` | Session | Replace/reorder all rules |
| DELETE | `/flags/[id]/rules/[ruleId]` | Session | Remove rule |
| PATCH | `/flags/[id]/rollout` | Session | `{ enabled, percentage, variationIndex }` |
| GET | `/flags/[id]/stats` | Session | Evaluation counts and recent events |
| POST | `/evaluate` | Public | `{ sdkKey, flagKey, user }` → variation result |
| GET | `/audit` | Session | Recent changes (`projectId`, `limit`) |
| GET | `/dashboard/stats` | Session | Aggregated overview |

### Evaluation example

```bash
curl -s -X POST http://127.0.0.1:3235/api/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"sdkKey":"sdk-checkout-prod-c3a05f6d","flagKey":"new-checkout-flow","user":{"key":"user-1042","plan":"enterprise"}}'
# {"flagKey":"new-checkout-flow","variation":true,"variationIndex":1,"reason":"targeting-rule","valueType":"boolean",...}
```

## Pages

| Path | Purpose |
| --- | --- |
| `/login`, `/register` | Session entry points |
| `/dashboard` | Overview, stats and quick actions |
| `/projects`, `/projects/[id]` | Project list and environments/flags |
| `/flags`, `/flags/new`, `/flags/[id]`, `/flags/[id]/edit` | Flag list, creation, targeting, rollout, stats |
| `/audit` | Audit trail |
| `/playground` | Evaluator console with deterministic sampling |

## Simulation boundary

**What is simulated:** the SDK key and the evaluation engine. SDK keys are
generated locally (`node:crypto` `randomBytes`) and stored server-side in the
`Environment` collection; they are demo secrets, not LaunchDarkly credentials.
Evaluation is a deterministic local FNV-1a hash of `flagKey:userKey` mapped to a
0–99 bucket. Counters are written to `FlagStat` with atomic `$inc`. No network
call to LaunchDarkly (or any external service) is made anywhere in the code.

**Swap path to a hosted service:** `lib/evaluation-adapter.ts` exposes the
`EvaluationAdapter` interface with a single `evaluate(input)` method, and the
app consumes only `evaluationAdapter` from that module. To use LaunchDarkly:

1. Add `@launchdarkly/node-server-sdk` and set a real SDK key in the
   environment (remove locally generated keys from `Environment`).
2. Implement `EvaluationAdapter.evaluate()` with `LDClient.variation()` using
   the request's `user` context; map the returned value and reason into the
   existing `EvaluationResultDTO` shape.
3. Replace the `FlagStat.updateOne` write with LaunchDarkly analytics events or
   a Data Export pipeline; the dashboard then reads from that source instead.
4. Keep the zod validation at `app/api/evaluate/route.ts` as the boundary check.

**What is genuine:** authentication, authorization, data modeling, indexes,
validation, rule precedence, bucketing logic, stats, audit log, workflows and
all UI.

## Known limitations

- Single-organization membership model; no roles beyond "member".
- Offset pagination; no cursor pagination or streaming updates (no SSE).
- Variation values are validated by type, but nested `json` schemas are not.
- SDK keys are stored in plaintext locally; a hosted deployment should keep
  them only in the provider's environment.
- Audit entries are retained indefinitely; no retention policy is implemented.
- No rate limiting on the public evaluation endpoint.
- The seed wipes all collections in `launchdarkly_ref` on every run.

## Top improvements

1. Add SSE/live polling so flag changes propagate to open dashboards.
2. Add role-based access (viewer/editor/admin) and per-environment permissions.
3. Add JSON Schema validation for `json` variations and flag-level salt for
   rollout bucketing.
