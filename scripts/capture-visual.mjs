import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
const browser = await chromium.launch({
  executablePath: "/opt/google/chrome/chrome",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1672, height: 941 },
    timezoneId: "America/Sao_Paulo",
  });
  await page.goto(pathToFileURL(path.resolve("index.html")).href);
  await page.getByRole("button", { name: "Conhecer demonstração" }).click();
  await page.getByRole("button", { name: "Fechar aviso", exact: true }).click();
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  );
  await page.screenshot({
    path: "docs/preview-referencia-desktop.png",
    fullPage: false,
  });
  console.log(
    "Painéis no desktop:",
    await page
      .locator(".today-panel,.upcoming-panel,.shopping-panel")
      .evaluateAll((nodes) =>
        nodes.map((n) => ({
          classe: n.className,
          top: Math.round(n.getBoundingClientRect().top),
          bottom: Math.round(n.getBoundingClientRect().bottom),
        })),
      ),
  );
  if (
    !(await page.evaluate(() =>
      [...document.images].every(
        (img) =>
          img.complete && img.naturalWidth > 0 && img.src.startsWith("data:"),
      ),
    ))
  )
    throw Error("Arte não incorporada ou não carregada.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "docs/preview-referencia-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 844 });
  console.log(
    "320px:",
    await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    })),
  );
  await page.screenshot({
    path: "docs/preview-referencia-320.png",
    fullPage: true,
  });
} finally {
  await browser.close();
}
