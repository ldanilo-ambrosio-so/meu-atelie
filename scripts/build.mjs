import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
await build();
const [js, css, license, favicon] = await Promise.all([
  readFile("dist/app.js", "utf8"),
  readFile("dist/style.css", "utf8"),
  readFile("LICENSE", "utf8"),
  readFile("public/favicon.svg", "utf8"),
]);
const html = `<!doctype html>
<!-- Meu Ateliê: arquivo gerado por npm run build. Edite src/, não este arquivo.
${license}-->
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#f8f4ef"><meta name="description" content="Controle de encomendas, vendas e caixa, direto no navegador, sem servidor."><link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${Buffer.from(favicon).toString("base64")}"><title>Meu Ateliê · Encomendas feitas com carinho</title><style>${css.replace(/<\/style/gi, "<\\/style")}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await Promise.all([
  writeFile("index.html", html),
  writeFile("dist/index.html", html),
]);
console.log(
  `index.html autossuficiente gerado (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB). Abra com duplo clique; não precisa de servidor.`,
);
