import { api, type Page, type Item } from "./base";

export const itemTag = ({ tenant, id }: Pick<Item, "tenant" | "id">) => ({
  type: "Item" as const,
  id: `${tenant}:${id}`,
});

export const feed = api.injectEndpoints({
  endpoints: (builder) => ({
    list: builder.query<Item[], Page>({
      queryFn: ({ tenant, page, filter }) => ({
        data: [{ tenant, id: page, title: filter ?? tenant }],
      }),
      providesTags: (items) => items?.map(itemTag) ?? [],
    }),
    detail: builder.query<Item, Pick<Item, "tenant" | "id">>({
      queryFn: (args) => ({ data: { ...args, title: args.tenant } }),
      providesTags: (_, __, args) => [itemTag(args)],
    }),
  }),
});
