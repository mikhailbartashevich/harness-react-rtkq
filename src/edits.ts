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

        const affected = feed.util.selectInvalidatedBy(getState(), [tag]);
        for (const { endpointName, originalArgs } of affected) {
          if (endpointName !== "list" && endpointName !== "detail") continue;
          const select = feed.endpoints[endpointName].select(originalArgs);
          const { requestId } = select(getState());
          const patch =
            endpointName === "list"
              ? dispatch(
                  feed.util.updateQueryData("list", originalArgs, (items) => {
                    for (const item of items) {
                      if (item.tenant === edit.tenant && item.id === edit.id)
                        item.title = edit.title;
                    }
                  }),
                )
              : dispatch(
                  feed.util.updateQueryData("detail", originalArgs, (item) => {
                    item.title = edit.title;
                  }),
                );
          // A new server response owns a different snapshot.
          rename.undo.push(() => {
            if (select(getState()).requestId === requestId) patch.undo();
          });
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
