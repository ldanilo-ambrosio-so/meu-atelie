# Modelo de dados e migrações

React + TypeScript + Vite. O build gera um `index.html` autossuficiente: JavaScript clássico IIFE, CSS, favicon, ilustrações, licença e QR Code incorporados. Ele abre por `file://`, sem servidor, imports de módulos ou busca de arquivos externos. `dev.html` mantém a entrada de desenvolvimento; `scripts/build.mjs` produz o arquivo pronto. Interface em `src/App.tsx`, formulários em `src/forms.tsx`, regras puras e validação em `src/domain.ts`, persistência em `src/repository.ts`. Dexie encapsula o IndexedDB; `useLiveQuery` acompanha alterações, inclusive em outras abas do mesmo navegador/origem.

## Banco local

Banco permanente: `meu-atelie-v1`. O nome deve ser mantido nas próximas migrações, inclusive ao implementar V2/V3 do produto. A versão do esquema IndexedDB começa em 1; versão do produto, banco e backup são conceitos independentes.

| Tabela | Conteúdo | Índices além do ID |
| --- | --- | --- |
| settings | nome do negócio, proprietário, saldo inicial, onboarding, última exportação, lista manual de compras | nenhum |
| customers | contato e endereço opcionais, observações, arquivamento | name, phone |
| products | categoria, unidade, preço e custo manual opcionais, arquivamento | name, category |
| orders | itens com snapshot, datas, totais, cliente, etapa, histórico | number único, date, status, customerId |
| payments | recebimentos e devoluções imutáveis com valor positivo | orderId, date, sourceId |
| transactions | caixa vinculado ou manual; correções manuais com histórico | date, origin, sourceId, kind |

IDs são UUIDs, exceto `settings.id = main`. Clientes e produtos de demonstração usam identificadores locais próprios, aceitos pelo mesmo esquema. Datas civis usam `YYYY-MM-DD`, horário `HH:mm`; instantes de auditoria usam ISO UTC. Formatação em pt-BR. Valores monetários em centavos inteiros; saldo inicial pode ser negativo. Quantidades são strings decimais normalizadas, com até três casas, sem ponto flutuante no cálculo monetário. Cada linha usa BigInt intermediário e arredondamento de meio centavo para cima; total soma as linhas fechadas em centavos.

## Integridade e atomicidade

Cada comando real abre uma transação de leitura/escrita sobre todas as tabelas, obtém o estado atual, aplica as regras, valida o conjunto e persiste antes de atualizar a interface. Isso serializa duas gravações concorrentes e evita que um sinal seja salvo sem seu lançamento no caixa. IDs de pagamento tornam a repetição idempotente. Reutilizar o ID com conteúdo diferente é rejeitado. Sinal inicial só é criado ao inserir uma encomenda nova.

As regras validam IDs, números de pedidos únicos, vínculos, total recalculado, valores líquidos, limites de reembolso e correspondência de um lançamento por pagamento. Edições de pedidos informam `expectedUpdatedAt`: alterações concorrentes exigem reabrir o formulário. Etapa e entrega efetiva existentes só mudam pelo comando de etapa, com confirmação na interface.

Arquivamento preserva referências. Pedidos preservam descrição, quantidade, preço e custo dos itens, independentemente do catálogo atual. Não há baixa de estoque nesta versão.

A V1 lê o conjunto local para os resumos e validações, apropriado ao uso individual de pequeno volume. Os limites de esquema são proteções de validação, não promessa de desempenho com dezenas de milhares de registros. Antes de ampliar o público/volume, medir e otimizar consultas e gravações incrementais.

## Backup

Envelope: `{ app: "meu-atelie", version: 1, exportedAt: <ISO>, data: <estado> }`. Importação valida JSON, envelope, esquema, tamanho de até 20 MB, totais e referências antes de solicitar confirmação. A substituição limpa e insere todas as tabelas na mesma transação; qualquer erro reverte integralmente. Não existe mesclagem implícita.

A data de último backup registra a geração do download, sem poder garantir que o usuário guardou o arquivo. A interface pede conferir o download.

## Próxima migração

Adicionar `db.version(2).stores(...).upgrade(...)` no mesmo banco. Preservar IDs e dados antigos, definir valores ausentes e testar abertura de um banco v1 real antes de liberar. Se o formato do backup mudar, introduzir versão e conversor explícitos; não aceitar versões desconhecidas como se fossem v1. Não usar `db.delete()` nem limpar registros durante atualização da aplicação.

V1 é a primeira versão; não há migração legada nem importação dos formatos Bancada/Renda Extra. Os testes cobrem criação do esquema, fechamento/reabertura, substituição transacional e rollback. Migrações futuras ainda precisam de seus próprios testes.

## Abertura direta

A versão local mantém o mesmo esquema IndexedDB e formato de backup. Não lê automaticamente os dados de uma versão servida em HTTP: o usuário precisa exportar e restaurar o backup. O comportamento de armazenamento em `file://` varia entre navegadores; foi verificado no Chrome. Não assumir que mover o HTML ou trocar de navegador mantém o mesmo acesso aos dados. O próprio HTML não é modificado quando o usuário cadastra uma encomenda; os registros permanecem no navegador, e o backup JSON é o meio de transporte dos dados.

Atualizar o código com `npm run build` sobrescreve apenas o HTML gerado, sem apagar o IndexedDB. Nenhuma dependência de runtime é baixada ao abrir o arquivo. O botão de licença baixa o texto MIT incorporado, e o QR Code usa uma URL de dados. O script `iniciar-app.sh` somente abre o arquivo, sem npm ou serviço.

## Lista manual de compras

`settings.shoppingList` contém `{id, label, checked}[]`. É um campo aditivo, com padrão vazio na validação; backups anteriores sem ele continuam importáveis. O nome e a versão do banco não mudaram. Os comandos de adicionar, marcar e remover usam a mesma transação do repositório e não criam pagamentos, gastos ou movimentos de estoque. A demonstração tem sua própria lista isolada. A marcação apresenta retorno imediato e reverte visualmente se a gravação falhar.

## Vínculo de pasta de backups

`src/folderBackup.ts` mantém o acesso nativo à pasta num banco separado, `meu-atelie-vinculo-pasta`, versão 1, tabela `links`. O handle e a última data de cópia não entram no JSON exportado. A base principal não sofreu migração. O vínculo é consultado no início, sem solicitar autorização automaticamente; renovar a permissão e escolher pasta requerem clique explícito.

Cada gravação usa uma fotografia atual validada do banco principal, `makeBackup`, um arquivo novo com timestamp/UUID e `createWritable`/`close`. Alterações próximas são agrupadas por 700 ms. A fila serializa as cópias. Erros de permissão ou escrita são exibidos e não desfazem os registros já salvos no navegador; a operação pode ser repetida. Não há leitura/mesclagem automática de backups, exclusão de arquivos ou substituição de cópias anteriores. Desvincular cancela a programação; apagar todos os dados também esquece o vínculo. A demonstração não agenda gravações na pasta.

Referências da API: [seletor de pasta](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker) e [permissão do handle](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemHandle/requestPermission).
