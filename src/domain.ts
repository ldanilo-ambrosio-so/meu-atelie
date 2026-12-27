import { z } from "zod";

export const STATUSES = [
  "Orçamento",
  "Confirmado",
  "Em produção",
  "Pronto",
  "Entregue",
  "Cancelado",
] as const;
export const UNITS = [
  "unidade",
  "kg",
  "cento",
  "caixa",
  "bandeja",
  "fatia",
  "porção",
] as const;
export const METHODS = [
  "Pix",
  "Dinheiro",
  "Cartão",
  "Transferência",
  "Outro",
] as const;
export const CATEGORIES = [
  "Ingredientes",
  "Embalagens",
  "Gás/energia",
  "Transporte",
  "Equipamentos",
  "Taxas",
  "Outros",
] as const;
const text = z.string().max(4000);
const id = z.string().min(1).max(100);
const cents = z.number().int().nonnegative().max(1_000_000_000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T12:00:00Z");
    return !isNaN(+d) && d.toISOString().slice(0, 10) === v;
  }, "Data inválida");
const stamp = z.string().datetime();
const quantity = z
  .string()
  .regex(/^\d{1,7}(\.\d{1,3})?$/)
  .refine((v) => Number(v) > 0, "Quantidade deve ser maior que zero");
const history = z.object({ at: stamp, note: text }).strict();
export const customerSchema = z
  .object({
    id,
    name: text,
    phone: text,
    address: text,
    notes: text,
    archived: z.boolean(),
  })
  .strict();
export const productSchema = z
  .object({
    id,
    name: z.string().min(1).max(200),
    category: text,
    unit: z.enum(UNITS),
    price: cents,
    cost: cents.nullable(),
    archived: z.boolean(),
  })
  .strict();
export const itemSchema = z
  .object({
    id,
    productId: id.optional(),
    description: z.string().min(1).max(200),
    quantity,
    unit: z.enum(UNITS),
    price: cents,
    cost: cents.nullable(),
  })
  .strict();
export const orderSchema = z
  .object({
    id,
    number: z.number().int().positive(),
    customerId: id.nullable(),
    items: z.array(itemSchema).min(1).max(100),
    date,
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .or(z.literal("")),
    deliveredDate: date.nullable(),
    status: z.enum(STATUSES),
    fulfillment: z.enum(["Retirada", "Entrega"]),
    address: text,
    notes: text,
    discount: cents,
    deliveryFee: cents,
    total: cents,
    createdAt: stamp,
    updatedAt: stamp,
    history: z.array(history).max(10000),
  })
  .strict();
export const paymentSchema = z
  .object({
    id,
    orderId: id,
    kind: z.enum(["payment", "refund"]),
    amount: cents.refine((v) => v > 0),
    date,
    method: z.enum(METHODS),
    note: text,
    sourceId: id.nullable(),
    createdAt: stamp,
  })
  .strict();
export const transactionSchema = z
  .object({
    id,
    kind: z.enum(["entrada", "gasto", "retirada", "reembolso"]),
    amount: cents.refine((v) => v > 0),
    date,
    category: text,
    description: z.string().min(1).max(4000),
    method: z.enum(METHODS).or(z.literal("")),
    origin: z.enum(["payment", "manual"]),
    sourceId: id.nullable(),
    history: z.array(history),
  })
  .strict();
export const settingsSchema = z
  .object({
    id: z.literal("main"),
    name: z.string().max(100),
    owner: z.string().max(100),
    onboarded: z.boolean(),
    initialBalance: z.number().int().min(-1_000_000_000).max(1_000_000_000),
    lastBackup: stamp.nullable(),
    shoppingList: z
      .array(
        z
          .object({
            id,
            label: z.string().trim().min(1).max(200),
            checked: z.boolean(),
          })
          .strict(),
      )
      .max(1000)
      .default([]),
  })
  .strict();
export const stateSchema = z
  .object({
    settings: settingsSchema,
    customers: z.array(customerSchema).max(10000),
    products: z.array(productSchema).max(10000),
    orders: z.array(orderSchema).max(50000),
    payments: z.array(paymentSchema).max(100000),
    transactions: z.array(transactionSchema).max(100000),
  })
  .strict();
export type Customer = z.infer<typeof customerSchema>;
export type Product = z.infer<typeof productSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Order = z.infer<typeof orderSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type State = z.infer<typeof stateSchema>;
export const uid = () => crypto.randomUUID();
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const money = (value: number) =>
  (value / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const displayDate = (value: string) =>
  new Date(value + "T12:00:00").toLocaleDateString("pt-BR");
export function moneyInput(value: string): number {
  const v = value.trim().replace(/\s|R\$/g, "");
  if (!/^\d+(,\d{1,2})?$/.test(v))
    throw new Error(
      "Informe um valor como 180 ou 180,50, sem separador de milhares.",
    );
  const [whole, decimal = ""] = v.split(",");
  const n = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  if (!Number.isSafeInteger(n) || n > 1_000_000_000)
    throw new Error("O valor máximo permitido é R$ 10.000.000,00.");
  return n;
}
export const inputMoney = (n: number) => (n / 100).toFixed(2).replace(".", ",");
export function lineTotal(item: Item, cost = false) {
  const [a, b = ""] = item.quantity.split(".");
  const q = BigInt(a) * 1000n + BigInt(b.padEnd(3, "0"));
  return Number(
    (q * BigInt((cost ? item.cost : item.price) ?? 0) + 500n) / 1000n,
  );
}
export function calculateTotal(items: Item[], discount: number, fee: number) {
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  if (discount > subtotal + fee)
    throw new Error(
      "O desconto não pode superar o valor dos itens e da entrega.",
    );
  return cents.parse(subtotal - discount + fee);
}
export const paid = (s: State, o: Order) =>
  s.payments
    .filter((p) => p.orderId === o.id)
    .reduce((v, p) => v + (p.kind === "payment" ? p.amount : -p.amount), 0);
export const balance = (s: State, o: Order) =>
  o.status === "Cancelado" ? 0 : o.total - paid(s, o);
export const paymentStatus = (s: State, o: Order) =>
  o.status === "Cancelado"
    ? paid(s, o) > 0
      ? "Devolução pendente"
      : "Cancelado"
    : balance(s, o) === 0
      ? "Pago"
      : paid(s, o) > 0
        ? "Parcial"
        : "Não pago";
export const orderSort = (a: Order, b: Order) =>
  a.date.localeCompare(b.date) ||
  (a.time || "99:99").localeCompare(b.time || "99:99") ||
  a.number - b.number;
export const isLate = (o: Order, day = today()) =>
  o.date < day && !["Entregue", "Cancelado", "Orçamento"].includes(o.status);
export function emptyState(): State {
  return {
    settings: {
      id: "main",
      name: "Meu Ateliê",
      owner: "",
      onboarded: false,
      initialBalance: 0,
      lastBackup: null,
      shoppingList: [],
    },
    customers: [],
    products: [],
    orders: [],
    payments: [],
    transactions: [],
  };
}
export function assertState(raw: unknown): State {
  const s = stateSchema.parse(raw);
  if (
    new Set(s.settings.shoppingList.map((i) => i.id)).size !==
    s.settings.shoppingList.length
  )
    throw new Error("Itens de compras com identificadores duplicados.");
  for (const key of [
    "customers",
    "products",
    "orders",
    "payments",
    "transactions",
  ] as const)
    if (new Set(s[key].map((v) => v.id)).size !== s[key].length)
      throw new Error("Há identificadores duplicados no arquivo.");
  if (new Set(s.orders.map((o) => o.number)).size !== s.orders.length)
    throw new Error("Há números de encomenda duplicados.");
  for (const o of s.orders) {
    if (o.customerId && !s.customers.some((c) => c.id === o.customerId))
      throw new Error("Cliente de encomenda inexistente.");
    if (new Set(o.items.map((i) => i.id)).size !== o.items.length)
      throw new Error("Itens duplicados.");
    for (const i of o.items)
      if (i.productId && !s.products.some((p) => p.id === i.productId))
        throw new Error("Produto de encomenda inexistente.");
    if (o.total !== calculateTotal(o.items, o.discount, o.deliveryFee))
      throw new Error("Total de encomenda inconsistente.");
    if ((o.status === "Entregue") !== !!o.deliveredDate)
      throw new Error("Data de entrega efetiva inconsistente.");
    if (o.deliveredDate && o.deliveredDate > today())
      throw new Error("A entrega efetiva não pode estar no futuro.");
    const net = paid(s, o);
    if (net < 0 || net > o.total)
      throw new Error(
        "O pedido não pode ficar abaixo do valor recebido. Registre a devolução do excedente antes de reduzir o total.",
      );
  }
  for (const p of s.payments) {
    if (p.date > today())
      throw new Error("Pagamentos futuros não são recebimentos efetivados.");
    if (!s.orders.some((o) => o.id === p.orderId))
      throw new Error("Pagamento sem encomenda.");
    if (p.kind === "refund") {
      const source = s.payments.find(
        (v) =>
          v.id === p.sourceId &&
          v.kind === "payment" &&
          v.orderId === p.orderId,
      );
      if (!source) throw new Error("Reembolso sem pagamento de origem.");
      if (p.date < source.date)
        throw new Error(
          "A devolução não pode ser anterior ao recebimento de origem.",
        );
      const refunds = s.payments
        .filter((v) => v.kind === "refund" && v.sourceId === source.id)
        .reduce((a, v) => a + v.amount, 0);
      if (refunds > source.amount)
        throw new Error("A devolução supera o pagamento recebido.");
    } else if (p.sourceId) throw new Error("Origem de pagamento inválida.");
    const txs = s.transactions.filter(
      (t) => t.origin === "payment" && t.sourceId === p.id,
    );
    if (
      txs.length !== 1 ||
      txs[0].amount !== p.amount ||
      txs[0].date !== p.date ||
      txs[0].method !== p.method ||
      txs[0].kind !== (p.kind === "payment" ? "entrada" : "reembolso")
    )
      throw new Error("Lançamento financeiro do pagamento inconsistente.");
  }
  for (const t of s.transactions) {
    if (t.date > today())
      throw new Error("Movimentações futuras não são valores efetivados.");
    if (t.origin === "payment" && !s.payments.some((p) => p.id === t.sourceId))
      throw new Error("Lançamento sem pagamento.");
    if (
      t.origin === "manual" &&
      (t.sourceId !== null || t.kind === "reembolso")
    )
      throw new Error("Origem de lançamento manual inválida.");
  }
  return s;
}
export function errorMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0],
      path = issue?.path.join(".") ?? "";
    if (path.includes("quantity"))
      return "Informe uma quantidade maior que zero, com até três casas decimais.";
    if (path.includes("description") || path.includes("name"))
      return "Informe uma descrição ou nome válido, com até 200 caracteres.";
    if (path.includes("date") || path.includes("Date"))
      return "Confira a data informada.";
    return "Confira os campos preenchidos. Há um valor inválido ou maior que o limite permitido.";
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível salvar. Tente novamente.";
}
export type Command =
  | {
      type: "shopping";
      action: "add" | "toggle" | "remove";
      id: string;
      label?: string;
      checked?: boolean;
    }
  | { type: "customer"; value: Customer }
  | { type: "product"; value: Product }
  | {
      type: "order";
      value: Order;
      expectedUpdatedAt?: string;
      signal?: { amount: number; date: string; method: Payment["method"] };
    }
  | { type: "payment"; value: Payment }
  | {
      type: "status";
      id: string;
      status: Order["status"];
      deliveredDate?: string;
    }
  | { type: "transaction"; value: Transaction }
  | { type: "settings"; value: State["settings"] };
function upsert<T extends { id: string }>(list: T[], value: T) {
  const at = list.findIndex((v) => v.id === value.id);
  if (at < 0) list.push(value);
  else list[at] = value;
}
function addPayment(s: State, p: Payment) {
  const existing = s.payments.find((v) => v.id === p.id);
  if (existing) {
    if (
      ["orderId", "kind", "amount", "date", "method", "note", "sourceId"].some(
        (key) => existing[key as keyof Payment] !== p[key as keyof Payment],
      )
    )
      throw new Error(
        "Este recebimento já foi gravado. Para corrigi-lo, registre uma devolução.",
      );
    return;
  }
  const o = s.orders.find((v) => v.id === p.orderId);
  if (!o) throw new Error("Encomenda não encontrada.");
  if (p.date > today())
    throw new Error(
      "Registre apenas pagamentos já efetivados, com data até hoje.",
    );
  if (p.kind === "payment" && o.status === "Cancelado")
    throw new Error("Reabra a encomenda antes de registrar um pagamento.");
  s.payments.push(p);
  s.transactions.push({
    id: uid(),
    kind: p.kind === "payment" ? "entrada" : "reembolso",
    amount: p.amount,
    date: p.date,
    category: p.kind === "payment" ? "Encomendas" : "Reembolsos",
    description: `${p.kind === "payment" ? "Recebimento" : "Devolução"} · Pedido #${String(o.number).padStart(3, "0")}`,
    method: p.method,
    origin: "payment",
    sourceId: p.id,
    history: [],
  });
}
export function applyCommand(state: State, cmd: Command): State {
  const s = structuredClone(state),
    now = new Date().toISOString();
  switch (cmd.type) {
    case "shopping": {
      const list = s.settings.shoppingList ?? [];
      if (cmd.action === "add") {
        const label = cmd.label?.trim();
        if (!label || label.length > 200)
          throw new Error("Informe um item de compras com até 200 caracteres.");
        if (list.length >= 1000)
          throw new Error("Remova alguns itens antes de adicionar novos.");
        if (!list.some((i) => i.id === cmd.id))
          list.push({ id: cmd.id, label, checked: false });
      } else if (cmd.action === "toggle") {
        const item = list.find((i) => i.id === cmd.id);
        if (!item) throw new Error("Item de compras não encontrado.");
        item.checked = cmd.checked ?? !item.checked;
      } else {
        s.settings.shoppingList = list.filter((i) => i.id !== cmd.id);
        break;
      }
      s.settings.shoppingList = list;
      break;
    }
    case "settings":
      s.settings = cmd.value;
      break;
    case "customer":
      upsert(s.customers, cmd.value);
      break;
    case "product":
      upsert(s.products, cmd.value);
      break;
    case "order": {
      const old = s.orders.find((o) => o.id === cmd.value.id);
      if (cmd.expectedUpdatedAt && old?.updatedAt !== cmd.expectedUpdatedAt)
        throw new Error(
          "Esta encomenda foi alterada em outra janela. Feche e abra o pedido novamente antes de editar.",
        );
      if (!old && s.orders.some((o) => o.number === cmd.value.number))
        throw new Error(
          "Outra encomenda foi criada. Feche e abra novamente o formulário.",
        );
      const order = {
        ...cmd.value,
        status: old?.status ?? cmd.value.status,
        deliveredDate: old ? old.deliveredDate : cmd.value.deliveredDate,
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        history: [
          ...(old?.history ?? []),
          {
            at: now,
            note: old
              ? `Dados alterados: total ${money(old.total)} → ${money(cmd.value.total)}; previsão ${displayDate(old.date)} ${old.time || "sem horário"} → ${displayDate(cmd.value.date)} ${cmd.value.time || "sem horário"}.`
              : "Encomenda criada",
          },
        ],
      };
      upsert(s.orders, order);
      s.settings.onboarded = true;
      if (cmd.signal?.amount && !old)
        addPayment(s, {
          id: uid(),
          orderId: order.id,
          kind: "payment",
          amount: cmd.signal.amount,
          date: cmd.signal.date,
          method: cmd.signal.method,
          note: "Recebimento no cadastro",
          sourceId: null,
          createdAt: now,
        });
      break;
    }
    case "payment":
      addPayment(s, cmd.value);
      break;
    case "status": {
      const o = s.orders.find((v) => v.id === cmd.id);
      if (!o) throw new Error("Encomenda não encontrada.");
      if (
        o.status === cmd.status &&
        !(
          cmd.status === "Entregue" &&
          cmd.deliveredDate &&
          cmd.deliveredDate !== o.deliveredDate
        )
      )
        break;
      o.history.push({
        at: now,
        note:
          o.status === cmd.status
            ? `Data de entrega corrigida: ${o.deliveredDate ? displayDate(o.deliveredDate) : "sem data"} → ${cmd.deliveredDate ? displayDate(cmd.deliveredDate) : "hoje"}`
            : `${o.status} → ${cmd.status}`,
      });
      o.status = cmd.status;
      o.updatedAt = now;
      o.deliveredDate =
        cmd.status === "Entregue" ? (cmd.deliveredDate ?? today()) : null;
      if (o.deliveredDate && o.deliveredDate > today())
        throw new Error("A entrega efetiva não pode estar no futuro.");
      break;
    }
    case "transaction": {
      const old = s.transactions.find((t) => t.id === cmd.value.id);
      if (cmd.value.origin !== "manual" || old?.origin === "payment")
        throw new Error("Corrija o recebimento na encomenda de origem.");
      if (cmd.value.date > today())
        throw new Error("Registre somente movimentações já efetivadas.");
      upsert(s.transactions, {
        ...cmd.value,
        history: [
          ...(old?.history ?? []),
          {
            at: now,
            note: old
              ? `Lançamento corrigido: ${old.kind}, ${old.description.slice(0, 500)}, ${displayDate(old.date)}, ${old.category.slice(0, 200)}, ${old.method || "meio não informado"}, ${money(old.amount)} → ${cmd.value.kind}, ${cmd.value.description.slice(0, 500)}, ${displayDate(cmd.value.date)}, ${cmd.value.category.slice(0, 200)}, ${cmd.value.method || "meio não informado"}, ${money(cmd.value.amount)}`
              : "Lançamento criado",
          },
        ],
      });
      break;
    }
  }
  return assertState(s);
}
export function metrics(s: State, from: string, to: string) {
  const tx = s.transactions.filter((t) => t.date >= from && t.date <= to);
  const sum = (kind: Transaction["kind"], origin?: Transaction["origin"]) =>
    tx
      .filter((t) => t.kind === kind && (!origin || t.origin === origin))
      .reduce((a, t) => a + t.amount, 0);
  const received = sum("entrada", "payment"),
    refunds = sum("reembolso");
  return {
    sales: s.orders
      .filter(
        (o) =>
          o.status === "Entregue" &&
          o.deliveredDate! >= from &&
          o.deliveredDate! <= to,
      )
      .reduce((a, o) => a + o.total, 0),
    received,
    refunds,
    netReceived: received - refunds,
    expenses: sum("gasto"),
    withdrawals: sum("retirada"),
    otherIncome: sum("entrada", "manual"),
    cash: sum("entrada") - sum("gasto") - sum("retirada") - refunds,
    receivable: s.orders.reduce((a, o) => a + balance(s, o), 0),
    pendingRefund: s.orders
      .filter((o) => o.status === "Cancelado")
      .reduce((a, o) => a + paid(s, o), 0),
  };
}
const backupSchema = z
  .object({
    app: z.literal("meu-atelie"),
    version: z.literal(1),
    exportedAt: stamp,
    data: stateSchema,
  })
  .strict();
export function parseBackup(raw: string): State {
  if (new TextEncoder().encode(raw).length > 20 * 1024 * 1024)
    throw new Error("O limite do backup é 20 MB.");
  try {
    return assertState(backupSchema.parse(JSON.parse(raw)).data);
  } catch (e) {
    throw new Error(
      e instanceof z.ZodError
        ? "Backup inválido ou de versão incompatível."
        : e instanceof SyntaxError
          ? "Não foi possível ler este arquivo. Escolha um backup JSON exportado pelo Meu Ateliê."
          : e instanceof Error
            ? e.message
            : "Arquivo inválido.",
    );
  }
}
export const makeBackup = (s: State) =>
  JSON.stringify(
    {
      app: "meu-atelie",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: assertState(s),
    },
    null,
    2,
  );
export function csvCell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export const makeCsv = (rows: unknown[][]) =>
  "\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
export function whatsappUrl(phone: string, message: string) {
  let n = phone.replace(/\D/g, "");
  if (n.length === 10 || n.length === 11) n = "55" + n;
  if (!/^55\d{10,11}$/.test(n))
    throw new Error(
      "Informe um telefone brasileiro completo, com DDD, no cadastro do cliente.",
    );
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
}
