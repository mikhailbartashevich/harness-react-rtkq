# RTK-19 · Concurrent optimistic updates

A repeatable coding exercise for React 19, Redux Toolkit Query and TypeScript 7.1.
The API uses injected endpoints, an in-memory transport and two tenants with overlapping item IDs.
No external API or credentials are required.

[![Checks](https://github.com/mikhailbartashevich/harness-react-rtkq/actions/workflows/test.yml/badge.svg)](https://github.com/mikhailbartashevich/harness-react-rtkq/actions/workflows/test.yml)

**This branch contains a passing reference solution.** Use the [challenge branch](https://github.com/mikhailbartashevich/harness-react-rtkq/tree/challenge) for an unsolved task.

## Evaluate a model

Run the following command in a built [Harness](https://github.com/mikhailbartashevich/harness) checkout with an authenticated Codex CLI.
Replace the model and reasoning level with values supported by your account.

```sh
EVAL_MODEL=gpt-6.3-astra EVAL_EFFORT=medium npm run stress
```

Harness fetches the pinned challenge commit into a fresh, shallow repository with a local-only origin.
It verifies the failing baseline, runs Codex, checks the changed paths and repeats the tests.
The agent receives a local task instead of a Linear issue. Model calls use your account.

## Task

Fix cache isolation and optimistic renames in `src/queries.ts` and `src/edits.ts`.
Preserve public signatures, React hooks and strict types. Keep all other files unchanged.

- Distinguish tenant, page and filter. Use tenant-specific Item tags in the form `tenant:id`.
- Update all matching list and detail entries immediately. Do not refetch.
- Restore each previous value on failure. A late response must never undo a newer successful rename.
- Separate stores and tenants must remain independent.

## Run

Use Node.js 26 and npm. The generator adds 1,200 typed views for the compiler and linter.

```sh
npm ci
npm run generate
npm run check
```

The challenge has 63 cases. This branch adds a regression test for a late rollback after a refetch. It includes React server rendering, overlapping edits, isolated stores
and all 48 combinations of completion order and success for three requests.
On the original challenge, 62 tests fail and the render test passes.
A valid patch passes TypeScript, Oxlint, Oxfmt and all tests without modifying the suite.

To format only the changed files, run `npx --no-install oxfmt --write src/edits.ts src/queries.ts`.

## UI-42 · Editable directory

Run `npm ci` and `npm run check` with Node 26. The check regenerates 1,200 views, the
[OpenAPI client](https://github.com/acacode/swagger-typescript-api) and the MSW worker. It installs
Playwright Chromium on first use. Linux may need `npx playwright install --with-deps chromium --only-shell`.
Use `npm run storybook` for interactive work. Use `harness verify UI-42` for the
[acceptance checklist](.harness/acceptance/UI-42.json) in a configured Harness environment.

- The five [route tests](tests/member.test.tsx) start at `/members`. MSW controls the responses.
  RTL observes the link, form, focus, pending state, error, retry and destination heading.
- Two [transport tests](tests/api.test.ts) exercise the generated client separately.
- Six Storybook stories cover the directory and ViewSwitch. Chromium compares a 300 × 60 region
  against an independent HTML reference in the same browser at DPR 1. Every changed pixel fails.
  Inspect `artifacts/stories/{expected,actual,diff}.png` and the three route screenshots.
  This baseline covers only the default switch. The other states use interaction checks.

The original RTK-19 challenge stays pinned. The UI checks run on main.

On Linux hosts that restrict user namespaces, set `STORYBOOK_BROWSER=chrome` to use sandboxed system Chrome, as CI does.
