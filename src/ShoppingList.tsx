import { useEffect, useState, type FormEvent } from "react";
import { Plus, ShoppingCart, Trash2 } from "lucide-react";
import { uid, type Command, type State } from "./domain";
import { AccentMarks, IngredientsIllustration } from "./Illustration";
export function ShoppingList({
  s,
  onChange,
}: {
  s: State;
  onChange: (cmd: Command) => Promise<void>;
}) {
  const [label, setLabel] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setOptimistic({});
  }, [s.settings.shoppingList]);
  async function toggle(id: string, checked: boolean) {
    setOptimistic((current) => ({ ...current, [id]: checked }));
    if (!(await run({ type: "shopping", action: "toggle", id, checked })))
      setOptimistic((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
  }
  async function run(cmd: Command) {
    setBusy(true);
    setError("");
    try {
      await onChange(cmd);
      return true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível salvar a lista.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function add(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (await run({ type: "shopping", action: "add", id: uid(), label }))
      setLabel("");
  }
  const list = s.settings.shoppingList ?? [];
  return (
    <section className="panel shopping-panel">
      <div className="panel-heading">
        <h2>
          <ShoppingCart />
          Lista de compras
        </h2>
        <AccentMarks />
      </div>
      <div className="shopping-content">
        {list.length ? (
          <ul className="shopping-items">
            {list.map((item) => (
              <li
                key={item.id}
                className={
                  (optimistic[item.id] ?? item.checked) ? "is-checked" : ""
                }
              >
                <label>
                  <input
                    type="checkbox"
                    checked={optimistic[item.id] ?? item.checked}
                    disabled={busy}
                    onChange={(e) => void toggle(item.id, e.target.checked)}
                  />
                  <span>{item.label}</span>
                </label>
                <button
                  type="button"
                  className="icon-button remove-shopping"
                  aria-label={`Remover ${item.label} da lista`}
                  disabled={busy}
                  onClick={() =>
                    void run({
                      type: "shopping",
                      action: "remove",
                      id: item.id,
                    })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="shopping-empty">
            O que falta na sua cozinha?
            <br />
            Anote os próximos ingredientes.
          </p>
        )}
        <form className="shopping-add" onSubmit={add}>
          <input
            aria-label="Novo item da lista de compras"
            placeholder="Adicionar à lista…"
            required
            maxLength={200}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <button
            className="icon-button"
            aria-label="Adicionar item à lista de compras"
            disabled={busy || !label.trim()}
          >
            <Plus size={20} />
          </button>
        </form>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <IngredientsIllustration />
      <p className="shopping-help">
        Lista manual · não altera estoque ou caixa.
      </p>
    </section>
  );
}
