import { test, expect } from "@playwright/test";
import path from "node:path";
import { pathToFileURL } from "node:url";

test("arquivo HTML único funciona offline sem dependências externas", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  const errors: string[] = [],
    requests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(pathToFileURL(path.resolve("index.html")).href);
  await expect(
    page.getByRole("heading", { name: /Bom dia|Boa tarde|Boa noite/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Nova encomenda", exact: true })
    .click();
  await page
    .getByLabel("Descrição · item 1", { exact: true })
    .fill("Bolo salvo direto no arquivo");
  await page
    .getByLabel("Preço por medida (R$) · item 1", { exact: true })
    .fill("180");
  await page.getByLabel("Sinal já recebido (R$, opcional)").fill("60");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Criar encomenda", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.locator(".summary-card").filter({ hasText: "A receber" }),
  ).toContainText("R$ 120,00");
  await page.reload();
  await expect(
    page.locator(".summary-card").filter({ hasText: "A receber" }),
  ).toContainText("R$ 120,00");
  await expect(page.locator(".order-row")).toContainText(
    "Bolo salvo direto no arquivo",
  );
  await page
    .getByRole("button", { name: "Me ajuda aí? ☕", exact: true })
    .click();
  await page
    .locator(".qr-clip img")
    .evaluate((img: HTMLImageElement) => img.decode());
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: "Configurações", exact: true })
    .click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Licença MIT" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("LICENSE.txt");
  expect(
    requests.filter(
      (url) =>
        !url.startsWith("data:") &&
        url !== pathToFileURL(path.resolve("index.html")).href,
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test("cópia isolada mantém os dados ao fechar e reabrir o navegador", async ({}, testInfo) => {
  const { chromium } = await import("@playwright/test");
  const { mkdir, copyFile } = await import("node:fs/promises");
  const folder = testInfo.outputPath("arquivo-isolado");
  await mkdir(folder, { recursive: true });
  const html = path.join(folder, "index.html");
  await copyFile(path.resolve("index.html"), html);
  const profile = testInfo.outputPath("perfil-navegador");
  const options = { ...testInfo.project.use.launchOptions, headless: true };
  let context = await chromium.launchPersistentContext(profile, options);
  try {
    await context.setOffline(true);
    const page = await context.newPage();
    await page.goto(pathToFileURL(html).href);
    await page
      .getByRole("button", { name: "Nova encomenda", exact: true })
      .click();
    await page
      .getByLabel("Descrição · item 1", { exact: true })
      .fill("Pedido mantido ao reabrir");
    await page
      .getByLabel("Preço por medida (R$) · item 1", { exact: true })
      .fill("75");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Criar encomenda", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(
      page.locator(".summary-card").filter({ hasText: "A receber" }),
    ).toContainText("R$ 75,00");
    await context.close();
    context = await chromium.launchPersistentContext(profile, options);
    await context.setOffline(true);
    const reopened = await context.newPage();
    await reopened.goto(pathToFileURL(html).href);
    await expect(reopened.locator(".order-row")).toContainText(
      "Pedido mantido ao reabrir",
    );
    await expect(
      reopened.locator(".summary-card").filter({ hasText: "A receber" }),
    ).toContainText("R$ 75,00");
  } finally {
    await context.close();
  }
});
