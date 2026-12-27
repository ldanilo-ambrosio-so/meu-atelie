import "fake-indexeddb/auto";
import { afterEach, describe, it, expect } from "vitest";
import { AtelieDB } from "../src/repository";
import {
  emptyState,
  makeBackup,
  parseBackup,
  today,
  uid,
  type Order,
} from "../src/domain";
const databases: AtelieDB[] = [];
function database() {
  const db = new AtelieDB("test-" + uid());
  databases.push(db);
  return db;
}
function order(): Order {
  const now = new Date().toISOString();
  return {
    id: uid(),
    number: 1,
    customerId: null,
    items: [
      {
        id: uid(),
        description: "Bolo",
        quantity: "1",
        unit: "unidade",
        price: 18000,
        cost: null,
      },
    ],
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
  };
}
afterEach(async () => {
  for (const db of databases) await db.delete();
  databases.length = 0;
});
describe("IndexedDB e transações atômicas", () => {
  it("cria banco v1 e mantém registros depois de fechar e reabrir", async () => {
    const db = database(),
      o = order();
    await db.execute({
      type: "order",
      value: o,
      signal: { amount: 6000, date: today(), method: "Pix" },
    });
    db.close();
    await db.open();
    const s = await db.read();
    expect(db.verno).toBe(1);
    expect(s.orders).toHaveLength(1);
    expect(s.payments[0].amount).toBe(6000);
    expect(s.transactions).toHaveLength(1);
  });
  it("falha de pagamento não grava pedido, pagamento nem transação", async () => {
    const db = database();
    await expect(
      db.execute({
        type: "order",
        value: order(),
        signal: { amount: 19000, date: today(), method: "Pix" },
      }),
    ).rejects.toThrow();
    expect(await db.read()).toEqual(emptyState());
  });
  it("backup inválido preserva dados antigos; restauração válida substitui integralmente", async () => {
    const db = database();
    await db.execute({ type: "order", value: order() });
    const before = await db.read();
    await expect(
      db.replace({ ...before, orders: [{ ...before.orders[0], total: 42 }] }),
    ).rejects.toThrow();
    expect(await db.read()).toEqual(before);
    await db.replace(emptyState());
    expect((await db.read()).orders).toHaveLength(0);
    await db.replace(parseBackup(makeBackup(before)));
    expect(await db.read()).toEqual(before);
  });
  it("falha durante a escrita da restauração reverte inclusive tabelas já limpas", async () => {
    const db = database();
    await db.execute({ type: "order", value: order() });
    const before = await db.read();
    const snapshot = before;
    const creating = () => {
      throw new Error("falha simulada");
    };
    db.settings.hook("creating", creating);
    await expect(db.replace(emptyState())).rejects.toThrow("falha simulada");
    db.settings.hook("creating").unsubscribe(creating);
    expect(await db.read()).toEqual(snapshot);
  });
  it("serializa dois recebimentos concorrentes e impede pagamento acima do saldo", async () => {
    const db = database(),
      o = order();
    await db.execute({ type: "order", value: o });
    const makePayment = () => ({
      type: "payment" as const,
      value: {
        id: uid(),
        orderId: o.id,
        kind: "payment" as const,
        amount: 12000,
        date: today(),
        method: "Pix" as const,
        note: "",
        sourceId: null,
        createdAt: new Date().toISOString(),
      },
    });
    const results = await Promise.allSettled([
      db.execute(makePayment()),
      db.execute(makePayment()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const s = await db.read();
    expect(s.payments).toHaveLength(1);
    expect(s.transactions).toHaveLength(1);
  });
  it("reprocessar um pagamento com o mesmo ID não duplica o caixa", async () => {
    const db = database(),
      o = order();
    await db.execute({ type: "order", value: o });
    const cmd = {
      type: "payment" as const,
      value: {
        id: uid(),
        orderId: o.id,
        kind: "payment" as const,
        amount: 6000,
        date: today(),
        method: "Pix" as const,
        note: "",
        sourceId: null,
        createdAt: new Date().toISOString(),
      },
    };
    await Promise.all([db.execute(cmd), db.execute(cmd)]);
    expect((await db.read()).transactions).toHaveLength(1);
  });
});
