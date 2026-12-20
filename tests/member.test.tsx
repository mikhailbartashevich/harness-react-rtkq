// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { AppRoutes } from "../src/AppRoutes";

const list = "https://directory.test/members";
const member = list + "/42";
const success = () => HttpResponse.json({ id: "42", name: "Grace" });
const failure = (status: number) => HttpResponse.json({ message: "Unavailable" }, { status });
const server = setupServer(
  http.get(list, () => HttpResponse.json({ items: [{ id: "42", name: "Ada" }] })),
  http.patch(member, success),
);
const save = () => screen.getByRole("button", { name: "Save" });
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

function start() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/members"]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return user;
}
async function edit(name = "Grace") {
  const user = start();
  await user.click(await screen.findByRole("link", { name: "Edit Ada" }));
  const field = await screen.findByRole("textbox", { name: "Name" });
  expect(field).toHaveValue("Ada");
  await user.clear(field);
  await user.type(field, name);
  return { user, field };
}
it("shows an unavailable directory instead of an edit link", async () => {
  server.use(http.get(list, () => failure(503)));
  start();
  expect(await screen.findByRole("alert")).toHaveTextContent("Directory unavailable");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
it("requires a nonblank name and returns focus to the field", async () => {
  const { user, field } = await edit("   ");
  await user.click(save());
  expect(await screen.findByRole("alert")).toHaveTextContent("Required");
  await waitFor(() => expect(field).toHaveFocus());
  expect(save()).toBeEnabled();
});
it("locks Save while pending and shows the name returned by the server", async () => {
  const gate = Promise.withResolvers<void>();
  server.use(
    http.patch(member, async () => {
      await gate.promise;
      return success();
    }),
  );
  const { user, field } = await edit("  grace  ");
  try {
    await user.click(save());
    expect(save()).toBeDisabled();
    expect(field).toHaveValue("  grace  ");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  } finally {
    gate.resolve();
  }
  expect(await screen.findByRole("heading", { name: "Saved Grace" })).toBeVisible();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});
it("retains input and blocks overwrite on a version conflict", async () => {
  server.use(http.patch(member, () => failure(412)));
  const { user, field } = await edit();
  await user.click(save());
  expect(await screen.findByRole("alert")).toHaveTextContent("Version conflict");
  expect(field).toHaveValue("Grace");
  expect(save()).toBeDisabled();
});
it("allows retry after an error without retyping", async () => {
  server.use(http.patch(member, () => failure(500), { once: true }));
  const { user, field } = await edit();
  await user.click(save());
  expect(await screen.findByRole("alert")).toHaveTextContent("Save failed");
  expect(field).toHaveValue("Grace");
  await waitFor(() => expect(field).toHaveFocus());
  expect(save()).toBeEnabled();
  await user.click(save());
  expect(await screen.findByRole("heading", { name: "Saved Grace" })).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
