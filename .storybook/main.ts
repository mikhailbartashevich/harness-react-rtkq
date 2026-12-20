import type { StorybookConfig } from "@storybook/react-vite";
const config: StorybookConfig = {
  addons: ["msw-storybook-addon"],
  framework: "@storybook/react-vite",
  stories: [
    "../src/*.stories.tsx",
    ...(process.env.COMPARE_STORIES ? ["../src/variants/*/*.stories.tsx"] : []),
  ],
  staticDirs: ["../public"],
  typescript: { reactDocgen: false },
};
export default config;
