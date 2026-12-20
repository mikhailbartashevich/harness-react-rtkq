import { expect, it } from "vitest";
import { Api } from "../src/Api";

const baseUrl = "https://directory.test";
it("encodes search and pagination in the generated GET", async () => {
  const api = new Api({
    baseUrl,
    customFetch: async (input, init) => {
      const request = new Request(input, init);
      expect(request.method).toBe("GET");
      expect(request.url).toBe(baseUrl + "/members?q=A%26B&cursor=%2B%2F");
      return Response.json({ items: [], next: "2" });
    },
  });
  const page = await api.members.searchMembers({ q: "A&B", cursor: "+/" });
  expect(page.data).toEqual({ items: [], next: "2" });
});
it("sends a conditional JSON PATCH and exposes a conflict", async () => {
  const api = new Api({
    baseUrl,
    customFetch: async (input, init) => {
      const request = new Request(input, init);
      expect(request.url).toBe(baseUrl + "/members/42");
      expect(request.method).toBe("PATCH");
      expect(request.headers.get("if-match")).toBe('"v1"');
      expect(request.headers.get("content-type")).toBe("application/json");
      expect(await request.json()).toEqual({ name: "Grace" });
      return Response.json({ message: "Stale" }, { status: 412 });
    },
  });
  await expect(
    api.members.updateMember("42", { name: "Grace" }, { headers: { "If-Match": '"v1"' } }),
  ).rejects.toMatchObject({ status: 412, error: { message: "Stale" } });
});
