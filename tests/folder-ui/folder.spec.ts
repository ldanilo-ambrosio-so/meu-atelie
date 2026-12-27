import { test, expect } from "@playwright/test";
import path from "node:path";
import { pathToFileURL } from "node:url";

test("atalho vincula uma pasta, salva cópias e recupera o vínculo ao recarregar", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: async () => {
        const root = await navigator.storage.getDirectory();
        return root.getDirectoryHandle("Backups-do-teste", { create: true });
      },
    });
  });
  await page.goto("/");
  const nav = page.locator(".sidebar nav");
  await expect(
    nav.getByRole("button", { name: "Configurações", exact: true }),
  ).toBeVisible();
  const labels = await nav.getByRole("button").allTextContents();
  expect(labels.slice(-2).map((s) => s.trim())).toEqual([
    "Configurações",
    "Vincular pasta",
  ]);
  await nav
    .getByRole("button", { name: "Vincular pasta", exact: true })
    .click();
  await expect(
    nav.getByRole("button", { name: "Pasta vinculada", exact: true }),
  ).toBeVisible();
  async function copies() {
    return page.evaluate(async () => {
      const saved = await new Promise<
        { handle: FileSystemDirectoryHandle } | undefined
      >((resolve, reject) => {
        const opening = indexedDB.open("meu-atelie-vinculo-pasta");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const db = opening.result;
          const tx = db.transaction("links", "readonly");
          const request = tx.objectStore("links").get("main");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
          tx.oncomplete = () => db.close();
        };
      });
      const memory = window as Window & {
        testFolder?: FileSystemDirectoryHandle;
      };
      const dir = saved?.handle ?? memory.testFolder;
      if (!dir) return [];
      memory.testFolder = dir;
      const copies = [];
      for await (const [name, h] of dir.entries()) {
        if (h.kind !== "file") continue;
        const text = await (await h.getFile()).text();
        // Arquivos recém-criados ficam vazios até createWritable.close().
        if (!text.trim()) continue;
        try {
          copies.push({ name, content: JSON.parse(text) });
        } catch {
          continue;
        }
      }
      return copies.sort((a, b) => a.name.localeCompare(b.name));
    });
  }
  await expect.poll(async () => (await copies()).length).toBe(1);
  expect((await copies())[0].content.data.orders).toEqual([]);
  await page
    .getByRole("button", { name: "Nova encomenda", exact: true })
    .click();
  await page
    .getByLabel("Descrição · item 1", { exact: true })
    .fill("Bolo salvo na pasta");
  await page
    .getByLabel("Preço por medida (R$) · item 1", { exact: true })
    .fill("180");
  await page
    .getByLabel("Sinal já recebido (R$, opcional)", { exact: true })
    .fill("60");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Criar encomenda", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect.poll(async () => (await copies()).length).toBe(2);
  let data = await copies();
  expect(data[1].content.data.orders).toHaveLength(1);
  expect(data[1].content.data.payments[0].amount).toBe(6000);
  expect(data[0].content.data.orders).toEqual([]);
  await page.reload();
  await expect(
    nav.getByRole("button", { name: "Pasta vinculada", exact: true }),
  ).toBeVisible();
  await nav
    .getByRole("button", { name: "Pasta vinculada", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Backups-do-teste");
  await page
    .getByRole("button", { name: "Salvar cópia agora", exact: true })
    .click();
  await expect.poll(async () => (await copies()).length).toBe(3);
  await page.getByRole("button", { name: "Desvincular", exact: true }).click();
  await expect(
    nav.getByRole("button", { name: "Vincular pasta", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText(
    "Nenhuma pasta vinculada",
  );
  await page.getByRole("button", { name: "Fechar janela" }).click();
  data = await copies();
  expect(data).toHaveLength(3);
  await page.reload();
  await expect(
    nav.getByRole("button", { name: "Vincular pasta", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".order-row")).toContainText("Bolo salvo na pasta");
});

test("arquivo local trata cancelamento e bloqueia vínculo na demonstração", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.assign(window, { pickerCalls: 0 });
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: async () => {
        (window as unknown as { pickerCalls: number }).pickerCalls++;
        throw new DOMException("Cancelado", "AbortError");
      },
    });
  });
  await page.goto(pathToFileURL(path.resolve("index.html")).href);
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: "Vincular pasta", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(
    await page.evaluate(
      () => (window as unknown as { pickerCalls: number }).pickerCalls,
    ),
  ).toBe(1);
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: "Vincular pasta", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Saia da demonstração");
  expect(
    await page.evaluate(
      () => (window as unknown as { pickerCalls: number }).pickerCalls,
    ),
  ).toBe(1);
});

test("arquivo local explica indisponibilidade sem mostrar seleção falsa", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: undefined,
    }),
  );
  await page.goto(pathToFileURL(path.resolve("index.html")).href);
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: "Vincular pasta", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Chrome ou Edge");
  await expect(
    page.getByRole("button", { name: "Escolher pasta", exact: true }),
  ).toBeDisabled();
});
