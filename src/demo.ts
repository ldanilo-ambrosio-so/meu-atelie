import {
  applyCommand,
  emptyState,
  today,
  uid,
  type State,
  type Order,
  type Item,
} from "./domain";
export function demoState(): State {
  let s = emptyState();
  s.settings = {
    ...s.settings,
    onboarded: true,
    name: "Ateliê da Ana",
    owner: "Ana",
    shoppingList: [
      { id: "demo-buy-1", label: "Leite condensado", checked: false },
      { id: "demo-buy-2", label: "Farinha", checked: false },
    ],
  };
  const day = today(),
    tomorrow = new Date(day + "T12:00:00");
  tomorrow.setDate(tomorrow.getDate() + 1);
  const next = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  const laterDate = new Date(day + "T12:00:00");
  laterDate.setDate(laterDate.getDate() + 3);
  const later = `${laterDate.getFullYear()}-${String(laterDate.getMonth() + 1).padStart(2, "0")}-${String(laterDate.getDate()).padStart(2, "0")}`;
  const names = ["Maria", "Carla", "Fernanda", "Júlia", "Roberto"];
  names.forEach((name, i) =>
    s.customers.push({
      id: `demo-c${i}`,
      name,
      phone: "",
      address: "",
      notes: "Cliente fictício de demonstração",
      archived: false,
    }),
  );
  s.products = [
    {
      id: "demo-p1",
      name: "Bolo de aniversário",
      category: "Bolos",
      unit: "kg",
      price: 9500,
      cost: 4000,
      archived: false,
    },
    {
      id: "demo-p2",
      name: "Salgados de festa",
      category: "Salgados",
      unit: "cento",
      price: 12000,
      cost: 5500,
      archived: false,
    },
    {
      id: "demo-p3",
      name: "Bolo no pote",
      category: "Doces",
      unit: "unidade",
      price: 1000,
      cost: 420,
      archived: false,
    },
  ];
  const data = [
    ["salgados", "100", "unidade", 120, 4000, "10:00", "Em produção", day],
    [
      "Bolo de aniversário",
      "1",
      "unidade",
      19000,
      19000,
      "15:00",
      "Pronto",
      day,
    ],
    ["bolos no pote", "20", "unidade", 1000, 9500, "17:00", "Confirmado", day],
    [
      "Bolo de casamento",
      "1",
      "unidade",
      38000,
      15000,
      "09:00",
      "Confirmado",
      next,
    ],
    ["50 salgados", "1", "unidade", 8500, 0, "16:00", "Confirmado", later],
  ] as const;
  data.forEach(
    ([description, quantity, unit, price, signal, time, status, date], i) => {
      const item: Item = {
        id: uid(),
        description,
        quantity,
        unit,
        price,
        cost: null,
      };
      const now = new Date().toISOString();
      const o: Order = {
        id: `demo-o${i}`,
        number: i + 1,
        customerId: `demo-c${i}`,
        items: [item],
        date,
        time,
        status,
        deliveredDate: null,
        fulfillment: "Retirada",
        address: "",
        notes: "Encomenda fictícia. Este modo não modifica seus dados reais.",
        discount: 0,
        deliveryFee: 0,
        total: Math.round(Number(quantity) * price),
        createdAt: now,
        updatedAt: now,
        history: [],
      };
      s = applyCommand(s, {
        type: "order",
        value: o,
        signal: { amount: signal, date: day, method: "Pix" },
      });
    },
  );
  s = applyCommand(s, {
    type: "transaction",
    value: {
      id: uid(),
      kind: "gasto",
      amount: 9600,
      date: day,
      category: "Ingredientes",
      description: "Compra de ingredientes · demonstração",
      method: "Pix",
      origin: "manual",
      sourceId: null,
      history: [],
    },
  });
  return s;
}
