import type { Edit } from "./base";
import { feed, itemTag } from "./queries";

type Rename = { failed: boolean; undo: Array<() => void> };
const pending = new WeakMap<object, Map<string, Rename[]>>();

export const transport = {
  async save(edit: Edit): Promise<boolean> {
    return Boolean(edit.title);
  },
};
export const editor = feed.injectEndpoints({
  endpoints: (builder) => ({
    rename: builder.mutation<Edit, Edit>({
      async queryFn(edit) {
        return (await transport.save(edit)) ? { data: edit } : { error: "conflict" };
      },
      async onQueryStarted(edit, { dispatch, getState, queryFulfilled }) {
        const tag = itemTag(edit);
        const byItem = pending.get(dispatch) ?? new Map<string, Rename[]>();
        pending.set(dispatch, byItem);
        const history = byItem.get(tag.id) ?? [];
        byItem.set(tag.id, history);
        const rename: Rename = { failed: false, undo: [] };
        history.push(rename);

        for (const { endpointName, originalArgs } of feed.util.selectInvalidatedBy(getState(), [
          tag,
        ])) {
          if (endpointName === "list") {
            rename.undo.push(
              dispatch(
                feed.util.updateQueryData("list", originalArgs, (items) => {
                  for (const item of items) {
                    if (item.tenant === edit.tenant && item.id === edit.id) item.title = edit.title;
                  }
                }),
              ).undo,
            );
          } else if (endpointName === "detail") {
            rename.undo.push(
              dispatch(
                feed.util.updateQueryData("detail", originalArgs, (item) => {
                  item.title = edit.title;
                }),
              ).undo,
            );
          }
        }

        try {
          await queryFulfilled;
          // A successful rename supersedes all earlier requests.
          history.splice(0, history.indexOf(rename) + 1);
        } catch {
          rename.failed = true;
          // Undo failed requests only when no newer title hides them.
          while (history.at(-1)?.failed) {
            for (const undo of history.pop()?.undo ?? []) undo();
          }
        }
        if (!history.length && byItem.get(tag.id) === history) byItem.delete(tag.id);
      },
    }),
  }),
});
