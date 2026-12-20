import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const views = "src/views";
mkdirSync(views, { recursive: true });
for (let n = 1; n <= 1200; n++) {
  writeFileSync(
    join(views, `Page${n}.tsx`),
    `import { feed } from "../queries";
import type { editor } from "../edits";

type Selector = ReturnType<typeof feed.endpoints.list.select>;
export interface Page${n} {
  name: "page-${n}";
  row: ReturnType<Selector>;
  rename: typeof editor.endpoints.rename;
}

export function View${n}({ tenant }: { tenant: string }) {
  const { data = [] } = feed.useListQuery({ tenant, page: ${n} });
  return (
    <section>
      {data.map((item) => (
        <span key={item.id}>{item.title}</span>
      ))}
    </section>
  );
}
`,
  );
}
console.log("Generated 1,200 typed React views.");
