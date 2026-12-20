import { api, type Item, type Page } from "./base";

export const feed = api.injectEndpoints({
  endpoints: (builder) => ({
    list: builder.query<Item[], Page>({
      queryFn: ({ tenant, page, filter }) => ({
        data: [{ tenant, id: page, title: filter ?? tenant }],
      }),
      serializeQueryArgs: ({ queryArgs }) => ({ page: queryArgs.page }),
      providesTags: (items) => items?.map(({ id }) => ({ type: "Item" as const, id })) ?? [],
    }),
    detail: builder.query<Item, Pick<Item, "tenant" | "id">>({
      queryFn: (args) => ({ data: { ...args, title: args.tenant } }),
      providesTags: (_, __, { id }) => [{ type: "Item", id }],
    }),
  }),
});
