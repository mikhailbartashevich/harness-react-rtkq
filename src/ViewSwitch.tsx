import { Rail, Segment } from "./kit";
import type { KeyboardEvent } from "react";
type Option = { id: string; label: string; disabled?: boolean };
type Props = {
  items: readonly Option[];
  value: string;
  onChange: (id: string) => void;
  dir?: "ltr" | "rtl";
};
export function ViewSwitch({ items, value, onChange, dir = "ltr" }: Props) {
  const active = items.filter((item) => !item.disabled);
  const stop = active.find((item) => item.id === value) ?? active[0];
  function choose(id: string) {
    if (id !== value) onChange(id);
  }
  function move(event: KeyboardEvent<HTMLButtonElement>, item: Option) {
    const horizontal = dir === "rtl" ? -1 : 1;
    const steps: Record<string, number> = {
      ArrowRight: horizontal,
      ArrowLeft: -horizontal,
      ArrowUp: -1,
      ArrowDown: 1,
    };
    const count = active.length;
    let next = active.indexOf(item);
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else if (Object.hasOwn(steps, event.key)) next = (next + steps[event.key] + count) % count;
    else return;
    event.preventDefault();
    const target = active[next];
    event.currentTarget.parentElement?.querySelectorAll("button")[items.indexOf(target)].focus();
    choose(target.id);
  }
  return (
    <Rail role="radiogroup" aria-label="View" dir={dir}>
      {items.map((item) => (
        <Segment
          key={item.id}
          role="radio"
          aria-checked={item.id === value}
          disabled={item.disabled}
          tabIndex={stop === item ? 0 : -1}
          onKeyDown={(event) => move(event, item)}
          onClick={() => choose(item.id)}
        >
          {item.label}
        </Segment>
      ))}
    </Rail>
  );
}
export default ViewSwitch;
