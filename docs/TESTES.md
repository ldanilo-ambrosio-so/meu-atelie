# Verificação da V1 — 26/12/2026

Ambiente: Linux, Node.js 22.19.0, npm 10.9.3, Google Chrome 151.0.7922.137 em modo headless. Versões exatas das dependências no `package-lock.json`.

## Resultados executados

| Comando / verificação | Resultado |
| --- | --- |
| `npm run build` | TypeScript e build de produção passaram |
| `npm test` | 25 testes passaram, em 2 arquivos |
| `npm run test:ui -- --config playwright.file.config.ts` | 13 testes passaram abrindo o arquivo por `file://`, sem servidor |
| `npm audit` | 0 vulnerabilidades reportadas, incluindo dependências de desenvolvimento |
| `bash -n iniciar-app.sh` | Sintaxe válida |
| Comparação da licença com Bancada | Arquivos idênticos; cópia distribuída em `public/LICENSE.txt` também idêntica |
| Versão anterior servida em `/atelie/` por HTTP | Verificação histórica passou; uso atual recomendado é abrir o arquivo diretamente |

O build emite dois avisos sobre comentários `@__PURE__` na dependência Zod. Os comentários são removidos pelo bundler; o build termina com sucesso. A versão atual gera um JavaScript IIFE e incorpora código, CSS, imagens e licença no `index.html`, com cerca de 11,5 MB após incorporar as cinco artes fornecidas e o logotipo da referência. A cópia em `dist/index.html` é idêntica ao arquivo da raiz. As imagens originais foram comparadas byte a byte com os arquivos fornecidos.

## Domínio e persistência

Cobertura de moeda em centavos, quantidades fracionadas, arredondamento por linha, desconto inválido, quantidades inválidas, sinal/saldo, deduplicação, entrega independente do pagamento, competência por entrega efetiva, cancelamento, devolução, pagamento excessivo, bloqueio de valores futuros, redução de pedido já recebido, snapshots de produto, venda rápida, retirada, correção de movimentação e ordenação de horários.

Lista de compras: adição, marcação, remoção, ausência de efeitos no caixa, integridade dos itens e compatibilidade com backups antigos sem a lista.

Backup: ida e volta completa, IDs duplicados, vínculos órfãos, total forjado, lançamento ausente, datas impossíveis, versão incompatível e JSON malformado. CSV: BOM, aspas e proteção de fórmulas. WhatsApp: normalização e telefone incompleto.

Integração em IndexedDB simulado (`fake-indexeddb`): esquema v1, fechamento/reabertura, rollback de sinal inválido, restauração válida e inválida, falha simulada durante escrita de restauração, dois recebimentos concorrentes e repetição do mesmo pagamento. Não existem migrações legadas nesta primeira versão; futuras migrações precisam de testes próprios.

## Interface e acessibilidade

1. Criar pedido com sinal, receber saldo, entregar, recarregar, conferir caixa/vendas, exportar JSON/CSV, apagar com confirmação e restaurar o backup.
2. Cancelar e devolver o sinal sem gerar saldo pendente ou gasto operacional incorreto.
3. Cadastrar cliente/produto, vender 1,5 kg e impedir redução abaixo do recebido.
4. Alternar demonstração isolada, usar agenda, abrir apoio Pix, fechar com Escape e devolver foco ao botão original.
5. Verificar ausência de rolagem horizontal na página inicial, financeiro e formulário em 1440, 1024, 768, 390 e 320 px.
6. Auditoria axe-core WCAG 2 A/AA e 2.1 AA: início, encomendas, financeiro, configurações e formulário, sem violações reportadas.
7. Registrar venda rápida, gasto, correção de gasto e retirada; verificar caixa e histórico sem duplicações.
8. Rejeitar backup inválido e impedir que formulário antigo sobrescreva encomenda alterada em outra janela.
9. Agenda, clientes e configurações em 320 px; auditoria da tela inicial e navegação inferior, sem violações reportadas; valores dos cartões sem ultrapassar seus limites nos exemplos.
10. Mostrar erro de entrega futura dentro da janela e corrigir a data efetiva de pedido entregue com histórico.
11. Adicionar e marcar um item de compras, recarregar e conferir a marcação, remover e recarregar novamente; caixa permanece intacto.
12. Abrir o HTML em modo offline, cadastrar pedido e sinal, recarregar, conferir os registros, visualizar QR Code e baixar a licença, sem requisitar arquivos externos.
13. Copiar somente o HTML para uma pasta isolada, abrir sem internet, salvar uma encomenda, fechar completamente o navegador e reabrir com o mesmo perfil: dados preservados.

Revisão visual realizada nas capturas [desktop na proporção da referência](preview-referencia-desktop.png), [celular](preview-referencia-mobile.png), [320 px](preview-referencia-320.png) e [apoio ao desenvolvedor](preview-apoio.png). As capturas usam dados fictícios isolados.

## Limites da verificação

Os tamanhos de celular foram simulados no Chrome. Não foram executados testes em aparelhos Android/iPhone reais, Safari, Firefox ou leitores de tela reais. A auditoria automatizada complementa, mas não substitui, a avaliação humana de acessibilidade. Não houve teste de grande volume, perda física de dispositivo ou falha real de disco; a falha de gravação foi simulada transacionalmente.

Não há PWA/service worker. O arquivo HTML autossuficiente foi testado sem internet, inclusive após fechar e reabrir o navegador. O armazenamento de `file://` continua sujeito ao comportamento de cada navegador; o teste de persistência usou Chrome com o mesmo arquivo e perfil. Não houve publicação, acesso a servidor de produção ou envio automático de mensagens/pagamentos.

## Revisão final das artes

Após o ajuste final de composição, as verificações de acessibilidade do desktop, navegação de 320 px e persistência da lista manual foram repetidas: 3 passaram. A captura na resolução original de 1672 × 941 px confirmou os painéis: encomendas de y=379 a y=911, próximas entregas de y=379 a y=650 e compras de y=670 a y=911. As cinco artes da interface carregaram incorporadas como URLs de dados; não houve rolagem horizontal em 320 px. O campo de adição de compras foi mantido à esquerda para liberar a arte de ingredientes no desktop.

## Menu lateral compacto — 27/12/2026

Build concluído e HTML aberto diretamente por `file://` no Chrome. Verificadas as janelas 1672×941, 1440×768, 1366×650, 1280×600, 1024×530, 1024×480, 900×400, 900×320, 390×650 e 390×530 (com menu móvel aberto). Em todas, `scrollHeight` e `clientHeight` do menu foram iguais, e os sete itens de navegação e o botão de apoio ficaram integralmente dentro da área visível. Sem erros JavaScript. Captura: [menu compacto](preview-menu-compacto.png).

## Vínculo de pasta — 27/12/2026

- `npm test`: 33 testes passaram, incluindo 8 de pasta (criação de cópias válidas com nomes distintos, agrupamento de alterações, permissão/reconexão, revogação, falha e nova tentativa, cancelamento e desvinculação sem apagar arquivos).
- `npx playwright test --config playwright.folder.config.ts`: 3 testes passaram. A integração de gravação usa um handle nativo de diretório OPFS no Chrome via HTTP local temporário, substituindo apenas o seletor; verificou gravação, arquivos anteriores, atualização após encomenda com sinal, serialização do handle em IndexedDB, recarga, cópia manual e desvinculação. O diálogo do sistema para uma pasta externa não foi automatizado.
- Os outros testes de pasta abriram o HTML diretamente por `file://` e verificaram cancelamento, demonstração isolada e navegador sem a API.
- `npx playwright test --config playwright.file.config.ts`: os 13 testes existentes passaram, incluindo pagamentos, cancelamentos, restauração, persistência, celular e acessibilidade.
- Verificação geométrica em 1672×941, 1440×768, 1366×650, 1280×600, 1024×530, 1024×480, 900×400, 900×320, 390×650 e 390×530: oito itens de navegação mais apoio integralmente visíveis, sem exceder `clientHeight` do menu. Captura: [atalho de pasta](preview-vincular-pasta.png).
- Build TypeScript/HTML concluído. `index.html` e `dist/index.html` idênticos; não é necessário manter servidor para usar o arquivo.

## Distribuição GitHub — 27/12/2026

Antes do envio, `npm test` passou com 33 testes e `npm run package` gerou `distribuicao/Meu-Atelie.zip`. `npm run check:release` conferiu os cinco arquivos permitidos, integridade, HTML idêntico ao build, licença e versão. O ZIP extraído foi aberto por `file://` em contexto offline; o app também foi servido localmente no caminho `/meu-atelie/`. Em ambos, a demonstração e o QR Code funcionaram sem erros JavaScript. O README utiliza os seis prints enviados pelo proprietário.
