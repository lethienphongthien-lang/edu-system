# edu-system

Monorepo for the school's digital education systems. One repository, one lockfile, shared tooling and shared code.

| | Path | Package | Description |
|---|---|---|---|
| App | [apps/doan](apps/doan) | `@edu/doan` | Youth Union portal: members, activities, QR attendance, scoring, points game. Next.js, Prisma, PostgreSQL (schema `public`). |
| App | [apps/educonnect](apps/educonnect) | `@edu/educonnect` | School management and digital learning platform. Next.js, Prisma, PostgreSQL (schema `edu`). |
| Package | [packages/utils](packages/utils) | `@edu/utils` | Shared pure helpers (Vietnamese text folding, slugs). |
| Package | [packages/tsconfig](packages/tsconfig) | `@edu/tsconfig` | Shared TypeScript base configs (`base.json`, `nextjs.json`). |

## Layout

```
edu-system/
├── apps/
│   ├── doan/              Next.js app (code only)
│   └── educonnect/        Next.js app (code only)
├── packages/              shared code, imported as @edu/<name>
├── docs/
│   ├── doan/              documentation of each app
│   └── educonnect/
├── .github/workflows/     all CI/CD, one file per app (path-filtered)
├── docker-compose.yml     local PostgreSQL + MinIO
├── Makefile               shortcuts (make help)
├── turbo.json             task pipeline (build, typecheck, lint, test)
└── package.json           npm workspaces + root scripts
```

## Getting started

Requires Node 22+ and npm 11.

```bash
npm install                 # once, at the repo root, installs every workspace
npm run dev:doan            # http://localhost:3000
npm run dev:educonnect
npm run typecheck           # all workspaces, cached by Turborepo
npm test
npm run build
```

Run a script in one workspace: `npm run <script> -w @edu/doan`.
Each app keeps its own `.env` (see its `.env.example`) and its own deployment config
(Vercel Root Directory: `apps/doan` and `apps/educonnect`).

## Conventions

- **Shared code goes in `packages/`**, never copied between apps. A package exports TypeScript source
  directly; an app that uses it lists it in `transpilePackages` in `next.config.ts`.
- **One database, two Postgres schemas.** Doan owns `public`, EduConnect owns `edu`. EduConnect generates its
  Prisma schema from `apps/doan/prisma/schema.prisma` (`npm run db:schema -w @edu/educonnect`), so there is a
  single source of truth for the shared tables. See `apps/educonnect/docs/db-dung-chung.md`.
- **Each app has its own Prisma client** (`install-strategy=nested` in `.npmrc`), so the two generated clients
  never overwrite each other.
- Workflows are prefixed with the app name (`doan-*`, `educonnect-*`) and only run when relevant paths change.
