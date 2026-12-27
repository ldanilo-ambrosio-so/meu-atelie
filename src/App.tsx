import { FolderBackup, EMPTY_FOLDER, folderSupported } from "./folderBackup";
import { FolderPanel } from "./FolderPanel";
import supportQr from "./assets/apoio-pix.jpg?inline";
import licenseText from "../LICENSE?raw";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CakeSlice,
  Cake,
  Flame,
  ChefHat,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  UserRound,
  Tag,
  Coins,
  ChartNoAxesColumnIncreasing,
  ShoppingCart,
  Coffee,
  Download,
  Heart,
  Home,
  Info,
  Leaf,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Truck,
  Upload,
  Users,
  Wallet,
  X,
  AlertTriangle,
  Banknote,
  Undo2,
  Archive,
  RefreshCw,
  FolderOpen,
} from "lucide-react";
import { db } from "./repository";
import { demoState } from "./demo";
import {
  STATUSES,
  applyCommand,
  balance,
  displayDate,
  emptyState,
  inputMoney,
  isLate,
  lineTotal,
  makeBackup,
  makeCsv,
  metrics,
  money,
  orderSort,
  paid,
  parseBackup,
  paymentStatus,
  today,
  whatsappUrl,
  type Command,
  type Customer,
  type Order,
  type Product,
  type State,
  type Transaction,
} from "./domain";
import {
  CustomerForm,
  Field,
  OrderForm,
  PaymentForm,
  ProductForm,
  SettingsForm,
  TransactionForm,
} from "./forms";
import {
  BakingIllustration,
  BowlIllustration,
  WhiskIllustration,
  SprigIllustration,
  BrandMark,
  AccentMarks,
} from "./Illustration";
import { ShoppingList } from "./ShoppingList";

type Page =
  | "Início"
  | "Encomendas"
  | "Agenda"
  | "Produtos"
  | "Financeiro"
  | "Clientes"
  | "Configurações";
type Modal =
  | { type: "order"; value?: Order; quick?: boolean }
  | { type: "detail"; id: string }
  | { type: "product"; value?: Product }
  | { type: "customer"; value?: Customer }
  | { type: "payment"; id: string; refund?: boolean }
  | { type: "transaction"; value?: Transaction }
  | { type: "support" }
  | { type: "folder" }
  | { type: "import"; state: State }
  | { type: "whatsapp"; id: string }
  | { type: "reset" };
const icons = {
  Início: Home,
  Encomendas: ClipboardList,
  Agenda: CalendarDays,
  Produtos: Cake,
  Financeiro: Coins,
  Clientes: Users,
  Configurações: Settings,
};
const pages = Object.keys(icons) as Page[];
const activeOrder = (o: Order) =>
  !["Entregue", "Cancelado", "Orçamento"].includes(o.status);
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function ModalShell({
  title,
  children,
  onClose,
  wide = false,
  feedback = "",
  onDismissFeedback,
}: {
  feedback?: string;
  onDismissFeedback?: () => void;
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    returnFocus = useRef<HTMLElement | null>(
      document.activeElement as HTMLElement,
    );
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      returnFocus.current?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"modal" + (wide ? " modal-wide" : "")}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-header">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          aria-label="Fechar janela"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      <div className="modal-body">
        {feedback && (
          <div className="modal-feedback" role="status">
            <Info size={18} />
            <span>{feedback}</span>
            <button
              type="button"
              className="icon-button"
              aria-label="Fechar aviso da janela"
              onClick={onDismissFeedback}
            >
              <X size={17} />
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
function Empty({
  icon = <ClipboardList />,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
function Status({ value }: { value: string }) {
  const tone =
    value === "Cancelado"
      ? "gray"
      : value === "Entregue" || value === "Pronto" || value === "Pago"
        ? "green"
        : value === "Em produção" || value === "Parcial"
          ? "amber"
          : value === "Devolução pendente"
            ? "red"
            : "neutral";
  return (
    <span className={`status ${tone}`}>
      {tone === "green" ? (
        <CheckCircle2 size={13} />
      ) : value === "Em produção" ? (
        <ChefHat size={13} />
      ) : (
        <span className="status-dot" />
      )}
      {value}
    </span>
  );
}
function SummaryCard({
  icon,
  label,
  value,
  hint,
  tone = "sage",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint: string;
  tone?: string;
}) {
  return (
    <div className={"summary-card " + tone} title={`${label}: ${hint}`}>
      <span className="summary-icon">{icon}</span>
      <div>
        <p>{label}</p>
        <strong
          style={
            typeof value === "string" && value.length > 15
              ? { fontSize: 21 }
              : undefined
          }
        >
          {typeof value === "string" && value.startsWith("R$") ? (
            <>
              <span className="money-currency">R$</span>{" "}
              <span className="money-number">
                {value.replace(/^R\$\s*/, "")}
              </span>
            </>
          ) : (
            value
          )}
        </strong>
        <small>{hint}</small>
      </div>
      <span className="summary-flourish" aria-hidden="true">
        {label === "Entregas de hoje" ? (
          <CakeSlice />
        ) : label.startsWith("Recebido") ? (
          <svg viewBox="0 0 70 45" fill="none">
            <path
              d="M6 36q28 14 53-25m-17 3 20-7-3 21"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <AccentMarks />
        )}
      </span>
    </div>
  );
}
function OrderList({
  orders,
  s,
  open,
  compact = false,
}: {
  orders: Order[];
  s: State;
  open: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={"orders-table" + (compact ? " compact" : "")}>
      <div className="table-heading">
        {compact ? (
          <>
            <span>
              <Clock />
              Horário
            </span>
            <span>
              <UserRound />
              Cliente
            </span>
            <span>
              <Cake />
              Produto
            </span>
            <span>
              <Tag />
              Status
            </span>
            <span>
              <Coins />
              Saldo
            </span>
          </>
        ) : (
          <>
            <span>Horário / data</span>
            <span>Cliente e encomenda</span>
            <span>Produção</span>
            <span>A receber</span>
            <span />
          </>
        )}
      </div>
      {orders.map((o) => {
        const c = s.customers.find((c) => c.id === o.customerId);
        return (
          <button
            className="order-row"
            key={o.id}
            onClick={() => open(o.id)}
            aria-label={`Abrir pedido ${o.number}, ${c?.name || "Sem cliente"}, ${o.items[0].description}`}
          >
            <span className="time-cell">
              {!compact && <small>{displayDate(o.date)}</small>}
              <span className="time-pill">{o.time || "Sem horário"}</span>
              {isLate(o) && <small className="danger-text">Atrasada</small>}
            </span>
            <span className="order-client">
              <strong>{c?.name || c?.phone || "Sem cliente"}</strong>
              {!compact && (
                <>
                  <span>
                    {o.items
                      .map(
                        (i) =>
                          `${i.quantity.replace(".", ",")} ${i.unit === "unidade" ? "×" : i.unit + " ·"} ${i.description}`,
                      )
                      .join(", ")}
                  </span>
                  <small>
                    #{String(o.number).padStart(3, "0")} · {o.fulfillment}
                  </small>
                </>
              )}
            </span>
            {compact && (
              <span className="order-product">
                {o.items
                  .map(
                    (i) =>
                      `${i.unit === "unidade" ? (i.quantity === "1" ? "" : i.quantity.replace(".", ",") + " ") : i.quantity.replace(".", ",") + " " + i.unit + " · "}${i.description}`,
                  )
                  .join(", ")}
              </span>
            )}
            <span className="production-cell">
              <Status value={o.status} />
            </span>
            <span className="balance-cell">
              {o.status === "Cancelado" ? (
                <span className="muted">
                  {paid(s, o) > 0 ? "Devolver " + money(paid(s, o)) : "—"}
                </span>
              ) : balance(s, o) === 0 ? (
                <span className="paid-label">
                  <Check size={14} />
                  Pago
                </span>
              ) : (
                <>
                  <strong>{money(balance(s, o))}</strong>
                  {paid(s, o) > 0 && <small>Sinal recebido</small>}
                </>
              )}
            </span>
            <ChevronRight className="row-arrow" size={17} />
          </button>
        );
      })}
    </div>
  );
}
function deliveryDayLabel(value: string, day: string) {
  const date = new Date(value + "T12:00:00"),
    next = new Date(day + "T12:00:00");
  next.setDate(next.getDate() + 1);
  const isTomorrow =
    value ===
    `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
  const short = date
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "");
  const long = date.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${isTomorrow ? "Amanhã" : long[0].toLocaleUpperCase() + long.slice(1)} (${short}, ${displayDate(value).slice(0, 5)})`;
}
function HomePage({
  s,
  onNew,
  onOpen,
  onPage,
  onDemo,
  onExpense,
  onShopping,
}: {
  s: State;
  onNew: (quick?: boolean) => void;
  onOpen: (id: string) => void;
  onPage: (p: Page) => void;
  onDemo: () => void;
  onExpense: () => void;
  onShopping: (cmd: Command) => Promise<void>;
}) {
  const day = today(),
    month = day.slice(0, 7),
    m = metrics(s, month + "-01", month + "-31"),
    orders = s.orders
      .filter((o) => o.date === day && activeOrder(o))
      .sort(orderSort),
    upcoming = s.orders
      .filter((o) => o.date > day && activeOrder(o))
      .sort(orderSort)
      .slice(0, 4),
    late = s.orders.filter((o) => isLate(o));
  const hour = new Date().getHours(),
    greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  return (
    <div className="home-dashboard">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <Leaf size={13} />
            FEITO COM CARINHO. ORGANIZADO COM LEVEZA.
          </span>
          <h1>
            {greeting}
            {s.settings.owner ? `, ${s.settings.owner}` : ""}!{" "}
            <Sun className="sun-icon" strokeWidth={1.5} />
          </h1>
          <p>Vamos organizar seu dia?</p>
          <span className="hand-line" />
        </div>
        <BakingIllustration />
        <button className="button primary hero-button" onClick={() => onNew()}>
          <Plus size={20} />
          Nova encomenda
        </button>
      </section>
      <div className="summary-grid">
        <SummaryCard
          icon={<Truck />}
          label="Entregas de hoje"
          value={orders.length}
          hint="Encomendas para preparar"
          tone="peach"
        />
        <SummaryCard
          icon={<Wallet />}
          label="A receber"
          value={money(m.receivable)}
          hint="Todos os pedidos em aberto"
        />
        <SummaryCard
          icon={<ChartNoAxesColumnIncreasing />}
          label="Recebido no mês"
          value={money(m.netReceived)}
          hint="Recebimentos menos devoluções"
        />
        <SummaryCard
          icon={<ShoppingCart />}
          label="Gastos no mês"
          value={money(m.expenses)}
          hint="Gastos do negócio pagos"
          tone="peach"
        />
      </div>
      {!s.settings.onboarded && (
        <div className="welcome-banner">
          <span className="welcome-symbol">
            <ChefHat size={26} />
          </span>
          <div>
            <strong>Seu ateliê começa por aqui.</strong>
            <p>
              Cadastre sua primeira encomenda ou conheça um exemplo. Você pode
              começar sem cadastrar produtos.
            </p>
          </div>
          <button className="button subtle" onClick={onDemo}>
            Conhecer demonstração <ChevronRight size={15} />
          </button>
          <button
            className="text-button"
            onClick={() => onPage("Configurações")}
          >
            Personalizar
          </button>
        </div>
      )}
      {late.length > 0 && (
        <button className="late-banner" onClick={() => onPage("Encomendas")}>
          <AlertTriangle size={19} />
          <span>
            <strong>
              {late.length}{" "}
              {late.length === 1
                ? "encomenda com prazo vencido"
                : "encomendas com prazo vencido"}
            </strong>{" "}
            · Confira as entregas pendentes.
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      <div className="dashboard-grid">
        <section className="panel today-panel">
          <div className="panel-heading">
            <h2>
              <Cake />
              Encomendas de hoje <span className="count">{orders.length}</span>
            </h2>
            <button
              className="text-button"
              onClick={() => onPage("Encomendas")}
            >
              Ver todas <ChevronRight size={15} />
            </button>
          </div>
          {orders.length ? (
            <OrderList orders={orders} s={s} open={onOpen} compact />
          ) : (
            <Empty
              title="Um dia pronto para novas receitas"
              description="Suas encomendas para hoje vão aparecer aqui."
              action={
                <button className="button subtle" onClick={() => onNew()}>
                  <Plus size={16} />
                  Criar encomenda
                </button>
              }
            />
          )}
          <div className="panel-bottom">
            <BowlIllustration />
            <WhiskIllustration />
          </div>
        </section>
        <aside className="dashboard-aside">
          <section className="panel upcoming-panel">
            <div className="panel-heading">
              <h2>
                <CalendarDays />
                Próximas entregas
              </h2>
              <AccentMarks />
            </div>
            {upcoming.length ? (
              upcoming.map((o) => (
                <button
                  key={o.id}
                  className="upcoming-order"
                  onClick={() => onOpen(o.id)}
                >
                  <span className="day-chip">
                    {deliveryDayLabel(o.date, day)}
                  </span>
                  <span className="upcoming-description">
                    {o.items[0].description
                      .toLocaleLowerCase()
                      .includes("salgado") ? (
                      <Flame size={22} />
                    ) : (
                      <Cake size={22} />
                    )}
                    <span>
                      <strong>
                        {o.items[0].description}
                        <span className="upcoming-customer">
                          {" "}
                          —{" "}
                          {s.customers.find((c) => c.id === o.customerId)
                            ?.name || "Sem cliente"}
                        </span>
                      </strong>
                    </span>
                    <span className="time-pill">{o.time || "Sem horário"}</span>
                  </span>
                </button>
              ))
            ) : (
              <div className="small-empty">
                <CalendarDays size={28} />
                <p>
                  As próximas delícias
                  <br />
                  já têm lugar na sua agenda.
                </p>
              </div>
            )}
          </section>
          <ShoppingList s={s} onChange={onShopping} />
        </aside>
      </div>
      <div className="home-quick-actions">
        <button className="button secondary" onClick={() => onNew(true)}>
          <ShoppingBag size={18} />
          Venda rápida
        </button>
        <button className="button secondary" onClick={onExpense}>
          <Wallet size={18} />
          Novo gasto
        </button>
        <button className="button secondary" onClick={() => onPage("Produtos")}>
          <CakeSlice size={18} />
          Ver produtos
        </button>
      </div>
      <div className="gentle-note">
        <Leaf size={16} />
        <span>Você cuida do sabor. A gente ajuda com a organização.</span>
      </div>
    </div>
  );
}
function OrdersPage({
  s,
  onOpen,
  onNew,
}: {
  s: State;
  onOpen: (id: string) => void;
  onNew: (quick?: boolean) => void;
}) {
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("Todos"),
    [pay, setPay] = useState("Todos"),
    [date, setDate] = useState(""),
    [lateOnly, setLateOnly] = useState(false);
  const orders = s.orders
    .filter((o) => {
      const c = s.customers.find((c) => c.id === o.customerId);
      const hay = [
        o.number,
        c?.name,
        c?.phone,
        ...o.items.map((i) => i.description),
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return (
        hay.includes(query.toLocaleLowerCase("pt-BR")) &&
        (status === "Todos" || o.status === status) &&
        (pay === "Todos" || paymentStatus(s, o) === pay) &&
        (!date || o.date === date) &&
        (!lateOnly || isLate(o))
      );
    })
    .sort(orderSort);
  return (
    <>
      <PageTitle
        title="Suas encomendas"
        subtitle="Do primeiro pedido à última entrega, tudo no lugar."
        action={
          <>
            <button className="button secondary" onClick={() => onNew(true)}>
              <ShoppingBag size={17} />
              Venda rápida
            </button>
            <button className="button primary" onClick={() => onNew()}>
              <Plus size={18} />
              Nova encomenda
            </button>
          </>
        }
      />
      <section className="panel">
        <div className="filter-bar">
          <label className="search-box">
            <Search size={18} />
            <input
              aria-label="Buscar encomendas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cliente, produto ou número…"
            />
          </label>
          <select
            aria-label="Filtrar produção"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="Todos">Todos os status</option>
            {STATUSES.map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar pagamento"
            value={pay}
            onChange={(e) => setPay(e.target.value)}
          >
            <option value="Todos">Todos os pagamentos</option>
            {["Não pago", "Parcial", "Pago", "Devolução pendente"].map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Filtrar data prevista"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <label className="check-label small">
            <input
              type="checkbox"
              checked={lateOnly}
              onChange={(e) => setLateOnly(e.target.checked)}
            />
            Atrasadas
          </label>
          {(query ||
            status !== "Todos" ||
            pay !== "Todos" ||
            date ||
            lateOnly) && (
            <button
              className="text-button"
              onClick={() => {
                setQuery("");
                setStatus("Todos");
                setPay("Todos");
                setDate("");
                setLateOnly(false);
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>
        {orders.length ? (
          <OrderList orders={orders} s={s} open={onOpen} />
        ) : (
          <Empty
            title={
              s.orders.length
                ? "Nenhuma encomenda encontrada"
                : "Sua primeira encomenda começa aqui"
            }
            description={
              s.orders.length
                ? "Experimente outros filtros ou termos de busca."
                : "Você só precisa dos itens, do valor e da data. O resto pode ficar para depois."
            }
            action={
              !s.orders.length && (
                <button className="button primary" onClick={() => onNew()}>
                  <Plus size={17} />
                  Criar primeira encomenda
                </button>
              )
            }
          />
        )}
        <div className="list-footer">
          {orders.length} {orders.length === 1 ? "encomenda" : "encomendas"} ·
          Produção e pagamento são acompanhados separadamente.
        </div>
      </section>
    </>
  );
}
function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">MEU ATELIÊ</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && <div className="page-actions">{action}</div>}
    </div>
  );
}
function AgendaPage({ s, onOpen }: { s: State; onOpen: (id: string) => void }) {
  const [month, setMonth] = useState(today().slice(0, 7)),
    [selected, setSelected] = useState(today()),
    [status, setStatus] = useState("Todos"),
    [pay, setPay] = useState("Todos");
  const [year, mm] = month.split("-").map(Number),
    first = new Date(year, mm - 1, 1).getDay(),
    days = new Date(year, mm, 0).getDate();
  const orders = s.orders.filter(
    (o) =>
      (status === "Todos" ? o.status !== "Cancelado" : o.status === status) &&
      (pay === "Todos" || paymentStatus(s, o) === pay),
  );
  function shift(n: number) {
    const d = new Date(year, mm - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    setSelected(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`,
    );
  }
  return (
    <>
      <PageTitle
        title="Agenda de entregas"
        subtitle="Um olhar no calendário, mais tranquilidade na cozinha."
      />
      <div className="agenda-layout">
        <section className="panel calendar-panel">
          <div className="calendar-toolbar">
            <button
              className="icon-button"
              aria-label="Mês anterior"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            <h2>
              {new Date(year, mm - 1, 1).toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              className="icon-button"
              aria-label="Próximo mês"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
            <button
              className="text-button"
              onClick={() => {
                setMonth(today().slice(0, 7));
                setSelected(today());
              }}
            >
              Hoje
            </button>
          </div>
          <div className="calendar-grid">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <div className="weekday" key={d}>
                {d}
              </div>
            ))}
            {Array.from({ length: first }, (_, i) => (
              <div key={"empty" + i} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = `${month}-${String(i + 1).padStart(2, "0")}`,
                count = orders.filter((o) => o.date === date).length;
              return (
                <button
                  key={date}
                  className={`calendar-day ${date === selected ? "selected" : ""} ${date === today() ? "is-today" : ""}`}
                  aria-label={`${displayDate(date)}, ${count} encomendas`}
                  aria-pressed={date === selected}
                  onClick={() => setSelected(date)}
                >
                  <span>{i + 1}</span>
                  {count > 0 && (
                    <>
                      <i />
                      <small>
                        {count} {count === 1 ? "pedido" : "pedidos"}
                      </small>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>
        <section className="panel agenda-detail">
          <div className="panel-heading">
            <h2>
              <CalendarDays />
              {displayDate(selected)}
            </h2>
          </div>
          <div className="agenda-filters">
            <select
              aria-label="Status na agenda"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Todos">Pedidos não cancelados</option>
              {STATUSES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Pagamento na agenda"
              value={pay}
              onChange={(e) => setPay(e.target.value)}
            >
              <option value="Todos">Todos os pagamentos</option>
              {["Não pago", "Parcial", "Pago", "Devolução pendente"].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </div>
          {orders.some((o) => o.date === selected) ? (
            orders
              .filter((o) => o.date === selected)
              .sort(orderSort)
              .map((o) => (
                <button
                  className="agenda-card"
                  key={o.id}
                  onClick={() => onOpen(o.id)}
                >
                  <span className="time-pill">{o.time || "Sem horário"}</span>
                  <strong>{o.items[0].description}</strong>
                  <small>
                    {s.customers.find((c) => c.id === o.customerId)?.name ||
                      "Sem cliente"}{" "}
                    · {money(o.total)}
                  </small>
                  <Status value={o.status} />
                </button>
              ))
          ) : (
            <Empty
              title="Dia sem encomendas"
              description="Quando houver um pedido para essa data, ele aparecerá aqui."
            />
          )}
        </section>
      </div>
    </>
  );
}
function CatalogPage({
  s,
  kind,
  onProduct,
  onCustomer,
  onSave,
  onOpen,
}: {
  s: State;
  kind: "products" | "customers";
  onProduct: (p?: Product) => void;
  onCustomer: (c?: Customer) => void;
  onSave: (c: Command) => Promise<void>;
  onOpen: (id: string) => void;
}) {
  const [query, setQuery] = useState(""),
    [archived, setArchived] = useState(false),
    [customerId, setCustomerId] = useState<string | null>(null);
  const products = kind === "products";
  const list = (products ? s.products : s.customers).filter(
    (v) =>
      v.archived === archived &&
      JSON.stringify(v).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title={products ? "Seu catálogo de delícias" : "Clientes do ateliê"}
        subtitle={
          products
            ? "Os preços e sabores que deixam cada pedido mais fácil."
            : "Cada encomenda tem uma história. Guarde os contatos por aqui."
        }
        action={
          <button
            className="button primary"
            onClick={() => (products ? onProduct() : onCustomer())}
          >
            <Plus size={18} />
            {products ? "Novo produto" : "Novo cliente"}
          </button>
        }
      />
      <div className="catalog-toolbar">
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label={products ? "Buscar produtos" : "Buscar clientes"}
            placeholder={products ? "Buscar produto…" : "Nome ou telefone…"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />
          Mostrar arquivados
        </label>
      </div>
      {list.length ? (
        <div className="catalog-grid">
          {list.map((v) =>
            products
              ? (() => {
                  const p = v as Product;
                  return (
                    <article className="panel product-card" key={p.id}>
                      <div
                        className={
                          "product-symbol " +
                          (p.category === "Salgados" ? "sage-symbol" : "")
                        }
                      >
                        <CakeSlice size={34} strokeWidth={1.4} />
                        <span>{p.category || "Produto"}</span>
                      </div>
                      <div className="product-body">
                        <h2>{p.name}</h2>
                        <p className="product-price">
                          {money(p.price)} <small>/ {p.unit}</small>
                        </p>
                        <p className="small muted">
                          {p.cost === null
                            ? "Custo ainda não informado"
                            : "Custo estimado: " +
                              money(p.cost) +
                              " / " +
                              p.unit}
                        </p>
                        <div className="card-actions">
                          <button
                            className="text-button"
                            onClick={() => onProduct(p)}
                          >
                            <Pencil size={14} />
                            Editar
                          </button>
                          <button
                            className="text-button"
                            onClick={() =>
                              void onSave({
                                type: "product",
                                value: { ...p, archived: !p.archived },
                              })
                            }
                          >
                            <Archive size={14} />
                            {p.archived ? "Restaurar" : "Arquivar"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })()
              : (() => {
                  const c = v as Customer;
                  const orders = s.orders.filter((o) => o.customerId === c.id);
                  return (
                    <article className="panel customer-card" key={c.id}>
                      <div className="customer-avatar">
                        {(c.name || "?").slice(0, 1).toUpperCase()}
                      </div>
                      <h2>{c.name || "Cliente sem nome"}</h2>
                      <p>{c.phone || "Telefone não informado"}</p>
                      <p className="small muted">
                        {orders.length} encomendas ·{" "}
                        {money(orders.reduce((a, o) => a + balance(s, o), 0))} a
                        receber
                      </p>
                      {c.address && <p className="small muted">{c.address}</p>}
                      {c.notes && <p className="customer-note">{c.notes}</p>}
                      <div className="card-actions">
                        <button
                          className="text-button"
                          onClick={() => onCustomer(c)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          className="text-button"
                          onClick={() =>
                            setCustomerId(customerId === c.id ? null : c.id)
                          }
                        >
                          Histórico
                        </button>
                        <button
                          className="text-button"
                          onClick={() =>
                            void onSave({
                              type: "customer",
                              value: { ...c, archived: !c.archived },
                            })
                          }
                        >
                          <Archive size={14} />
                          {c.archived ? "Restaurar" : "Arquivar"}
                        </button>
                      </div>
                      {customerId === c.id && (
                        <div className="customer-history">
                          {orders.length ? (
                            orders.sort(orderSort).map((o) => (
                              <button
                                key={o.id}
                                className="history-link"
                                onClick={() => onOpen(o.id)}
                              >
                                #{o.number} · {displayDate(o.date)} ·{" "}
                                {money(o.total)}
                                <ChevronRight size={14} />
                              </button>
                            ))
                          ) : (
                            <p className="small muted">
                              Nenhuma encomenda vinculada.
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })(),
          )}
        </div>
      ) : (
        <section className="panel">
          <Empty
            icon={products ? <CakeSlice /> : <Users />}
            title={
              query || archived
                ? "Nenhum resultado"
                : products
                  ? "Seu catálogo vai ganhar sabor"
                  : "Seus clientes, sempre por perto"
            }
            description={
              products
                ? "Cadastre seus produtos com preço por unidade, quilo, cento ou outra medida."
                : "O cadastro é opcional. Você também pode criar pedidos sem um cliente."
            }
            action={
              <button
                className="button subtle"
                onClick={() => (products ? onProduct() : onCustomer())}
              >
                <Plus size={16} />
                {products ? "Cadastrar produto" : "Cadastrar cliente"}
              </button>
            }
          />
        </section>
      )}
    </>
  );
}
function FinancePage({
  s,
  onNew,
  onEdit,
  onOpen,
}: {
  s: State;
  onNew: () => void;
  onEdit: (t: Transaction) => void;
  onOpen: (id: string) => void;
}) {
  const [from, setFrom] = useState(today().slice(0, 7) + "-01"),
    [to, setTo] = useState(today()),
    [kind, setKind] = useState("Todos"),
    [query, setQuery] = useState("");
  const m = metrics(s, from, to),
    all = metrics(s, "0001-01-01", "9999-12-31");
  const list = s.transactions
    .filter(
      (t) =>
        t.date >= from &&
        t.date <= to &&
        (kind === "Todos" || t.kind === kind) &&
        `${t.description} ${t.category}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  function open(t: Transaction) {
    if (t.origin === "manual") onEdit(t);
    else {
      const p = s.payments.find((p) => p.id === t.sourceId);
      if (p) onOpen(p.orderId);
    }
  }
  return (
    <>
      <PageTitle
        title="Dinheiro bem cuidado"
        subtitle="Acompanhe o que entrou, o que saiu e o que falta receber."
        action={
          <button className="button primary" onClick={onNew}>
            <Plus size={18} />
            Nova movimentação
          </button>
        }
      />
      <div className="period-bar">
        <Field label="De">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            required
          />
        </Field>
        <Field label="Até">
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            min={from}
            required
          />
        </Field>
        <span className="small muted">
          Valores de caixa seguem a data do pagamento.
        </span>
      </div>
      {from > to && (
        <div className="form-error" role="alert">
          A data inicial precisa ser anterior à data final.
        </div>
      )}
      <div className="summary-grid">
        <SummaryCard
          icon={<ArrowDownLeft />}
          label="Recebido no período"
          value={money(m.netReceived)}
          hint={`Bruto ${money(m.received)} · devolvido ${money(m.refunds)}`}
        />
        <SummaryCard
          icon={<ShoppingBag />}
          label="Gastos pagos"
          value={money(m.expenses)}
          hint="Sem retiradas ou reembolsos"
          tone="peach"
        />
        <SummaryCard
          icon={<Wallet />}
          label="Saldo do período"
          value={money(m.cash)}
          hint="Todas as entradas menos todas as saídas"
        />
        <SummaryCard
          icon={<Truck />}
          label="Vendas entregues"
          value={money(m.sales)}
          hint="Pela data da entrega efetiva"
          tone="cream"
        />
      </div>
      <div className="finance-details">
        <span>
          Retiradas: <strong>{money(m.withdrawals)}</strong>
        </span>
        <span>
          Outras entradas: <strong>{money(m.otherIncome)}</strong>
        </span>
        <span>
          A receber total: <strong>{money(m.receivable)}</strong>
        </span>
        <span>
          Caixa acumulado:{" "}
          <strong>{money(s.settings.initialBalance + all.cash)}</strong>
          <small> Inclui saldo inicial e todo o histórico</small>
        </span>
        {m.pendingRefund > 0 && (
          <span className="danger-text">
            Pedidos cancelados com {money(m.pendingRefund)} para devolver
          </span>
        )}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>
            <Wallet />
            Movimentações
          </h2>
          <span className="small muted">{list.length} registros</span>
        </div>
        <div className="filter-bar">
          <label className="search-box">
            <Search size={18} />
            <input
              placeholder="Buscar descrição ou categoria…"
              aria-label="Buscar movimentações"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Tipo de movimentação"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="Todos">Todos os tipos</option>
            <option value="entrada">Entradas</option>
            <option value="gasto">Gastos</option>
            <option value="retirada">Retiradas</option>
            <option value="reembolso">Devoluções</option>
          </select>
          <button
            className="text-button"
            onClick={() =>
              download(
                `movimentacoes-${today()}.csv`,
                makeCsv([
                  [
                    "Data",
                    "Tipo",
                    "Descrição",
                    "Categoria",
                    "Valor (R$)",
                    "Meio",
                    "Origem",
                  ],
                  ...list.map((t) => [
                    displayDate(t.date),
                    t.kind,
                    t.description,
                    t.category,
                    inputMoney(t.amount),
                    t.method,
                    t.origin === "payment" ? "Encomenda" : "Manual",
                  ]),
                ]),
                "text/csv;charset=utf-8",
              )
            }
          >
            <Download size={15} />
            Exportar filtro
          </button>
        </div>
        {list.length ? (
          <div className="ledger-list">
            {list.map((t) => (
              <button className="ledger-row" key={t.id} onClick={() => open(t)}>
                <span
                  className={
                    "ledger-icon " +
                    (t.kind === "entrada" ? "income" : "expense")
                  }
                >
                  {t.kind === "entrada" ? (
                    <ArrowDownLeft size={20} />
                  ) : (
                    <ArrowUpRight size={20} />
                  )}
                </span>
                <span className="ledger-description">
                  <strong>{t.description}</strong>
                  <small>
                    {displayDate(t.date)} · {t.category} ·{" "}
                    {t.method || "Meio não informado"}
                  </small>
                  <small>
                    {t.kind === "retirada"
                      ? "Retirada pessoal"
                      : t.origin === "payment"
                        ? "Vinculado à encomenda"
                        : "Lançamento manual"}
                    {t.history.length > 1 ? " · corrigido" : ""}
                  </small>
                </span>
                <strong
                  className={
                    t.kind === "entrada" ? "income-text" : "outgoing-text"
                  }
                >
                  {t.kind === "entrada" ? "+" : "−"} {money(t.amount)}
                </strong>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        ) : (
          <Empty
            icon={<Wallet />}
            title="Tudo pronto para cuidar do caixa"
            description="Os recebimentos dos pedidos aparecem automaticamente. Cadastre os gastos e outras movimentações por aqui."
          />
        )}
      </section>
      <p className="info-line">
        <Info size={16} />
        Vendas e caixa são medidas diferentes. A V1 não calcula lucro mensal;
        custos informados aparecem na margem estimada de cada pedido.
      </p>
    </>
  );
}
function ExportPanel({ s }: { s: State }) {
  function exportType(kind: string) {
    let rows: unknown[][] = [];
    if (kind === "orders")
      rows = [
        [
          "Número",
          "Cliente",
          "Data prevista",
          "Hora",
          "Entrega efetiva",
          "Status",
          "Total (R$)",
          "Recebido líquido (R$)",
          "A receber (R$)",
          "Itens",
          "Observações",
        ],
        ...s.orders.map((o) => [
          o.number,
          s.customers.find((c) => c.id === o.customerId)?.name,
          displayDate(o.date),
          o.time,
          o.deliveredDate ? displayDate(o.deliveredDate) : "",
          o.status,
          inputMoney(o.total),
          inputMoney(paid(s, o)),
          inputMoney(balance(s, o)),
          o.items
            .map((i) => `${i.quantity} ${i.unit} ${i.description}`)
            .join(" | "),
          o.notes,
        ]),
      ];
    if (kind === "payments")
      rows = [
        [
          "ID",
          "Encomenda",
          "Tipo",
          "Data",
          "Valor (R$)",
          "Meio",
          "Origem",
          "Observação",
        ],
        ...s.payments.map((p) => [
          p.id,
          s.orders.find((o) => o.id === p.orderId)?.number,
          p.kind === "payment" ? "Recebimento" : "Reembolso",
          displayDate(p.date),
          inputMoney(p.amount),
          p.method,
          p.sourceId,
          p.note,
        ]),
      ];
    if (kind === "expenses")
      rows = [
        ["Data", "Tipo", "Descrição", "Categoria", "Valor (R$)", "Meio"],
        ...s.transactions
          .filter((t) => t.origin === "manual")
          .map((t) => [
            displayDate(t.date),
            t.kind,
            t.description,
            t.category,
            inputMoney(t.amount),
            t.method,
          ]),
      ];
    if (kind === "products")
      rows = [
        [
          "Nome",
          "Categoria",
          "Medida",
          "Preço (R$)",
          "Custo (R$)",
          "Arquivado",
        ],
        ...s.products.map((p) => [
          p.name,
          p.category,
          p.unit,
          inputMoney(p.price),
          p.cost === null ? "" : inputMoney(p.cost),
          p.archived ? "Sim" : "Não",
        ]),
      ];
    if (kind === "customers")
      rows = [
        ["Nome", "Telefone", "Endereço", "Observações", "Arquivado"],
        ...s.customers.map((c) => [
          c.name,
          c.phone,
          c.address,
          c.notes,
          c.archived ? "Sim" : "Não",
        ]),
      ];
    download(`${kind}-${today()}.csv`, makeCsv(rows), "text/csv;charset=utf-8");
  }
  return (
    <div className="export-options">
      {[
        ["orders", "Encomendas"],
        ["payments", "Pagamentos"],
        ["expenses", "Gastos e movimentos manuais"],
        ["products", "Produtos"],
        ["customers", "Clientes"],
      ].map(([key, name]) => (
        <button
          key={key}
          className="button secondary"
          onClick={() => exportType(key)}
        >
          <Download size={15} />
          {name}
        </button>
      ))}
    </div>
  );
}
function SettingsPage({
  s,
  onSave,
  onBackup,
  onFile,
  onReset,
  onSupport,
  onDemo,
  onFolder,
  folderLabel,
}: {
  s: State;
  onSave: (c: Command) => Promise<void>;
  onBackup: () => void;
  onFile: (file: File) => void;
  onReset: () => void;
  onSupport: () => void;
  onDemo: () => void;
  onFolder: () => void;
  folderLabel: string;
}) {
  return (
    <>
      <PageTitle
        title="Do seu jeito"
        subtitle="Seu negócio, suas preferências e seus dados bem guardados."
      />
      <div className="settings-grid">
        <section className="panel settings-panel">
          <h2>
            <ChefHat />
            Seu ateliê
          </h2>
          <SettingsForm
            key={JSON.stringify([
              s.settings.name,
              s.settings.owner,
              s.settings.initialBalance,
            ])}
            s={s}
            onSave={onSave}
          />
        </section>
        <section className="panel settings-panel">
          <h2>
            <ShieldCheck />
            Backup e segurança
          </h2>
          <div className="notice">
            Seu cadastro principal fica neste navegador e neste endereço.
            Vincule uma pasta para cópias automáticas ou baixe um backup. Não há
            sincronização entre aparelhos.
          </div>
          <p className="muted">
            Salve uma cópia regularmente e antes de trocar de aparelho. O backup
            JSON guarda todos os registros e vínculos.
          </p>
          <div className="backup-actions">
            <button className="button secondary" onClick={onFolder}>
              <FolderOpen size={17} />
              {folderLabel}
            </button>
            <button className="button primary" onClick={onBackup}>
              <Download size={17} />
              Baixar backup completo
            </button>
            <label className="button secondary upload-label">
              <Upload size={17} />
              Restaurar backup
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onFile(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <p className="small muted">
            {s.settings.lastBackup
              ? "Último backup por download: " +
                new Date(s.settings.lastBackup).toLocaleString("pt-BR")
              : "Você ainda não baixou um backup manual."}
          </p>
          <p className="small muted">
            A importação substitui os dados após validação e confirmação.
            Limite: 20 MB. CSV serve para consulta em planilhas e não restaura o
            aplicativo.
          </p>
        </section>
        <section className="panel settings-panel">
          <h2>
            <Download />
            Exportar para planilha
          </h2>
          <p className="muted">
            Escolha os registros para baixar em CSV, com valores em reais.
          </p>
          <ExportPanel s={s} />
        </section>
        <section className="panel settings-panel">
          <h2>
            <Info />
            Sobre o Meu Ateliê
          </h2>
          <p>
            Versão 1.0.0 · Gestão de encomendas, vendas e caixa para quem faz
            tudo com carinho.
          </p>
          <p className="muted">
            Sem conta, sem envio de dados a servidores e sem sincronização.
            Funciona diretamente pelo index.html, inclusive sem internet.
          </p>
          <div className="card-actions">
            <button className="text-button" onClick={onDemo}>
              <BookOpen size={16} />
              Conhecer demonstração
            </button>
            <button className="text-button" onClick={onSupport}>
              <Coffee size={16} />
              Me ajuda aí? ☕
            </button>
            <button
              className="text-button"
              onClick={() =>
                download("LICENSE.txt", licenseText, "text/plain;charset=utf-8")
              }
            >
              Licença MIT <Download size={13} />
            </button>
          </div>
          <p className="small muted">© 2026 Lucio Danilo (ldanilo_ambrosio)</p>
        </section>
        <section className="panel settings-panel danger-panel">
          <h2>
            <AlertTriangle />
            Apagar dados locais
          </h2>
          <p className="muted">
            Remove todos os registros deste aplicativo neste navegador. Exporte
            um backup antes de continuar.
          </p>
          <button className="button danger" onClick={onReset}>
            Apagar todos os dados
          </button>
        </section>
      </div>
    </>
  );
}
function OrderDetail({
  s,
  order: o,
  onEdit,
  onPayment,
  onStatus,
  onWhatsApp,
}: {
  s: State;
  order: Order;
  onEdit: () => void;
  onPayment: (refund?: boolean) => void;
  onStatus: (status: Order["status"], date?: string) => Promise<void>;
  onWhatsApp: () => void;
}) {
  const c = s.customers.find((c) => c.id === o.customerId),
    payments = s.payments
      .filter((p) => p.orderId === o.id)
      .sort((a, b) => a.date.localeCompare(b.date)),
    completeCost = o.items.every((i) => i.cost !== null),
    cost = o.items.reduce((a, i) => a + lineTotal(i, true), 0);
  const [deliveryDate, setDeliveryDate] = useState(o.deliveredDate ?? today());
  return (
    <>
      <div className="detail-top">
        <div>
          <span className="eyebrow">
            ENCOMENDA #{String(o.number).padStart(3, "0")}
          </span>
          <h3>{c?.name || c?.phone || "Sem cliente cadastrado"}</h3>
          <p>
            {displayDate(o.date)} · {o.time || "Sem horário"} · {o.fulfillment}
          </p>
          {isLate(o) && (
            <span className="status red">
              <AlertTriangle size={13} />
              Prazo vencido
            </span>
          )}
        </div>
        <Status value={paymentStatus(s, o)} />
      </div>
      <div className="detail-status">
        <Field label="Etapa de produção">
          <select
            value={o.status}
            onChange={(e) => {
              const value = e.target.value as Order["status"];
              e.target.value = o.status;
              void onStatus(value, deliveryDate);
            }}
          >
            {STATUSES.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Field>
        <Field
          label="Data de entrega efetiva"
          hint="Usada ao marcar como entregue."
        >
          <input
            type="date"
            max={today()}
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
          />
        </Field>
      </div>
      {o.status === "Entregue" && deliveryDate !== o.deliveredDate && (
        <button
          className="button secondary"
          onClick={() => void onStatus("Entregue", deliveryDate)}
        >
          Corrigir data de entrega
        </button>
      )}
      {o.status === "Cancelado" && paid(s, o) > 0 && (
        <div className="notice warning">
          Pedido cancelado com {money(paid(s, o))} recebidos. A devolução
          precisa ser registrada explicitamente abaixo.
        </div>
      )}
      <div className="detail-items">
        {o.items.map((i) => (
          <div key={i.id}>
            <span>
              <strong>{i.description}</strong>
              <small>
                {i.quantity.replace(".", ",")} {i.unit} × {money(i.price)}
              </small>
            </span>
            <strong>{money(lineTotal(i))}</strong>
          </div>
        ))}
      </div>
      <dl className="order-amounts">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(o.items.reduce((a, i) => a + lineTotal(i), 0))}</dd>
        </div>
        <div>
          <dt>Desconto / entrega</dt>
          <dd>
            − {money(o.discount)} / + {money(o.deliveryFee)}
          </dd>
        </div>
        <div className="total">
          <dt>Total combinado</dt>
          <dd>{money(o.total)}</dd>
        </div>
        <div>
          <dt>Recebido líquido</dt>
          <dd>{money(paid(s, o))}</dd>
        </div>
        <div className="remaining">
          <dt>
            {o.status === "Cancelado"
              ? "A receber (cancelado)"
              : "Falta receber"}
          </dt>
          <dd>{money(balance(s, o))}</dd>
        </div>
      </dl>
      {o.address && (
        <p className="detail-note">
          <strong>Endereço:</strong> {o.address}
        </p>
      )}
      {o.notes && (
        <p className="detail-note">
          <strong>Observações:</strong> {o.notes}
        </p>
      )}
      <div className="detail-actions">
        <button className="button secondary" onClick={onEdit}>
          <Pencil size={16} />
          Editar pedido
        </button>
        {o.status !== "Cancelado" && balance(s, o) > 0 && (
          <button className="button primary" onClick={() => onPayment()}>
            <Banknote size={17} />
            Registrar recebimento
          </button>
        )}
        {paid(s, o) > 0 && (
          <button className="button secondary" onClick={() => onPayment(true)}>
            <Undo2 size={16} />
            Registrar devolução
          </button>
        )}
        <button className="button secondary" onClick={onWhatsApp}>
          <MessageCircle size={16} />
          WhatsApp
        </button>
      </div>
      <h3 className="section-label">Pagamentos e devoluções</h3>
      {payments.length ? (
        <div className="payment-history">
          {payments.map((p) => (
            <div key={p.id}>
              <span>
                <strong>
                  {p.kind === "refund" ? "Devolução" : "Recebimento"} ·{" "}
                  {p.method}
                </strong>
                <small>
                  {displayDate(p.date)}
                  {p.note ? " · " + p.note : ""}
                </small>
              </span>
              <strong
                className={p.kind === "refund" ? "danger-text" : "income-text"}
              >
                {p.kind === "refund" ? "− " : ""}
                {money(p.amount)}
              </strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">Nenhum recebimento registrado.</p>
      )}
      <details className="form-details">
        <summary>Custos e margem estimada do pedido</summary>
        <p className="small muted">
          Custos informados em {o.items.filter((i) => i.cost !== null).length}{" "}
          de {o.items.length} itens. Os valores foram preservados neste pedido.
        </p>
        {completeCost ? (
          <p>
            Custo dos itens: <strong>{money(cost)}</strong>
            <br />
            Margem sobre itens e desconto:{" "}
            <strong>{money(o.total - o.deliveryFee - cost)}</strong>
            <br />
            <small className="muted">
              Exclui taxa de entrega e despesas gerais não informadas. Não
              representa lucro líquido.
            </small>
          </p>
        ) : (
          <p className="muted">
            Informe o custo de todos os itens para exibir uma estimativa de
            margem.
          </p>
        )}
      </details>
      <details className="form-details">
        <summary>Histórico de alterações ({o.history.length})</summary>
        <div className="audit-list">
          {o.history.map((h, i) => (
            <div key={i}>
              <small>{new Date(h.at).toLocaleString("pt-BR")}</small>
              <span>{h.note}</span>
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
function WhatsAppForm({ s, order }: { s: State; order: Order }) {
  const c = s.customers.find((c) => c.id === order.customerId);
  const [phone, setPhone] = useState(c?.phone ?? ""),
    [message, setMessage] = useState(
      `Olá${c?.name ? ", " + c.name : ""}! Aqui é do ${s.settings.name}. Sua encomenda #${order.number}: ${order.items.map((i) => i.description).join(", ")}. ${order.fulfillment} prevista para ${displayDate(order.date)}${order.time ? " às " + order.time : ""}. Total: ${money(order.total)}. Saldo a receber: ${money(balance(s, order))}.`,
    ),
    [error, setError] = useState("");
  return (
    <>
      <div className="notice">
        Revise a mensagem. O envio será feito por você no WhatsApp.
      </div>
      <Field label="Telefone com DDD">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </Field>
      <Field label="Mensagem">
        <textarea
          rows={7}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button
          className="button primary"
          onClick={() => {
            try {
              const url = whatsappUrl(phone, message);
              window.open(url, "_blank", "noopener,noreferrer");
              setError("");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <MessageCircle size={17} />
          Abrir no WhatsApp
        </button>
      </div>
    </>
  );
}
function ResetForm({ onReset }: { onReset: () => Promise<void> }) {
  const [text, setText] = useState("");
  return (
    <>
      <div className="notice warning">
        Esta ação remove encomendas, pagamentos, produtos, clientes e
        preferências deste navegador. Não pode ser desfeita sem backup. O
        vínculo da pasta será removido; os arquivos de backup já salvos serão
        preservados.
      </div>
      <Field label="Digite APAGAR para confirmar">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
      </Field>
      <button
        className="button danger"
        disabled={text !== "APAGAR"}
        onClick={() => void onReset()}
      >
        Confirmar exclusão de todos os dados
      </button>
    </>
  );
}

export default function App() {
  const result = useLiveQuery(
    () =>
      db
        .read()
        .then((data) => ({ data, error: "" }))
        .catch((e) => ({ data: null, error: String(e) })),
    [],
  );
  const [demo, setDemo] = useState<State | null>(null),
    [page, setPage] = useState<Page>("Início"),
    [modal, setModalState] = useState<Modal | null>(null),
    [toast, setToast] = useState(""),
    [more, setMore] = useState(false),
    [menu, setMenu] = useState(false);
  const [folder, setFolder] = useState({ ...EMPTY_FOLDER });
  const folderManager = useMemo(() => new FolderBackup(() => db.read()), []);
  useEffect(() => {
    const unsubscribe = folderManager.subscribe(setFolder);
    void folderManager.init();
    return () => {
      unsubscribe();
      folderManager.cancelScheduled();
    };
  }, [folderManager]);
  useEffect(() => {
    if (folder.error) setToast(folder.error);
  }, [folder.error]);
  const folderLabel =
    folder.error && folder.name
      ? "Conferir pasta"
      : folder.name
        ? folder.permission === "granted"
          ? "Pasta vinculada"
          : "Reconectar pasta"
        : "Vincular pasta";
  const s = demo ?? result?.data;
  function setModal(value: Modal | null) {
    setToast("");
    setModalState(value);
  }
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(id);
  }, [toast]);
  function navigate(p: Page) {
    setPage(p);
    setMore(false);
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function execute(cmd: Command) {
    if (demo) setDemo(applyCommand(demo, cmd));
    else {
      await db.execute(cmd);
      folderManager.schedule();
    }
  }
  async function save(cmd: Command) {
    await execute(cmd);
    setModal(null);
    setToast(
      demo
        ? "Alteração feita apenas na demonstração."
        : "Tudo salvo com carinho.",
    );
  }
  async function safeSave(cmd: Command) {
    try {
      await execute(cmd);
      setToast("Alteração salva.");
    } catch (e) {
      setToast((e as Error).message);
    }
  }
  async function backup() {
    if (!s) return;
    try {
      const stamp = new Date().toISOString(),
        next = { ...s, settings: { ...s.settings, lastBackup: stamp } };
      download(
        `meu-atelie${demo ? "-demonstracao" : ""}-${today()}.json`,
        makeBackup(next),
        "application/json",
      );
      await execute({ type: "settings", value: next.settings });
      setToast(
        "Backup gerado. Confira se o download foi salvo no seu aparelho.",
      );
    } catch (e) {
      setToast((e as Error).message);
    }
  }
  async function folderAction(action: () => Promise<void>, message: string) {
    if (demo) {
      setToast(
        "Saia da demonstração para vincular uma pasta aos seus dados reais.",
      );
      return;
    }
    try {
      await action();
      setToast(message);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setModal({ type: "folder" });
      setToast(
        e instanceof Error ? e.message : "Não foi possível acessar a pasta.",
      );
    }
  }
  function chooseFolder() {
    if (!folderSupported()) {
      setModal({ type: "folder" });
      return;
    }
    void folderAction(
      () => folderManager.link(),
      "Pasta vinculada. Os próximos registros terão cópias automáticas em JSON.",
    );
  }
  function quickFolder() {
    setMore(false);
    setMenu(false);
    if (demo) {
      setToast(
        "Saia da demonstração para vincular uma pasta aos seus dados reais.",
      );
      return;
    }
    if (folder.name && folder.permission !== "granted") {
      void folderAction(
        () => folderManager.reconnect(),
        "Acesso à pasta reativado.",
      );
    } else if (folder.name) setModal({ type: "folder" });
    else chooseFolder();
  }
  async function importFile(file: File) {
    try {
      if (file.size > 20 * 1024 * 1024)
        throw new Error("O limite do backup é 20 MB.");
      const data = parseBackup(await file.text());
      setModal({ type: "import", state: data });
    } catch (e) {
      setToast((e as Error).message);
    }
  }
  function startDemo() {
    setDemo(demoState());
    setPage("Início");
    setModal(null);
    setToast("Demonstração ativada. Seus dados reais continuam separados.");
  }
  async function statusChange(
    o: Order,
    status: Order["status"],
    date?: string,
  ) {
    const warning =
      status === o.status && status === "Entregue"
        ? `Corrigir a data de entrega efetiva para ${date ? displayDate(date) : "hoje"}? O período das vendas será atualizado.`
        : status === "Cancelado"
          ? "Cancelar esta encomenda? Os pagamentos serão preservados e nenhuma devolução será feita automaticamente."
          : `Alterar a etapa de “${o.status}” para “${status}”? A alteração ficará no histórico.`;
    if (!window.confirm(warning)) return;
    await safeSave({ type: "status", id: o.id, status, deliveredDate: date });
  }
  if (!result)
    return (
      <main className="loading-screen">
        <ChefHat size={40} />
        <h1>Abrindo seu ateliê…</h1>
      </main>
    );
  if (!s)
    return (
      <main className="loading-screen">
        <AlertTriangle size={40} />
        <h1>Não foi possível abrir seus dados</h1>
        <p>
          Confira se este navegador permite armazenamento local e tente
          novamente.
        </p>
        <p className="small muted">{result.error}</p>
        <button className="button primary" onClick={() => location.reload()}>
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </main>
    );
  const openOrder = (id: string) => setModal({ type: "detail", id });
  const newOrder = (quick = false) => setModal({ type: "order", quick });
  const current =
    "id" in (modal ?? {})
      ? s.orders.find((o) => o.id === (modal as { id: string }).id)
      : undefined;
  const modalTitle =
    modal?.type === "order"
      ? modal.value
        ? "Editar encomenda"
        : modal.quick
          ? "Registrar venda rápida"
          : "Nova encomenda"
      : modal?.type === "detail"
        ? "Detalhes da encomenda"
        : modal?.type === "payment"
          ? modal.refund
            ? "Devolver um pagamento"
            : "Registrar recebimento"
          : modal?.type === "product"
            ? modal.value
              ? "Editar produto"
              : "Novo produto"
            : modal?.type === "customer"
              ? modal.value
                ? "Editar cliente"
                : "Novo cliente"
              : modal?.type === "transaction"
                ? modal.value
                  ? "Corrigir movimentação"
                  : "Nova movimentação"
                : modal?.type === "support"
                  ? "Me ajuda aí? ☕"
                  : modal?.type === "folder"
                    ? "Pasta de backups"
                    : modal?.type === "import"
                      ? "Restaurar backup"
                      : modal?.type === "reset"
                        ? "Apagar dados locais"
                        : "Mensagem para o cliente";
  return (
    <div className={"app-shell" + (page === "Início" ? " home-page" : "")}>
      <a href="#main" className="skip-link">
        Pular para o conteúdo
      </a>
      <aside className={"sidebar" + (menu ? " sidebar-open" : "")}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("Início");
          }}
        >
          <BrandMark />
        </a>
        <nav aria-label="Navegação principal">
          {pages.map((p) => {
            const Icon = icons[p];
            return (
              <button
                key={p}
                className={"nav-item" + (p === page ? " active" : "")}
                aria-current={page === p ? "page" : undefined}
                onClick={() => navigate(p)}
              >
                <Icon size={21} strokeWidth={1.6} />
                <span>{p}</span>
                {p === "Encomendas" &&
                  s.orders.filter((o) => isLate(o)).length > 0 && (
                    <span className="nav-count">
                      {s.orders.filter((o) => isLate(o)).length}
                    </span>
                  )}
              </button>
            );
          })}
          <button
            className={
              "nav-item folder-shortcut" +
              (folder.name && folder.permission === "granted"
                ? " folder-linked"
                : "")
            }
            onClick={quickFolder}
            title={
              folder.error ||
              (folder.name
                ? `Pasta: ${folder.name}`
                : "Escolher uma pasta para backups automáticos")
            }
          >
            <FolderOpen size={21} strokeWidth={1.6} />
            <span>{folderLabel}</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <SprigIllustration />
          <p>
            Pequenos negócios.
            <br />
            <em>Grandes sonhos.</em>
          </p>
          <button
            className="support-button"
            onClick={() => setModal({ type: "support" })}
          >
            <Coffee size={16} />
            Me ajuda aí? ☕
          </button>
          <span className="version">MEU ATELIÊ · V1.0</span>
        </div>
      </aside>
      {menu && (
        <button
          className="sidebar-overlay"
          aria-label="Fechar menu"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Abrir menu"
            onClick={() => setMenu(true)}
          >
            <Menu size={21} />
          </button>
          <span className="topbar-business">
            <span className="online-dot" />
            {s.settings.name}
          </span>
          <span className="topbar-date">
            {new Date(today() + "T12:00:00").toLocaleDateString("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
          <button
            className="storage-status"
            onClick={() => navigate("Configurações")}
          >
            <ShieldCheck size={15} />
            <span>Salvo neste navegador</span>
          </button>
        </header>
        {demo && (
          <div className="demo-banner">
            <BookOpen size={17} />
            <span>
              <strong>Modo demonstração</strong> · Explore à vontade. Os dados
              reais estão separados.
            </span>
            <button
              onClick={() => {
                setDemo(null);
                setModal(null);
                setPage("Início");
              }}
            >
              Sair da demonstração <X size={15} />
            </button>
          </div>
        )}
        <main id="main" className="main-content" tabIndex={-1}>
          {page === "Início" && (
            <HomePage
              s={s}
              onNew={newOrder}
              onExpense={() => setModal({ type: "transaction" })}
              onShopping={execute}
              onOpen={openOrder}
              onPage={navigate}
              onDemo={startDemo}
            />
          )}
          {page === "Encomendas" && (
            <OrdersPage s={s} onOpen={openOrder} onNew={newOrder} />
          )}
          {page === "Agenda" && <AgendaPage s={s} onOpen={openOrder} />}
          {(page === "Produtos" || page === "Clientes") && (
            <CatalogPage
              key={page}
              s={s}
              kind={page === "Produtos" ? "products" : "customers"}
              onProduct={(value) => setModal({ type: "product", value })}
              onCustomer={(value) => setModal({ type: "customer", value })}
              onSave={safeSave}
              onOpen={openOrder}
            />
          )}
          {page === "Financeiro" && (
            <FinancePage
              s={s}
              onNew={() => setModal({ type: "transaction" })}
              onEdit={(value) => setModal({ type: "transaction", value })}
              onOpen={openOrder}
            />
          )}
          {page === "Configurações" && (
            <SettingsPage
              s={s}
              onSave={async (cmd) => {
                await execute(cmd);
                setToast("Preferências salvas.");
              }}
              onBackup={() => void backup()}
              onFile={(file) => void importFile(file)}
              onReset={() => setModal({ type: "reset" })}
              onSupport={() => setModal({ type: "support" })}
              onDemo={startDemo}
              onFolder={quickFolder}
              folderLabel={folderLabel}
            />
          )}
        </main>
        <footer className="app-footer">
          <span>
            <Heart size={12} />
            Feito para quem transforma carinho em renda.
          </span>
          <button onClick={() => setModal({ type: "support" })}>
            <Coffee size={14} />
            Apoie o desenvolvedor
          </button>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navegação no celular">
        {(["Início", "Encomendas", "Produtos", "Financeiro"] as Page[]).map(
          (p) => {
            const Icon = icons[p];
            return (
              <button
                key={p}
                className={page === p ? "active" : ""}
                aria-current={page === p ? "page" : undefined}
                onClick={() => navigate(p)}
              >
                <Icon size={21} />
                <span>{p}</span>
              </button>
            );
          },
        )}
        <button
          className={
            ["Agenda", "Clientes", "Configurações"].includes(page)
              ? "active"
              : ""
          }
          onClick={() => setMore(!more)}
          aria-expanded={more}
        >
          <MoreHorizontal size={22} />
          <span>Mais</span>
        </button>
      </nav>
      {more && (
        <div className="more-menu">
          {(["Agenda", "Clientes", "Configurações"] as Page[]).map((p) => {
            const Icon = icons[p];
            return (
              <button key={p} onClick={() => navigate(p)}>
                <Icon size={18} />
                {p}
              </button>
            );
          })}
          <button onClick={quickFolder}>
            <FolderOpen size={18} />
            {folderLabel}
          </button>
          <button
            onClick={() => {
              setMore(false);
              setModal({ type: "support" });
            }}
          >
            <Coffee size={18} />
            Apoiar desenvolvedor
          </button>
        </div>
      )}
      {toast && !modal && (
        <div className="toast" role="status">
          <Info size={18} />
          <span>{toast}</span>
          <button aria-label="Fechar aviso" onClick={() => setToast("")}>
            <X size={17} />
          </button>
        </div>
      )}
      {modal && (
        <ModalShell
          key={modal.type + ("id" in modal ? modal.id : "")}
          title={modalTitle}
          feedback={toast}
          onDismissFeedback={() => setToast("")}
          onClose={() => setModal(null)}
          wide={modal.type === "order" || modal.type === "detail"}
        >
          {modal.type === "folder" && (
            <FolderPanel
              state={folder}
              onLink={chooseFolder}
              onReconnect={() =>
                void folderAction(
                  () => folderManager.reconnect(),
                  "Acesso à pasta reativado.",
                )
              }
              onSave={() =>
                void folderAction(
                  () => folderManager.saveNow(),
                  "Cópia salva na pasta vinculada.",
                )
              }
              onUnlink={() =>
                void folderAction(
                  () => folderManager.unlink(),
                  "Pasta desvinculada. As cópias existentes foram preservadas.",
                )
              }
            />
          )}
          {modal.type === "order" && (
            <OrderForm
              s={s}
              value={modal.value}
              quick={modal.quick}
              onSave={save}
            />
          )}
          {modal.type === "customer" && (
            <CustomerForm value={modal.value} onSave={save} />
          )}
          {modal.type === "product" && (
            <ProductForm value={modal.value} onSave={save} />
          )}
          {modal.type === "transaction" && (
            <TransactionForm value={modal.value} onSave={save} />
          )}
          {modal.type === "detail" && current && (
            <OrderDetail
              key={current.id + current.updatedAt}
              s={s}
              order={current}
              onEdit={() => setModal({ type: "order", value: current })}
              onPayment={(refund) =>
                setModal({ type: "payment", id: current.id, refund })
              }
              onStatus={(status, date) => statusChange(current, status, date)}
              onWhatsApp={() => setModal({ type: "whatsapp", id: current.id })}
            />
          )}
          {modal.type === "payment" && current && (
            <PaymentForm
              s={s}
              order={current}
              refund={modal.refund}
              onSave={save}
            />
          )}
          {modal.type === "whatsapp" && current && (
            <WhatsAppForm s={s} order={current} />
          )}
          {modal.type === "support" && (
            <div className="support-pix">
              <span className="support-heart">
                <Heart size={29} />
              </span>
              <p>
                Curtiu o Meu Ateliê? Se quiser apoiar meu trabalho, é só apontar
                a câmera para o QR Code.
              </p>
              <div className="qr-clip">
                <img
                  src={supportQr}
                  alt="QR Code Pix para apoiar o desenvolvedor"
                />
              </div>
              <strong>Lucio Danilo Ambrosio dos Santos Olivera</strong>
              <p className="muted small">
                Pix para apoiar o desenvolvimento do Meu Ateliê. O valor fica
                por sua conta. Obrigado! ❤️
              </p>
              <button
                className="button secondary"
                onClick={() => setModal(null)}
              >
                Fechar (mas manda boas energias 😄)
              </button>
            </div>
          )}
          {modal.type === "import" && (
            <>
              <div className="notice warning">
                {demo
                  ? "A restauração substituirá apenas esta demonstração."
                  : "A restauração substituirá todos os dados reais deste navegador."}{" "}
                Exporte o backup atual antes de continuar.
              </div>
              <ul className="import-summary">
                <li>{modal.state.orders.length} encomendas</li>
                <li>{modal.state.payments.length} pagamentos e devoluções</li>
                <li>{modal.state.transactions.length} movimentações</li>
                <li>{modal.state.products.length} produtos</li>
                <li>{modal.state.customers.length} clientes</li>
              </ul>
              <p className="muted">
                Ateliê do arquivo: {modal.state.settings.name}
              </p>
              <div className="form-actions">
                <button
                  className="button secondary"
                  onClick={() => void backup()}
                >
                  <Download size={16} />
                  Backup atual
                </button>
                <button
                  className="button primary"
                  onClick={async () => {
                    try {
                      if (demo) setDemo(modal.state);
                      else {
                        await db.replace(modal.state);
                        folderManager.schedule();
                      }
                      setModal(null);
                      setToast("Backup restaurado com sucesso.");
                    } catch (e) {
                      setToast(
                        "Falha ao restaurar. Seus dados anteriores foram preservados. " +
                          (e as Error).message,
                      );
                    }
                  }}
                >
                  Confirmar substituição
                </button>
              </div>
            </>
          )}
          {modal.type === "reset" && (
            <ResetForm
              onReset={async () => {
                try {
                  if (demo) setDemo(emptyState());
                  else {
                    await folderManager.unlink();
                    await db.replace(emptyState());
                  }
                  setModal(null);
                  setPage("Início");
                  setToast("Dados locais apagados.");
                } catch (e) {
                  setToast((e as Error).message);
                }
              }}
            />
          )}
        </ModalShell>
      )}
    </div>
  );
}
