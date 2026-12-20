import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { editor } from "./edits";
import { feed } from "./queries";
export const makeStore = () =>
  configureStore({
    reducer: { work: editor.reducer },
    middleware: (get) => get().concat(editor.middleware),
  });
export function List({ tenant, page }: { tenant: string; page: number }) {
  const { data = [] } = feed.useListQuery({ tenant, page });
  const [rename] = editor.useRenameMutation();
  return (
    <ul>
      {data.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => rename({ ...item, title: "Renamed" })}>
            {item.title}
          </button>
        </li>
      ))}
    </ul>
  );
}
export function App({ store }: { store: ReturnType<typeof makeStore> }) {
  return (
    <Provider store={store}>
      <List tenant="alpha" page={1} />
    </Provider>
  );
}
