import { test, expect, type Page } from "@playwright/test";
async function nav(page: Page, name: string) {
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: new RegExp("^" + name + "(?: [0-9]+)?$") })
    .click();
}
async function newOrder(
  page: Page,
  description = "Bolo de aniversário",
  price = "180",
  signal = "60",
) {
  await page
    .getByRole("button", { name: "Nova encomenda", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Descrição · item 1", { exact: true })
    .fill(description);
  await page
    .getByLabel("Preço por medida (R$) · item 1", { exact: true })
    .fill(price);
  if (signal)
    await page
      .getByLabel("Sinal já recebido (R$, opcional)", { exact: true })
      .fill(signal);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Criar encomenda", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
}
test("encomenda com sinal, saldo, entrega, persistência, backup e exportação", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await expect(page.getByText("Seu ateliê começa por aqui.")).toBeVisible();
  await newOrder(page);
  await expect(
    page.locator(".summary-card").filter({ hasText: "A receber" }),
  ).toContainText("R$ 120,00");
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await expect(page.getByRole("dialog")).toContainText("R$ 60,00");
  await page
    .getByRole("button", { name: "Registrar recebimento", exact: true })
    .click();
  await expect(page.getByLabel("Valor (R$)", { exact: true })).toHaveValue(
    "120,00",
  );
  await page.getByRole("button", { name: "Confirmar recebimento" }).click();
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("combobox", { name: /^Etapa de produção/ })
    .selectOption("Entregue");
  await expect(
    page.getByRole("combobox", { name: /^Etapa de produção/ }),
  ).toHaveValue("Entregue");
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await page.reload();
  await nav(page, "Financeiro");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Recebido no período" }),
  ).toContainText("R$ 180,00");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Vendas entregues" }),
  ).toContainText("R$ 180,00");
  await expect(page.locator(".ledger-row")).toHaveCount(2);
  await nav(page, "Configurações");
  const [backup] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Baixar backup completo" }).click(),
  ]);
  const path = await backup.path();
  expect(path).toBeTruthy();
  const fs = await import("node:fs/promises");
  const data = JSON.parse(await fs.readFile(path!, "utf8"));
  expect(data.data.orders).toHaveLength(1);
  expect(data.data.payments).toHaveLength(2);
  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page
      .locator(".export-options")
      .getByRole("button", { name: "Encomendas", exact: true })
      .click(),
  ]);
  expect(csv.suggestedFilename()).toMatch(/\.csv$/);
  await page
    .getByRole("button", { name: "Apagar todos os dados", exact: true })
    .click();
  await page.getByLabel("Digite APAGAR para confirmar").fill("APAGAR");
  await page
    .getByRole("button", { name: "Confirmar exclusão de todos os dados" })
    .click();
  await expect(page.getByText("Seu ateliê começa por aqui.")).toBeVisible();
  await nav(page, "Configurações");
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByRole("dialog")).toContainText("1 encomendas");
  await page.getByRole("button", { name: "Confirmar substituição" }).click();
  await nav(page, "Encomendas");
  await expect(page.locator(".order-row")).toHaveCount(1);
  await page.reload();
  await nav(page, "Encomendas");
  await expect(page.locator(".order-row")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("cancelamento e devolução preservam caixa e não deixam saldo pendente", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await newOrder(page);
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("combobox", { name: /^Etapa de produção/ })
    .selectOption("Cancelado");
  await expect(page.getByRole("dialog")).toContainText("Devolução pendente");
  await page
    .getByRole("button", { name: "Registrar devolução", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Registrar devolução", exact: true })
    .click();
  await nav(page, "Financeiro");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Saldo do período" }),
  ).toContainText("R$ 0,00");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Recebido no período" }),
  ).toContainText("R$ 0,00");
  await expect(page.locator(".ledger-row")).toHaveCount(2);
});
test("catálogo, quantidades fracionadas, cliente e alteração de pedido recebido", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await nav(page, "Clientes");
  await page.getByRole("button", { name: "Novo cliente", exact: true }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Maria");
  await page.getByLabel("Telefone com DDD").fill("11999999999");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await nav(page, "Produtos");
  await page.getByRole("button", { name: "Novo produto", exact: true }).click();
  await page.getByLabel("Nome do produto").fill("Bolo por quilo");
  await page.getByLabel("Vendido por").selectOption("kg");
  await page.getByLabel("Preço de venda (R$)", { exact: true }).fill("100");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await nav(page, "Encomendas");
  await page
    .getByRole("button", { name: "Nova encomenda", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: /^Cliente \(opcional\)/ })
    .selectOption({ label: "Maria" });
  await page
    .getByRole("combobox", { name: /^Produto do catálogo · item 1/ })
    .selectOption({ label: "Bolo por quilo" });
  await page.getByLabel("Quantidade · item 1", { exact: true }).fill("1,5");
  await page.getByLabel("Sinal já recebido (R$, opcional)").fill("100");
  await expect(page.locator(".order-total")).toContainText("R$ 150,00");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Criar encomenda", exact: true })
    .click();
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await page.getByRole("button", { name: "Editar pedido" }).click();
  await page
    .getByLabel("Preço por medida (R$) · item 1", { exact: true })
    .fill("50");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("alert")).toContainText("devolução");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await expect(page.getByRole("dialog")).toContainText("R$ 150,00");
});
test("demonstração isolada, agenda, apoio e navegação por teclado", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  await expect(page.locator(".demo-banner")).toBeVisible();
  await expect(page.locator(".order-row")).toHaveCount(3);
  await nav(page, "Agenda");
  await expect(page.locator(".calendar-day")).toHaveCount(
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(),
  );
  await page.getByRole("button", { name: /Sair da demonstração/ }).click();
  await expect(page.locator(".order-row")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Me ajuda aí? ☕", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Lucio Danilo Ambrosio dos Santos Olivera",
  );
  await expect(page.locator(".qr-clip img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Me ajuda aí? ☕", exact: true }),
  ).toBeFocused();
});
test("celular 320–1440 px, formulários e telas sem rolagem horizontal", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `Início em ${width}`,
    ).toBe(true);
    if (width <= 760)
      await page
        .locator(".bottom-nav")
        .getByRole("button", { name: "Encomendas", exact: true })
        .click();
    else await nav(page, "Encomendas");
    await page
      .getByRole("button", { name: "Nova encomenda", exact: true })
      .click();
    expect(
      await page
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      `Formulário em ${width}`,
    ).toBe(true);
    await page.keyboard.press("Escape");
    if (width <= 760)
      await page
        .locator(".bottom-nav")
        .getByRole("button", { name: "Financeiro", exact: true })
        .click();
    else await nav(page, "Financeiro");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `Financeiro em ${width}`,
    ).toBe(true);
    if (width <= 760)
      await page
        .locator(".bottom-nav")
        .getByRole("button", { name: "Início", exact: true })
        .click();
    else await nav(page, "Início");
  }
  expect(errors).toEqual([]);
});

test("acessibilidade: contraste, rótulos, regiões e janela de cadastro", async ({
  page,
}) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  const violations = [];
  for (const route of ["Início", "Encomendas", "Financeiro", "Configurações"]) {
    if (route !== "Início") await nav(page, route);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    violations.push(
      ...result.violations.map((v) => ({
        route,
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    );
  }
  await nav(page, "Encomendas");
  await page
    .getByRole("button", { name: "Nova encomenda", exact: true })
    .click();
  const form = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  violations.push(
    ...form.violations.map((v) => ({
      route: "Formulário",
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  );
  expect(violations).toEqual([]);
});

test("venda rápida, gastos e retiradas com correção e histórico", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await nav(page, "Encomendas");
  await page.getByRole("button", { name: "Venda rápida", exact: true }).click();
  await page
    .getByLabel("Descrição · item 1", { exact: true })
    .fill("Fatia de bolo");
  await page
    .getByLabel("Preço por medida (R$) · item 1", { exact: true })
    .fill("20");
  await page
    .getByRole("button", { name: "Registrar venda", exact: true })
    .click();
  await nav(page, "Financeiro");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Vendas entregues" }),
  ).toContainText("20,00");
  await expect(page.locator(".ledger-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Nova movimentação" }).click();
  await page.getByLabel("Descrição", { exact: true }).fill("Embalagens");
  await page.getByLabel("Valor (R$)", { exact: true }).fill("5");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(
    page.locator(".summary-card").filter({ hasText: "Gastos pagos" }),
  ).toContainText("5,00");
  await page.locator(".ledger-row").filter({ hasText: "Embalagens" }).click();
  await page.getByLabel("Valor (R$)", { exact: true }).fill("4");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".ledger-row")).toHaveCount(2);
  await expect(
    page.locator(".ledger-row").filter({ hasText: "Embalagens" }),
  ).toContainText("corrigido");
  await page.getByRole("button", { name: "Nova movimentação" }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Tipo de movimentação")
    .selectOption("retirada");
  await page.getByLabel("Descrição", { exact: true }).fill("Retirada pessoal");
  await page.getByLabel("Valor (R$)", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(
    page.locator(".summary-card").filter({ hasText: "Saldo do período" }),
  ).toContainText("13,00");
  await expect(
    page.locator(".summary-card").filter({ hasText: "Gastos pagos" }),
  ).toContainText("4,00");
});

test("backup inválido não altera dados e duplicação de janela não perde atualizações", async ({
  page,
  context,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await newOrder(page);
  await nav(page, "Configurações");
  await page.locator("input[type=file]").setInputFiles({
    name: "invalido.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":999}'),
  });
  await expect(page.getByRole("status")).toContainText("Backup inválido");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await nav(page, "Encomendas");
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await page.getByRole("button", { name: "Editar pedido" }).click();
  const other = await context.newPage();
  await other.goto(process.env.ATELIE_FILE_URL || "/");
  await other.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await other.getByRole("button", { name: "Editar pedido" }).click();
  await other
    .getByLabel("Descrição · item 1", { exact: true })
    .fill("Bolo atualizado na outra janela");
  await other.getByRole("button", { name: "Salvar alterações" }).click();
  await page
    .getByLabel("Descrição · item 1", { exact: true })
    .fill("Edição antiga");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("alert")).toContainText("outra janela");
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await expect(page.locator(".order-row")).toContainText(
    "Bolo atualizado na outra janela",
  );
  await other.close();
});

test("telas secundárias no celular e acessibilidade da navegação inferior", async ({
  page,
}) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  for (const route of ["Agenda", "Clientes", "Configurações"]) {
    await page
      .locator(".bottom-nav")
      .getByRole("button", { name: "Mais", exact: true })
      .click();
    await page
      .locator(".more-menu")
      .getByRole("button", { name: route, exact: true })
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      route,
    ).toBe(true);
  }
  await page
    .locator(".bottom-nav")
    .getByRole("button", { name: "Início", exact: true })
    .click();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
  const brokenMoney = await page
    .locator(".summary-card .money-number")
    .evaluateAll((nodes) =>
      nodes
        .filter(
          (n) =>
            n.getBoundingClientRect().right >
            n.closest(".summary-card")!.getBoundingClientRect().right,
        )
        .map((n) => n.textContent),
    );
  expect(brokenMoney).toEqual([]);
});

test("erro de etapa fica visível na janela e entrega efetiva pode ser corrigida", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await newOrder(page);
  await page.getByRole("button", { name: /Abrir pedido 1/ }).click();
  await page.getByLabel("Data de entrega efetiva").fill("2099-01-01");
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Etapa de produção").selectOption("Entregue");
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "futuro",
  );
  await expect(page.getByLabel("Etapa de produção")).toHaveValue("Confirmado");
  const max = await page
    .getByLabel("Data de entrega efetiva")
    .getAttribute("max");
  await page.getByLabel("Data de entrega efetiva").fill(max!);
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Etapa de produção").selectOption("Entregue");
  await expect(page.getByLabel("Etapa de produção")).toHaveValue("Entregue");
  await page.getByLabel("Data de entrega efetiva").fill("2025-01-01");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Corrigir data de entrega" }).click();
  await expect(page.getByLabel("Data de entrega efetiva")).toHaveValue(
    "2025-01-01",
  );
  await page.getByText(/Histórico de alterações/).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Data de entrega corrigida",
  );
});

test("lista de compras manual é salva no arquivo sem alterar o caixa", async ({
  page,
}) => {
  await page.goto(process.env.ATELIE_FILE_URL || "/");
  await page
    .getByLabel("Novo item da lista de compras")
    .fill("Leite condensado");
  await page
    .getByRole("button", {
      name: "Adicionar item à lista de compras",
      exact: true,
    })
    .click();
  await expect(page.locator(".shopping-items")).toContainText(
    "Leite condensado",
  );
  await page
    .locator(".shopping-items")
    .getByRole("checkbox", { name: "Leite condensado", exact: true })
    .check();
  await expect(
    page.locator(".shopping-items").getByRole("checkbox"),
  ).toBeEnabled();
  await expect(
    page.locator(".shopping-items").getByRole("checkbox"),
  ).toBeChecked();
  await page.reload();
  await expect(
    page
      .locator(".shopping-items")
      .getByRole("checkbox", { name: "Leite condensado", exact: true }),
  ).toBeChecked();
  await expect(
    page.locator(".summary-card").filter({ hasText: "Gastos no mês" }),
  ).toContainText("R$ 0,00");
  await page
    .getByRole("button", {
      name: "Remover Leite condensado da lista",
      exact: true,
    })
    .click();
  await expect(page.locator(".shopping-items")).not.toBeVisible();
  await page.reload();
  await expect(page.locator(".shopping-items")).not.toBeVisible();
});
