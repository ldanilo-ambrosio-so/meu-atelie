import { describe, it, expect } from "vitest";
import {
  applyCommand,
  assertState,
  balance,
  calculateTotal,
  csvCell,
  emptyState,
  inputMoney,
  lineTotal,
  makeBackup,
  makeCsv,
  metrics,
  moneyInput,
  paid,
  parseBackup,
  orderSort,
  today,
  uid,
  whatsappUrl,
  type State,
  type Item,
  type Order,
  type Payment,
} from "../src/domain";
const item = (patch: Partial<Item> = {}): Item => ({
  id: uid(),
  description: "Bolo de chocolate",
  quantity: "1",
  unit: "unidade",
  price: 18000,
  cost: null,
  ...patch,
});
function order(patch: Partial<Order> = {}): Order {
  const now = new Date().toISOString();
  return {
    id: uid(),
    number: 1,
    customerId: null,
    items: [item()],
    date: today(),
    time: "",
    deliveredDate: null,
    status: "Confirmado",
    fulfillment: "Retirada",
    address: "",
    notes: "",
    discount: 0,
    deliveryFee: 0,
    total: 18000,
    createdAt: now,
    updatedAt: now,
    history: [],
    ...patch,
  };
}
function pay(o: Order, amount: number, patch: Partial<Payment> = {}): Payment {
  return {
    id: uid(),
    orderId: o.id,
    kind: "payment",
    amount,
    date: today(),
    method: "Pix",
    note: "",
    sourceId: null,
    createdAt: new Date().toISOString(),
    ...patch,
  };
}
const create = (o: Order) =>
  applyCommand(emptyState(), { type: "order", value: o });
describe("dinheiro e quantidades", () => {
  it("converte moeda sem erros binários nem ambiguidade de milhar", () => {
    expect(moneyInput("180,50")).toBe(18050);
    expect(moneyInput("0,01")).toBe(1);
    expect(inputMoney(18050)).toBe("180,50");
    for (const v of ["-1", "1.200", "1,999", "Infinity", "NaN", "1e3", ""])
      expect(() => moneyInput(v)).toThrow();
  });
  it("calcula unidades fracionadas com arredondamento consistente em centavos", () => {
    expect(lineTotal(item({ quantity: "1.5", price: 9500 }))).toBe(14250);
    expect(lineTotal(item({ quantity: "0.333", price: 100 }))).toBe(33);
    expect(calculateTotal([item({ price: 1000 })], 100, 200)).toBe(1100);
    expect(() => calculateTotal([item({ price: 1000 })], 1201, 200)).toThrow();
  });
  it("valida a precisão e rejeita quantidades nulas/negativas", () => {
    for (const q of ["0", "-1", "0.0001", "NaN"]) {
      const o = order({ items: [item({ quantity: q })] });
      expect(() => create(o)).toThrow();
    }
  });
});
describe("encomendas, caixa e integridade", () => {
  it("sinal e saldo geram um único lançamento por recebimento", () => {
    const o = order();
    let s = applyCommand(emptyState(), {
      type: "order",
      value: o,
      signal: { amount: 6000, date: today(), method: "Pix" },
    });
    expect(balance(s, o)).toBe(12000);
    expect(s.transactions).toHaveLength(1);
    const p = pay(o, 12000);
    s = applyCommand(s, { type: "payment", value: p });
    s = applyCommand(s, { type: "payment", value: p });
    expect(balance(s, o)).toBe(0);
    expect(paid(s, o)).toBe(18000);
    expect(s.transactions).toHaveLength(2);
    expect(metrics(s, today(), today()).received).toBe(18000);
  });
  it("pagamento e produção são independentes, com entrega efetiva", () => {
    const o = order({ date: "2025-01-01" });
    let s = create(o);
    s = applyCommand(s, {
      type: "status",
      id: o.id,
      status: "Entregue",
      deliveredDate: today(),
    });
    expect(balance(s, o)).toBe(18000);
    expect(metrics(s, today(), today()).sales).toBe(18000);
    expect(metrics(s, "2025-01-01", "2025-01-01").sales).toBe(0);
    s = applyCommand(s, { type: "payment", value: pay(o, 18000) });
    s = applyCommand(s, { type: "status", id: o.id, status: "Em produção" });
    expect(s.orders[0].deliveredDate).toBeNull();
    expect(balance(s, o)).toBe(0);
  });
  it("cancela sem apagar dinheiro, devolve explicitamente e não cria contas a receber", () => {
    const o = order();
    let s = applyCommand(emptyState(), {
      type: "order",
      value: o,
      signal: { amount: 6000, date: today(), method: "Pix" },
    });
    s = applyCommand(s, { type: "status", id: o.id, status: "Cancelado" });
    expect(balance(s, s.orders[0])).toBe(0);
    expect(metrics(s, today(), today()).pendingRefund).toBe(6000);
    expect(metrics(s, today(), today()).cash).toBe(6000);
    const p = s.payments[0];
    s = applyCommand(s, {
      type: "payment",
      value: pay(o, 6000, { kind: "refund", sourceId: p.id }),
    });
    expect(paid(s, o)).toBe(0);
    expect(metrics(s, today(), today()).cash).toBe(0);
    expect(metrics(s, today(), today()).expenses).toBe(0);
    expect(s.payments).toHaveLength(2);
    expect(s.orders[0].history.length).toBe(2);
  });
  it("bloqueia recebimento de cancelado, excesso, devolução excessiva e futura", () => {
    const o = order();
    let s = create(o);
    expect(() =>
      applyCommand(s, { type: "payment", value: pay(o, 18001) }),
    ).toThrow();
    expect(() =>
      applyCommand(s, {
        type: "payment",
        value: pay(o, 100, { date: "2099-01-01" }),
      }),
    ).toThrow();
    s = applyCommand(s, { type: "payment", value: pay(o, 6000) });
    expect(() =>
      applyCommand(s, {
        type: "payment",
        value: pay(o, 6001, { kind: "refund", sourceId: s.payments[0].id }),
      }),
    ).toThrow();
    s = applyCommand(s, { type: "status", id: o.id, status: "Cancelado" });
    expect(() =>
      applyCommand(s, { type: "payment", value: pay(o, 100) }),
    ).toThrow();
  });
  it("só permite reduzir um pedido abaixo do recebido depois de devolver o excedente", () => {
    const o = order();
    let s = applyCommand(emptyState(), {
      type: "order",
      value: o,
      signal: { amount: 10000, date: today(), method: "Pix" },
    });
    const reduced = { ...o, items: [item({ price: 8000 })], total: 8000 };
    expect(() => applyCommand(s, { type: "order", value: reduced })).toThrow(
      /devolução/,
    );
    s = applyCommand(s, {
      type: "payment",
      value: pay(o, 2000, { kind: "refund", sourceId: s.payments[0].id }),
    });
    s = applyCommand(s, { type: "order", value: reduced });
    expect(balance(s, s.orders[0])).toBe(0);
    expect(s.orders[0].total).toBe(8000);
  });
  it("preserva snapshots quando preços e nomes de produtos mudam", () => {
    const p = {
      id: uid(),
      name: "Bolo",
      category: "Bolos",
      unit: "kg" as const,
      price: 18000,
      cost: 6000,
      archived: false,
    };
    const o = order({ items: [item({ productId: p.id, cost: 6000 })] });
    let s = applyCommand(emptyState(), { type: "product", value: p });
    s = applyCommand(s, { type: "order", value: o });
    s = applyCommand(s, {
      type: "product",
      value: { ...p, name: "Novo nome", price: 25000, cost: 10000 },
    });
    expect(s.orders[0].items[0].price).toBe(18000);
    expect(s.orders[0].items[0].cost).toBe(6000);
    expect(s.orders[0].items[0].description).toBe("Bolo de chocolate");
  });
  it("venda rápida tem uma única fonte de verdade", () => {
    const o = order({ status: "Entregue", deliveredDate: today() });
    const cmd = {
      type: "order" as const,
      value: o,
      signal: { amount: 18000, date: today(), method: "Pix" as const },
    };
    let s = applyCommand(emptyState(), cmd);
    s = applyCommand(s, cmd);
    expect(s.orders).toHaveLength(1);
    expect(s.payments).toHaveLength(1);
    expect(metrics(s, today(), today()).sales).toBe(18000);
    expect(metrics(s, today(), today()).cash).toBe(18000);
  });
  it("retirada reduz caixa e não entra em despesa operacional; correção mantém ID e histórico", () => {
    let s = emptyState();
    const t = {
      id: uid(),
      kind: "retirada" as const,
      amount: 5000,
      date: today(),
      category: "Outros",
      description: "Retirada",
      method: "Pix" as const,
      origin: "manual" as const,
      sourceId: null,
      history: [],
    };
    s = applyCommand(s, { type: "transaction", value: t });
    s = applyCommand(s, { type: "transaction", value: { ...t, amount: 4000 } });
    expect(s.transactions).toHaveLength(1);
    expect(s.transactions[0].history).toHaveLength(2);
    expect(metrics(s, today(), today()).cash).toBe(-4000);
    expect(metrics(s, today(), today()).expenses).toBe(0);
    expect(() =>
      applyCommand(s, {
        type: "transaction",
        value: { ...t, origin: "payment" },
      }),
    ).toThrow();
  });
  it("ordena pedidos sem horário depois dos que têm horário", () => {
    const a = order(),
      b = order({ time: "23:00", number: 2 }),
      c = order({ time: "08:00", number: 3 });
    expect([a, b, c].sort(orderSort).map((o) => o.time)).toEqual([
      "08:00",
      "23:00",
      "",
    ]);
  });
});
describe("backup e exportação", () => {
  it("restaura o backup completo com relacionamentos", () => {
    const o = order();
    const s = applyCommand(emptyState(), {
      type: "order",
      value: o,
      signal: { amount: 6000, date: today(), method: "Pix" },
    });
    expect(parseBackup(makeBackup(s))).toEqual(s);
  });
  it("rejeita referências órfãs, totais forjados, IDs duplicados e lançamento ausente", () => {
    const o = order();
    const s = applyCommand(emptyState(), {
      type: "order",
      value: o,
      signal: { amount: 6000, date: today(), method: "Pix" },
    });
    const invalid: State[] = [
      { ...s, transactions: [] },
      { ...s, orders: [{ ...s.orders[0], total: 1 }] },
      { ...s, orders: [...s.orders, ...s.orders] },
      { ...s, orders: [{ ...s.orders[0], customerId: "ausente" }] },
    ];
    invalid.forEach((v) => expect(() => assertState(v)).toThrow());
    expect(() => parseBackup('{"version":2}')).toThrow();
    expect(() => parseBackup("{")).toThrow();
  });
  it("rejeita datas impossíveis e mantém reversões vinculadas à origem", () => {
    const o = order({ date: "2026-02-30" });
    expect(() => create(o)).toThrow();
    const valid = order();
    const s = create(valid);
    expect(() =>
      applyCommand(s, {
        type: "payment",
        value: pay(valid, 100, { kind: "refund", sourceId: "ausente" }),
      }),
    ).toThrow();
  });
  it("protege CSV contra fórmulas, mantém aspas e usa BOM UTF-8", () => {
    for (const v of ["=SUM(A1)", "+cmd", "-10", "@x", "  =x", "\t=1"])
      expect(csvCell(v)).toMatch(/^"'/);
    expect(csvCell('Ana "Bolo"')).toBe('"Ana ""Bolo"""');
    expect(makeCsv([["Nome"], ["João"]]).startsWith("\uFEFF")).toBe(true);
  });
  it("normaliza telefone brasileiro e exige DDD", () => {
    expect(whatsappUrl("(11) 99999-9999", "Olá!")).toContain(
      "https://wa.me/5511999999999?text=",
    );
    expect(() => whatsappUrl("99999-9999", "Olá")).toThrow();
  });
});

describe("lista manual de compras e compatibilidade", () => {
  it("adiciona, marca e remove sem gerar gasto ou movimentar pedidos", () => {
    const start = emptyState();
    let s = applyCommand(start, {
      type: "shopping",
      action: "add",
      id: "buy-1",
      label: "  Leite condensado  ",
    });
    expect(s.settings.shoppingList).toEqual([
      { id: "buy-1", label: "Leite condensado", checked: false },
    ]);
    s = applyCommand(s, { type: "shopping", action: "toggle", id: "buy-1" });
    expect(s.settings.shoppingList[0].checked).toBe(true);
    expect(s.transactions).toEqual([]);
    expect(s.orders).toEqual([]);
    expect(parseBackup(makeBackup(s))).toEqual(s);
    s = applyCommand(s, { type: "shopping", action: "remove", id: "buy-1" });
    expect(s.settings.shoppingList).toEqual([]);
  });
  it("restaura backups anteriores sem a lista e rejeita itens inválidos", () => {
    const old = JSON.parse(makeBackup(emptyState()));
    delete old.data.settings.shoppingList;
    expect(parseBackup(JSON.stringify(old)).settings.shoppingList).toEqual([]);
    expect(() =>
      applyCommand(emptyState(), {
        type: "shopping",
        action: "add",
        id: "buy-1",
        label: "   ",
      }),
    ).toThrow();
    const s = applyCommand(emptyState(), {
      type: "shopping",
      action: "add",
      id: "buy-1",
      label: "Farinha",
    });
    expect(() =>
      assertState({
        ...s,
        settings: {
          ...s.settings,
          shoppingList: [
            ...s.settings.shoppingList,
            ...s.settings.shoppingList,
          ],
        },
      }),
    ).toThrow();
  });
});
