import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { preview } from "vite";
import { chromium, type Page } from "playwright";
import { compare } from "./visual.ts";

const folder = "artifacts/stories";
mkdirSync(folder, { recursive: true });
const entries = Object.values(
  JSON.parse(readFileSync("storybook-static/index.json", "utf8")).entries,
) as { id: string; importPath: string; exportName: string }[];
const server = await preview({
  configFile: false,
  build: { outDir: "storybook-static" },
  preview: { host: "127.0.0.1", port: 0 },
});
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch({
  chromiumSandbox: true,
  channel: process.env.STORYBOOK_BROWSER,
});
const checks: Record<string, boolean> = {};
async function open(page: Page, id: string) {
  await page.goto(base + "iframe.html?id=" + encodeURIComponent(id) + "&viewMode=story");
  await page.waitForSelector("#storybook-root > *", { state: "attached" });
}
async function inspect(prefix: string, dir: string) {
  const context = await browser.newContext({
    viewport: { width: 480, height: 550 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4500);
  try {
    await open(page, prefix + "--default");
    const list = page.getByRole("radio", { name: "List" });
    const grid = page.getByRole("radio", { name: "Grid" });
    await list.waitFor();
    const pixels = await compare(page, dir);
    const initial =
      (await list.isChecked()) && (await page.getByRole("radio", { name: "Board" }).isDisabled());
    await grid.click();
    const changed = await grid.isChecked();
    await grid.press("ArrowRight");
    const keyboard = await list.isChecked();
    await open(page, prefix + "--rtl");
    await grid.waitFor();
    const rtl =
      (await grid.isChecked()) &&
      (await page.getByRole("radiogroup").getAttribute("dir")) === "rtl";
    await list.click();
    const rtlChanged = await list.isChecked();
    await open(page, prefix + "--empty");
    await page.getByRole("radiogroup").waitFor();
    const empty = (await page.getByRole("radio").count()) === 0;
    return { pixels, initial, changed, keyboard, rtl, rtlChanged, empty };
  } finally {
    await context.close();
  }
}
try {
  if (process.env.COMPARE_STORIES) {
    const variants = entries.filter(
      (e) => e.importPath.includes("/variants/") && e.id.endsWith("--default"),
    );
    const results: Record<string, unknown> = {};
    for (const entry of variants) {
      const key = entry.importPath.split("/").at(-2)!;
      const dest = join(folder, key);
      mkdirSync(dest, { recursive: true });
      try {
        results[key] = await inspect(entry.id.slice(0, -9), dest);
      } catch (error) {
        console.error(key, String(error).slice(0, 200));
        results[key] = { render: false };
      }
    }
    writeFileSync(join(folder, "variants.json"), JSON.stringify(results, null, 2));
  } else {
    const { pixels, ...states } = await inspect("components-viewswitch", folder);
    console.log({ pixels, ...states });
    checks["view-pixels"] = pixels === 0;
    checks["view-keyboard"] = Object.values(states).every(Boolean);
    for (const mode of ["success", "failure", "conflict"]) {
      const page = await browser.newPage();
      page.setDefaultTimeout(6000);
      page.on("pageerror", (error) => console.error(error.message.slice(0, 200)));
      await open(page, "routes-directory--" + mode);
      await page.getByRole("link", { name: "Edit Ada" }).click();
      const field = page.getByLabel("Name");
      await field.fill("Grace");
      const button = page.getByRole("button", { name: "Save" });
      await button.click();
      if (mode === "success") {
        await page.getByRole("heading", { name: "Saved Grace" }).waitFor();
        checks[mode] = true;
      } else {
        await page
          .getByRole("alert")
          .filter({ hasText: mode === "conflict" ? "Version conflict" : "Save failed" })
          .waitFor();
        checks[mode] =
          (await field.inputValue()) === "Grace" &&
          (await button.isDisabled()) === (mode === "conflict");
      }
      await page.screenshot({ path: join(folder, mode + ".png") });
      await page.close();
    }
    console.log(checks);
    if (!Object.values(checks).every(Boolean))
      throw Error("Story acceptance failed. See artifacts/stories");
    writeFileSync(join(folder, "results.json"), JSON.stringify(checks));
  }
} finally {
  await browser.close();
  await server.close();
}
