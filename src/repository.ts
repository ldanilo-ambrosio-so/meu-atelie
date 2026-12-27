import Dexie, { type EntityTable } from "dexie";
import {
  applyCommand,
  assertState,
  emptyState,
  type State,
  type Command,
  type Customer,
  type Product,
  type Order,
  type Payment,
  type Transaction,
} from "./domain";
export class AtelieDB extends Dexie {
  settings!: EntityTable<State["settings"], "id">;
  customers!: EntityTable<Customer, "id">;
  products!: EntityTable<Product, "id">;
  orders!: EntityTable<Order, "id">;
  payments!: EntityTable<Payment, "id">;
  transactions!: EntityTable<Transaction, "id">;
  constructor(name = "meu-atelie-v1") {
    super(name);
    this.version(1).stores({
      settings: "id",
      customers: "id,name,phone",
      products: "id,name,category",
      orders: "id,&number,date,status,customerId",
      payments: "id,orderId,date,sourceId",
      transactions: "id,date,origin,sourceId,kind",
    });
  }
  async snapshot(): Promise<State> {
    const [settings, customers, products, orders, payments, transactions] =
      await Promise.all([
        this.settings.get("main"),
        this.customers.toArray(),
        this.products.toArray(),
        this.orders.toArray(),
        this.payments.toArray(),
        this.transactions.toArray(),
      ]);
    return {
      settings: settings ?? emptyState().settings,
      customers,
      products,
      orders,
      payments,
      transactions,
    };
  }
  async read(): Promise<State> {
    return this.transaction("r", this.tables, () => this.snapshot());
  }
  private async write(s: State) {
    await this.settings.put(s.settings);
    await this.customers.bulkPut(s.customers);
    await this.products.bulkPut(s.products);
    await this.orders.bulkPut(s.orders);
    await this.payments.bulkPut(s.payments);
    await this.transactions.bulkPut(s.transactions);
  }
  async execute(cmd: Command) {
    return this.transaction("rw", this.tables, async () => {
      const next = applyCommand(await this.snapshot(), cmd);
      await this.write(next);
      return next;
    });
  }
  async replace(raw: unknown) {
    const s = assertState(raw);
    await this.transaction("rw", this.tables, async () => {
      for (const t of this.tables) await t.clear();
      await this.write(s);
    });
  }
}
export const db = new AtelieDB();
