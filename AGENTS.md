Use Node 26. Read the ticket and its acceptance file before editing. Run npm run typecheck first to generate fixtures.
For a route change, start at a real route. Supply MSW responses, use userEvent and verify rendered UI states.
Keep transport assertions in tests/api.test.ts. Edit openapi.json and regenerate the client. Never edit generated files.
For visual changes, inspect the existing stories and the independent reference in scripts/visual.ts.
Keep approved expectations fixed. Run npm run check and report any unverified requirement.
