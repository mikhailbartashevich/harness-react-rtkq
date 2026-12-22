# RTK-19 · Concurrent optimistic updates

A repeatable coding exercise for React 19, Redux Toolkit Query and TypeScript 7.1.
The API uses injected endpoints, an in-memory transport and two tenants with overlapping item IDs.
No external API or credentials are required.

## Task

Fix cache isolation and optimistic renames in `src/queries.ts` and `src/edits.ts`.
Preserve public signatures, React hooks and strict types. Keep all other files unchanged.

- Distinguish tenant, page and filter. Use tenant-specific Item tags in the form `tenant:id`.
- Update all matching list and detail entries immediately. Do not refetch.
- Restore each previous value on failure. A late response must never undo a newer successful rename.
- Separate stores and tenants must remain independent.

## Run

Use Node.js 24 and npm. The generator adds 1,200 typed views for the compiler and linter.

```sh
npm ci
npm run generate
npm run check
```

The suite covers 63 cases. It includes React server rendering, overlapping edits, isolated stores
and all 48 combinations of completion order and success for three requests.
On the original challenge, 62 tests fail and the render test passes.
A valid patch passes TypeScript, Oxlint, Oxfmt and all tests without modifying the suite.

To format only the changed files, run `npx --no-install oxfmt --write src/edits.ts src/queries.ts`.
