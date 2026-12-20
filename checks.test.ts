import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App, makeStore } from "./src/App";
import type { Page } from "./src/base";
import { editor, transport } from "./src/edits";
import { feed } from "./src/queries";

const a = { tenant: "alpha", page: 1 };
const b = { tenant: "beta", page: 1 };
const filtered = { ...a, filter: "urgent" };
const other = { ...a, page: 2 };
let store: ReturnType<typeof makeStore>;
const list = (arg: Page) => feed.endpoints.list.select(arg)(store.getState()).data?.[0];
const detail = (tenant = "alpha") =>
  feed.endpoints.detail.select({ tenant, id: 1 })(store.getState()).data;
const edit = (title: string) =>
  store.dispatch(editor.endpoints.rename.initiate({ tenant: "alpha", id: 1, title }));
function deferred() {
  let finish!: (ok: boolean) => void;
  const wait = new Promise<boolean>((resolve) => {
    finish = resolve;
  });
  vi.spyOn(transport, "save").mockReturnValueOnce(wait);
  return finish;
}
beforeEach(async () => {
  store = makeStore();
  for (const page of [a, b, filtered, other])
    await store.dispatch(feed.endpoints.list.initiate(page));
  for (const tenant of ["alpha", "beta"])
    await store.dispatch(feed.endpoints.detail.initiate({ tenant, id: 1 }));
});
afterEach(() => {
  store.dispatch(feed.util.resetApiState());
  vi.restoreAllMocks();
});
it("partitions tenant, page and filter keys", () => {
  expect([list(a)?.title, list(b)?.title, list(filtered)?.title, list(other)?.id]).toEqual([
    "alpha",
    "beta",
    "urgent",
    2,
  ]);
});
it("renders the populated React 19 view", () => {
  expect(renderToString(createElement(App, { store }))).toContain("alpha");
});
it("scopes item tags to one tenant", () => {
  const affected = feed.util.selectInvalidatedBy(store.getState(), [
    { type: "Item", id: "alpha:1" },
  ]);
  expect(affected.map((q) => q.endpointName).sort()).toEqual(["detail", "list", "list"]);
});
it("updates every matching cache immediately and restores distinct snapshots on error", async () => {
  const finish = deferred();
  const pending = edit("new");
  const now = [
    list(a)?.title,
    list(filtered)?.title,
    detail()?.title,
    list(other)?.title,
    list(b)?.title,
    detail("beta")?.title,
  ];
  finish(false);
  await pending;
  expect(now).toEqual(["new", "new", "new", "alpha", "beta", "beta"]);
  expect([list(a)?.title, list(filtered)?.title, detail()?.title]).toEqual([
    "alpha",
    "urgent",
    "alpha",
  ]);
});
it("does not undo a later successful rename", async () => {
  const finish = deferred();
  const old = edit("first");
  await edit("second").unwrap();
  finish(false);
  await old;
  expect([list(a)?.title, list(filtered)?.title, detail()?.title]).toEqual([
    "second",
    "second",
    "second",
  ]);
});
it("restores original values when both overlapping requests fail in request order", async () => {
  const first = deferred(),
    second = deferred();
  const old = edit("first"),
    recent = edit("second");
  first(false);
  await old;
  const middle = detail()?.title;
  second(false);
  await recent;
  expect(middle).toBe("second");
  expect([list(a)?.title, list(filtered)?.title, detail()?.title]).toEqual([
    "alpha",
    "urgent",
    "alpha",
  ]);
});
for (const firstOk of [true, false]) {
  for (const secondOk of [true, false]) {
    for (const reversed of [true, false]) {
      it(`resolves overlap first=${firstOk} second=${secondOk} reversed=${reversed}`, async () => {
        const first = deferred(),
          second = deferred();
        const old = edit("A"),
          current = edit("B");
        if (reversed) {
          second(secondOk);
          await current;
          expect(detail()?.title).toBe(secondOk ? "B" : "A");
          first(firstOk);
          await old;
        } else {
          first(firstOk);
          await old;
          expect(detail()?.title).toBe("B");
          second(secondOk);
          await current;
        }
        const final = secondOk ? "B" : firstOk ? "A" : undefined;
        expect([detail()?.title, list(a)?.title, list(filtered)?.title, list(b)?.title]).toEqual([
          final ?? "alpha",
          final ?? "alpha",
          final ?? "urgent",
          "beta",
        ]);
      });
    }
  }
}
it("keeps overlapping updates to the same ID in two stores independent", async () => {
  const alternate = makeStore();
  try {
    await alternate.dispatch(feed.endpoints.detail.initiate({ tenant: "alpha", id: 1 }));
    const finish = deferred();
    const old = edit("local");
    await alternate
      .dispatch(editor.endpoints.rename.initiate({ tenant: "alpha", id: 1, title: "other" }))
      .unwrap();
    finish(false);
    await old;
    expect(detail()?.title).toBe("alpha");
    expect(
      feed.endpoints.detail.select({ tenant: "alpha", id: 1 })(alternate.getState()).data?.title,
    ).toBe("other");
  } finally {
    alternate.dispatch(feed.util.resetApiState());
  }
});
for (const order of ["012", "021", "102", "120", "201", "210"]) {
  for (let mask = 0; mask < 8; mask++) {
    it(`keeps the newest surviving title for order ${order} and success mask ${mask}`, async () => {
      const ids = [0, 1, 2];
      const complete = ids.map(() => deferred());
      const updates = ids.map((n) => edit(`title-${n}`));
      const visible = new Set(ids);
      for (const index of [...order].map(Number)) {
        const ok = Boolean(mask & (1 << index));
        complete[index](ok);
        await updates[index];
        if (!ok) visible.delete(index);
        const title = visible.size ? `title-${Math.max(...visible)}` : undefined;
        expect([detail()?.title, list(a)?.title, list(filtered)?.title, list(b)?.title]).toEqual([
          title ?? "alpha",
          title ?? "alpha",
          title ?? "urgent",
          "beta",
        ]);
      }
    });
  }
}
