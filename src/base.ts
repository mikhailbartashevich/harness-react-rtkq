import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
export type Item = { id: number; tenant: string; title: string };
export type Page = { tenant: string; page: number; filter?: string };
export type Edit = Pick<Item, "tenant" | "id" | "title">;
export const api = createApi({
  reducerPath: "work",
  baseQuery: fakeBaseQuery<string>(),
  tagTypes: ["Item"],
  endpoints: () => ({}),
});
