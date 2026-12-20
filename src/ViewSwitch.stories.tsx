import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ComponentProps } from "react";
import { ViewSwitch } from "./ViewSwitch";
function Controlled(props: ComponentProps<typeof ViewSwitch>) {
  const [value, setValue] = useState(props.value);
  return <ViewSwitch {...props} value={value} onChange={setValue} />;
}
const meta = {
  title: "Components/ViewSwitch",
  component: ViewSwitch,
  args: {
    items: [
      { id: "l", label: "List" },
      { id: "b", label: "Board", disabled: true },
      { id: "g", label: "Grid" },
    ],
    value: "l",
    onChange: () => {},
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof ViewSwitch>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Rtl: Story = { args: { dir: "rtl", value: "g" } };
export const Empty: Story = { args: { items: [] } };
