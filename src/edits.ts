import type { Edit } from "./base";
import { feed } from "./queries";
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
      async onQueryStarted(edit, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          feed.util.updateQueryData("detail", edit, (draft) => {
            draft.title = edit.title;
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});
