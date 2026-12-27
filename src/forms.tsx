import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type ReactElement,
} from "react";
import { Plus, Trash2, Save, Check, Info } from "lucide-react";
import {
  CATEGORIES,
  METHODS,
  UNITS,
  calculateTotal,
  errorMessage,
  itemSchema,
  money,
  moneyInput,
  inputMoney,
  paid,
  balance,
  today,
  uid,
  type State,
  type Order,
  type Item,
  type Product,
  type Customer,
  type Command,
  type Payment,
  type Transaction,
} from "./domain";
export type SaveCommand = (cmd: Command) => Promise<void>;
export function Field({
  label,
  children,
  hint,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  wide?: boolean;
}) {
  const controlId = useId(),
    hintId = controlId + "-hint";
  return (
    <div className={"field" + (wide ? " wide" : "")}>
      <label htmlFor={controlId}>{label}</label>
      {Children.map(children, (child) =>
        isValidElement(child) &&
        ["input", "select", "textarea"].includes(String(child.type))
          ? cloneElement(
              child as ReactElement<{
                id?: string;
                "aria-describedby"?: string;
              }>,
              { id: controlId, "aria-describedby": hint ? hintId : undefined },
            )
          : child,
      )}
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}
export function Form({
  children,
  onSubmit,
  submit = "Salvar",
  footer,
}: {
  children: ReactNode;
  onSubmit: () => Promise<void>;
  submit?: string;
  footer?: ReactNode;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function run(e: FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await onSubmit();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form onSubmit={run}>
      {children}
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <div className="form-actions">
        {footer}
        <button className="button primary" disabled={busy} type="submit">
          <Save size={17} />
          {busy ? "Salvando…" : submit}
        </button>
      </div>
    </form>
  );
}
export function CustomerForm({
  value,
  onSave,
}: {
  value?: Customer;
  onSave: SaveCommand;
}) {
  const [v, setV] = useState<Customer>(
    value ?? {
      id: uid(),
      name: "",
      phone: "",
      address: "",
      notes: "",
      archived: false,
    },
  );
  return (
    <Form onSubmit={() => onSave({ type: "customer", value: v })}>
      <p className="muted">
        Cadastre apenas o que for útil para atender essa pessoa.
      </p>
      <div className="form-grid">
        <Field label="Nome">
          <input
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
            maxLength={200}
            autoComplete="name"
          />
        </Field>
        <Field label="Telefone com DDD">
          <input
            type="tel"
            value={v.phone}
            onChange={(e) => setV({ ...v, phone: e.target.value })}
            autoComplete="tel"
            placeholder="(11) 99999-9999"
          />
        </Field>
        <Field wide label="Endereço (opcional)">
          <input
            value={v.address}
            onChange={(e) => setV({ ...v, address: e.target.value })}
            autoComplete="street-address"
          />
        </Field>
        <Field wide label="Observações">
          <textarea
            value={v.notes}
            onChange={(e) => setV({ ...v, notes: e.target.value })}
            maxLength={4000}
          />
        </Field>
      </div>
    </Form>
  );
}
export function ProductForm({
  value,
  onSave,
}: {
  value?: Product;
  onSave: SaveCommand;
}) {
  const [v, setV] = useState<Product>(
    value ?? {
      id: uid(),
      name: "",
      category: "Bolos",
      unit: "unidade",
      price: 0,
      cost: null,
      archived: false,
    },
  );
  const [price, setPrice] = useState(value ? inputMoney(value.price) : ""),
    [cost, setCost] = useState(
      value?.cost != null ? inputMoney(value.cost) : "",
    );
  return (
    <Form
      onSubmit={() =>
        onSave({
          type: "product",
          value: {
            ...v,
            price: moneyInput(price),
            cost: cost.trim() ? moneyInput(cost) : null,
          },
        })
      }
    >
      <p className="muted">
        Seu catálogo facilita os próximos pedidos. Receitas e estoque ficam para
        uma próxima versão.
      </p>
      <div className="form-grid">
        <Field wide label="Nome do produto">
          <input
            required
            maxLength={200}
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
            placeholder="Ex.: Bolo de cenoura"
          />
        </Field>
        <Field label="Categoria">
          <input
            list="categories"
            value={v.category}
            onChange={(e) => setV({ ...v, category: e.target.value })}
          />
          <datalist id="categories">
            {["Bolos", "Doces", "Salgados", "Outros"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
        </Field>
        <Field label="Vendido por">
          <select
            value={v.unit}
            onChange={(e) =>
              setV({ ...v, unit: e.target.value as Product["unit"] })
            }
          >
            {UNITS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </Field>
        <Field label="Preço de venda (R$)">
          <input
            required
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0,00"
          />
        </Field>
        <Field
          label="Custo por medida (R$, opcional)"
          hint="Estimativa manual, usada na margem do pedido."
        >
          <input
            inputMode="decimal"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="Não informado"
          />
        </Field>
      </div>
    </Form>
  );
}
type DraftItem = {
  id: string;
  productId?: string;
  description: string;
  quantity: string;
  unit: Item["unit"];
  price: string;
  cost: string;
};
const blankItem = (): DraftItem => ({
  id: uid(),
  description: "",
  quantity: "1",
  unit: "unidade",
  price: "",
  cost: "",
});
export function OrderForm({
  s,
  value,
  quick = false,
  onSave,
}: {
  s: State;
  value?: Order;
  quick?: boolean;
  onSave: SaveCommand;
}) {
  const [orderId] = useState(value?.id ?? uid());
  const [items, setItems] = useState<DraftItem[]>(
    value
      ? value.items.map((i) => ({
          ...i,
          quantity: i.quantity.replace(".", ","),
          price: inputMoney(i.price),
          cost: i.cost === null ? "" : inputMoney(i.cost),
        }))
      : [blankItem()],
  );
  const [client, setClient] = useState(value?.customerId ?? ""),
    [date, setDate] = useState(value?.date ?? today()),
    [time, setTime] = useState(value?.time ?? ""),
    [discount, setDiscount] = useState(inputMoney(value?.discount ?? 0)),
    [fee, setFee] = useState(inputMoney(value?.deliveryFee ?? 0)),
    [fulfillment, setFulfillment] = useState<Order["fulfillment"]>(
      value?.fulfillment ?? "Retirada",
    ),
    [address, setAddress] = useState(value?.address ?? ""),
    [notes, setNotes] = useState(value?.notes ?? ""),
    [signal, setSignal] = useState(""),
    [received, setReceived] = useState(quick),
    [method, setMethod] = useState<Payment["method"]>("Pix");
  function parsed(): Item[] {
    return items.map((i) =>
      itemSchema.parse({
        ...i,
        description: i.description.trim(),
        quantity: i.quantity.replace(",", "."),
        price: moneyInput(i.price),
        cost: i.cost.trim() ? moneyInput(i.cost) : null,
      }),
    );
  }
  let total: number | null = null;
  try {
    total = calculateTotal(parsed(), moneyInput(discount), moneyInput(fee));
  } catch {
    /* Form validates on submit. */
  }
  function update(index: number, patch: Partial<DraftItem>) {
    setItems(items.map((i, n) => (n === index ? { ...i, ...patch } : i)));
  }
  async function save() {
    const lines = parsed(),
      sum = calculateTotal(lines, moneyInput(discount), moneyInput(fee));
    const now = new Date().toISOString();
    const amount =
      quick && received ? sum : signal.trim() ? moneyInput(signal) : 0;
    const order: Order = {
      id: orderId,
      number:
        value?.number ?? Math.max(0, ...s.orders.map((o) => o.number)) + 1,
      customerId: client || null,
      items: lines,
      date,
      time,
      deliveredDate: quick ? date : (value?.deliveredDate ?? null),
      status: quick ? "Entregue" : (value?.status ?? "Confirmado"),
      fulfillment,
      address,
      notes,
      discount: moneyInput(discount),
      deliveryFee: moneyInput(fee),
      total: sum,
      createdAt: value?.createdAt ?? now,
      updatedAt: now,
      history: value?.history ?? [],
    };
    if (quick && date > today())
      throw new Error(
        "A venda rápida representa uma entrega já realizada. Escolha uma data até hoje.",
      );
    await onSave({
      type: "order",
      value: order,
      expectedUpdatedAt: value?.updatedAt,
      signal: amount
        ? { amount, date: quick ? date : today(), method }
        : undefined,
    });
  }
  return (
    <Form
      onSubmit={save}
      submit={
        value
          ? "Salvar alterações"
          : quick
            ? "Registrar venda"
            : "Criar encomenda"
      }
    >
      <div className="form-grid">
        <Field wide label="Cliente (opcional)">
          <select value={client} onChange={(e) => setClient(e.target.value)}>
            <option value="">Sem cliente cadastrado</option>
            {s.customers
              .filter((c) => !c.archived || c.id === client)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || c.phone || "Cliente sem nome"}
                </option>
              ))}
          </select>
        </Field>
        <Field label={quick ? "Data da venda" : "Data prevista"}>
          <input
            type="date"
            required
            max={quick ? today() : undefined}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        {!quick && (
          <Field label="Horário (opcional)">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </Field>
        )}
      </div>
      <div className="section-label">O que vamos preparar?</div>
      <div className="item-edit-list">
        {items.map((item, index) => (
          <div className="item-editor" key={item.id}>
            <div className="item-heading">
              <strong>Item {index + 1}</strong>
              {items.length > 1 && (
                <button
                  type="button"
                  className="icon-button danger-text"
                  aria-label={`Remover item ${index + 1}`}
                  onClick={() => setItems(items.filter((_, n) => n !== index))}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
            <div className="form-grid">
              <Field wide label={`Produto do catálogo · item ${index + 1}`}>
                <select
                  value={item.productId ?? ""}
                  onChange={(e) => {
                    const p = s.products.find((p) => p.id === e.target.value);
                    update(
                      index,
                      p
                        ? {
                            productId: p.id,
                            description: p.name,
                            unit: p.unit,
                            price: inputMoney(p.price),
                            cost: p.cost === null ? "" : inputMoney(p.cost),
                          }
                        : { productId: undefined },
                    );
                  }}
                >
                  <option value="">Item personalizado</option>
                  {s.products
                    .filter((p) => !p.archived || p.id === item.productId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field wide label={`Descrição · item ${index + 1}`}>
                <input
                  required
                  maxLength={200}
                  value={item.description}
                  onChange={(e) =>
                    update(index, { description: e.target.value })
                  }
                  placeholder="Ex.: Bolo de chocolate com morangos"
                />
              </Field>
              <Field label={`Quantidade · item ${index + 1}`}>
                <input
                  required
                  inputMode="decimal"
                  value={item.quantity}
                  onChange={(e) => update(index, { quantity: e.target.value })}
                />
              </Field>
              <Field label={`Medida · item ${index + 1}`}>
                <select
                  value={item.unit}
                  onChange={(e) =>
                    update(index, { unit: e.target.value as Item["unit"] })
                  }
                >
                  {UNITS.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </Field>
              <Field label={`Preço por medida (R$) · item ${index + 1}`}>
                <input
                  required
                  inputMode="decimal"
                  value={item.price}
                  onChange={(e) => update(index, { price: e.target.value })}
                  placeholder="0,00"
                />
              </Field>
              <Field
                label={`Custo por medida (R$, opcional) · item ${index + 1}`}
              >
                <input
                  inputMode="decimal"
                  value={item.cost}
                  onChange={(e) => update(index, { cost: e.target.value })}
                  placeholder="Não informado"
                />
              </Field>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="button subtle"
        onClick={() => setItems([...items, blankItem()])}
        disabled={items.length >= 100}
      >
        <Plus size={17} />
        Adicionar item
      </button>
      <details
        className="form-details"
        open={
          !!value?.notes ||
          !!value?.deliveryFee ||
          !!value?.discount ||
          value?.fulfillment === "Entrega"
        }
      >
        <summary>Entrega, desconto e observações</summary>
        <div className="form-grid">
          <Field label="Como será entregue?">
            <select
              value={fulfillment}
              onChange={(e) =>
                setFulfillment(e.target.value as Order["fulfillment"])
              }
            >
              <option>Retirada</option>
              <option>Entrega</option>
            </select>
          </Field>
          <Field label="Taxa de entrega (R$)">
            <input
              inputMode="decimal"
              required
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </Field>
          <Field label="Desconto (R$)">
            <input
              inputMode="decimal"
              required
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </Field>
          {fulfillment === "Entrega" && (
            <Field wide label="Endereço (opcional)">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={4000}
              />
            </Field>
          )}
          <Field wide label="Observações do pedido">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={4000}
              placeholder="Sabor, recheio, decoração, cuidados na entrega…"
            />
          </Field>
        </div>
      </details>
      {!value && (
        <div className="payment-box">
          {quick ? (
            <label className="check-label">
              <input
                type="checkbox"
                checked={received}
                onChange={(e) => setReceived(e.target.checked)}
              />
              Já recebi o valor integral
            </label>
          ) : (
            <Field label="Sinal já recebido (R$, opcional)">
              <input
                inputMode="decimal"
                value={signal}
                onChange={(e) => setSignal(e.target.value)}
                placeholder="0,00"
              />
            </Field>
          )}
          <Field label="Forma de pagamento">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as Payment["method"])}
            >
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
        </div>
      )}
      {value && paid(s, value) > 0 && (
        <p className="info-line">
          <Info size={16} />
          Já recebido: {money(paid(s, value))}. Para reduzir abaixo disso,
          devolva primeiro o excedente.
        </p>
      )}
      <div className="order-total">
        <span>Total do pedido</span>
        <strong>{total === null ? "Confira os valores" : money(total)}</strong>
      </div>
      <p className="small muted">
        {value
          ? "Alterações ficam registradas no histórico."
          : "Confira os itens e a data. Você poderá ajustar o pedido depois."}
      </p>
    </Form>
  );
}
export function PaymentForm({
  s,
  order,
  refund = false,
  onSave,
}: {
  s: State;
  order: Order;
  refund?: boolean;
  onSave: SaveCommand;
}) {
  const sources = s.payments
    .filter((p) => p.orderId === order.id && p.kind === "payment")
    .map((p) => ({
      ...p,
      remaining:
        p.amount -
        s.payments
          .filter((r) => r.kind === "refund" && r.sourceId === p.id)
          .reduce((a, r) => a + r.amount, 0),
    }))
    .filter((p) => p.remaining > 0);
  const [source, setSource] = useState(sources[0]?.id ?? "");
  const limit = refund
    ? (sources.find((p) => p.id === source)?.remaining ?? 0)
    : balance(s, order);
  const [amount, setAmount] = useState(inputMoney(limit)),
    [date, setDate] = useState(today()),
    [method, setMethod] = useState<Payment["method"]>("Pix"),
    [note, setNote] = useState("");
  const [paymentId] = useState(uid());
  return (
    <Form
      submit={refund ? "Registrar devolução" : "Confirmar recebimento"}
      onSubmit={async () => {
        const value = moneyInput(amount);
        if (!value || value > limit)
          throw new Error(`Informe um valor entre R$ 0,01 e ${money(limit)}.`);
        await onSave({
          type: "payment",
          value: {
            id: paymentId,
            orderId: order.id,
            kind: refund ? "refund" : "payment",
            amount: value,
            date,
            method,
            note,
            sourceId: refund ? source : null,
            createdAt: new Date().toISOString(),
          },
        });
      }}
    >
      <div className="notice">
        {refund
          ? "A devolução será registrada como saída no caixa. Nenhum Pix será enviado pelo aplicativo."
          : "Registre aqui o dinheiro que você já recebeu. O lançamento no caixa será criado automaticamente."}
      </div>
      {refund && (
        <Field label="Pagamento que será devolvido">
          <select
            required
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setAmount(
                inputMoney(
                  sources.find((p) => p.id === e.target.value)!.remaining,
                ),
              );
            }}
          >
            {sources.map((p) => (
              <option key={p.id} value={p.id}>
                {p.date.split("-").reverse().join("/")} · disponível{" "}
                {money(p.remaining)}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="form-grid">
        <Field label="Valor (R$)">
          <input
            required
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Data">
          <input
            required
            type="date"
            max={today()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Forma de pagamento">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as Payment["method"])}
          >
            {METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <Field wide label="Observação (opcional)">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
          />
        </Field>
      </div>
      <p className="muted small">
        Limite disponível: {money(limit)}. Para corrigir um recebimento,
        registre a devolução e depois o recebimento correto.
      </p>
    </Form>
  );
}
export function TransactionForm({
  value,
  onSave,
}: {
  value?: Transaction;
  onSave: SaveCommand;
}) {
  const [v, setV] = useState<Transaction>(
    value ?? {
      id: uid(),
      kind: "gasto",
      amount: 0,
      date: today(),
      category: "Ingredientes",
      description: "",
      method: "Pix",
      origin: "manual",
      sourceId: null,
      history: [],
    },
  );
  const [amount, setAmount] = useState(value ? inputMoney(value.amount) : "");
  return (
    <Form
      onSubmit={() =>
        onSave({
          type: "transaction",
          value: { ...v, amount: moneyInput(amount) },
        })
      }
    >
      <div className="notice">
        Recebimentos de encomendas devem ser registrados no próprio pedido para
        evitar duplicidade.
      </div>
      <div className="form-grid">
        <Field label="Tipo de movimentação">
          <select
            value={v.kind}
            onChange={(e) =>
              setV({ ...v, kind: e.target.value as Transaction["kind"] })
            }
          >
            <option value="gasto">Gasto do negócio</option>
            <option value="retirada">Retirada pessoal</option>
            <option value="entrada">Outra entrada / aporte</option>
          </select>
        </Field>
        <Field label="Categoria">
          <select
            value={v.category}
            onChange={(e) => setV({ ...v, category: e.target.value })}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field wide label="Descrição">
          <input
            required
            maxLength={4000}
            value={v.description}
            onChange={(e) => setV({ ...v, description: e.target.value })}
            placeholder="Ex.: Embalagens para bolos"
          />
        </Field>
        <Field label="Valor (R$)">
          <input
            required
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Data do pagamento">
          <input
            type="date"
            required
            max={today()}
            value={v.date}
            onChange={(e) => setV({ ...v, date: e.target.value })}
          />
        </Field>
        <Field label="Forma de pagamento">
          <select
            value={v.method}
            onChange={(e) =>
              setV({ ...v, method: e.target.value as Transaction["method"] })
            }
          >
            <option value="">Não informada</option>
            {METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      {value && (
        <p className="small muted">
          A correção preserva o mesmo lançamento e registra a alteração no
          histórico.
        </p>
      )}
      {value && value.history.length > 0 && (
        <details className="form-details">
          <summary>Histórico deste lançamento</summary>
          <div className="audit-list">
            {value.history.map((h, i) => (
              <div key={i}>
                <small>{new Date(h.at).toLocaleString("pt-BR")}</small>
                <span>{h.note}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </Form>
  );
}
export function SettingsForm({ s, onSave }: { s: State; onSave: SaveCommand }) {
  const [name, setName] = useState(s.settings.name),
    [owner, setOwner] = useState(s.settings.owner),
    [initial, setInitial] = useState(
      inputMoney(Math.abs(s.settings.initialBalance)),
    ),
    [negative, setNegative] = useState(s.settings.initialBalance < 0);
  return (
    <Form
      onSubmit={() =>
        onSave({
          type: "settings",
          value: {
            ...s.settings,
            name: name.trim() || "Meu Ateliê",
            owner: owner.trim(),
            initialBalance: moneyInput(initial) * (negative ? -1 : 1),
            onboarded: true,
          },
        })
      }
      submit="Salvar preferências"
    >
      <div className="form-grid">
        <Field label="Nome do seu negócio">
          <input
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Como podemos chamar você?">
          <input
            maxLength={100}
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          />
        </Field>
        <Field
          label="Saldo inicial de caixa (R$)"
          hint="Valor anterior a todas as movimentações cadastradas."
        >
          <input
            inputMode="decimal"
            value={initial}
            onChange={(e) => setInitial(e.target.value)}
          />
        </Field>
        <label className="check-label">
          <input
            type="checkbox"
            checked={negative}
            onChange={(e) => setNegative(e.target.checked)}
          />
          Saldo inicial negativo
        </label>
      </div>
    </Form>
  );
}
export function SavedHint() {
  return (
    <span className="small muted saved-hint">
      <Check size={14} />
      Salvo neste navegador
    </span>
  );
}
