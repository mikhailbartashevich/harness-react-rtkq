import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse, delay } from "msw";
import { AppRoutes } from "./AppRoutes";
const meta = {
  title: "Routes/Directory",
  component: AppRoutes,
  render: () => (
    <MemoryRouter initialEntries={["/members"]}>
      <AppRoutes />
    </MemoryRouter>
  ),
} satisfies Meta<typeof AppRoutes>;
export default meta;
function scenario(status: number): StoryObj<typeof meta> {
  return {
    parameters: {
      msw: [
        http.get("https://directory.test/members", () =>
          HttpResponse.json({ items: [{ id: "42", name: "Ada" }] }),
        ),
        http.patch("https://directory.test/members/42", async ({ request }) => {
          const body = (await request.json()) as { name: string };
          await delay(350);
          return status === 200
            ? HttpResponse.json({ id: "42", name: body.name })
            : HttpResponse.json({ message: "Failed" }, { status });
        }),
      ],
    },
  };
}
export const Success = scenario(200);
export const Conflict = scenario(412);
export const Failure = scenario(500);
