# Meu Ateliê

Controle de encomendas, vendas e caixa para quem faz bolos, doces e salgados. Uma forma simples de organizar o negócio, com visual acolhedor, demonstração para conhecer os recursos e dados salvos no navegador.

**[Abrir e usar online](https://ldanilo-ambrosio-so.github.io/meu-atelie/)** · **[Baixar para o computador](https://github.com/ldanilo-ambrosio-so/meu-atelie/releases/latest/download/Meu-Atelie.zip)**

![Tela inicial do Meu Ateliê em modo demonstração](docs/screenshots/inicio.png)

## Telas do aplicativo

Prints fornecidos pelo proprietário, com os dados fictícios da demonstração.

| Encomenda e saldo | Recebimentos e devoluções |
| --- | --- |
| ![Detalhes de encomenda, etapa, total e saldo](docs/screenshots/encomenda.png) | ![Ações de pagamento, devolução e histórico](docs/screenshots/pagamentos.png) |

| Financeiro | Agenda |
| --- | --- |
| ![Recebimentos, gastos e movimentações](docs/screenshots/financeiro.png) | ![Calendário e entregas por data](docs/screenshots/agenda.png) |

![Catálogo de bolos, salgados e doces](docs/screenshots/produtos.png)

## Usar online ou no computador

**Online:** abra o link acima e comece a usar. A página não exige instalação nem conta. Os dados ficam no navegador de cada pessoa; o GitHub Pages hospeda somente o aplicativo, sem receber os cadastros.

**No computador:** baixe `Meu-Atelie.zip`, extraia a pasta e abra o `index.html` no navegador. Não é preciso instalar Node.js, executar serviço ou ter internet para os recursos locais.

**Para transferir seus registros:** exporte o backup JSON em Configurações e restaure no destino. A versão online, o arquivo local e navegadores diferentes têm armazenamentos separados; os dados não migram automaticamente entre eles.

## Abrir o aplicativo

**Dê dois cliques em `index.html` nesta pasta e abra no navegador.** O arquivo está pronto: não é necessário instalar Node.js, executar comandos, iniciar serviço ou ter internet para usar o aplicativo. O código, o visual, as ilustrações, a licença e o QR Code de apoio estão incorporados no próprio HTML.

No Linux, `./iniciar-app.sh` apenas abre esse arquivo no navegador padrão; ele não inicia servidor.

Use sempre o mesmo navegador e mantenha o arquivo em um local fixo. O armazenamento de páginas `file://` depende do navegador. A abertura direta foi verificada no Google Chrome; não há sincronização entre navegadores ou aparelhos. Faça backups antes de mover o arquivo ou trocar de navegador/aparelho.

Se você cadastrou dados na versão anterior em `localhost`, exporte o backup naquela versão e restaure no arquivo local. O navegador mantém o armazenamento do endereço HTTP separado do armazenamento do arquivo.

## O que funciona na V1

- Início com entregas de hoje, saldos a receber, recebimentos líquidos e gastos do mês, próximos pedidos e aviso de atrasos.
- Encomendas com vários itens, descrição livre ou catálogo, quantidades com até três casas decimais, unidade, kg, cento, caixa, bandeja, fatia e porção.
- Clientes opcionais, data, horário opcional, entrega/retirada, endereço, desconto, taxa de entrega e observações.
- Etapas de produção independentes do pagamento, data efetiva de entrega e histórico de alterações.
- Sinal, recebimentos parciais e devoluções vinculadas ao pagamento original, com lançamento automático no caixa.
- Venda rápida, recebida ou a receber, usando o mesmo modelo de encomenda.
- Produtos com preços e custos manuais opcionais; arquivamento preserva os pedidos. Alterações no catálogo não mudam os preços já combinados.
- Clientes com pesquisa, dados opcionais, histórico e arquivamento.
- Agenda mensal e pedidos do dia, filtros por etapa e pagamento.
- Lista de compras manual na tela inicial: adicionar, marcar e remover itens; salva no navegador e incluída no backup, sem alterar estoque ou caixa.
- Financeiro com período e tipo, gastos, retiradas pessoais, outras entradas, correção de lançamentos manuais com histórico, saldo inicial e caixa acumulado.
- Margem estimada por pedido somente quando todos os custos dos itens foram informados; sem lucro mensal fictício.
- WhatsApp com telefone validado e mensagem editável; o usuário faz o envio.
- Backup completo em JSON versionado, validação de vínculos e valores, confirmação antes de substituir e restauração atômica.
- CSV de encomendas, pagamentos, produtos, clientes e movimentos manuais, com UTF-8/BOM, separador `;` e proteção de células que poderiam virar fórmulas.
- Demonstração isolada em memória: experimentar e alterar os exemplos não modifica o banco real. Ao sair ou recarregar, as alterações demonstrativas são descartadas.
- Botão “Me ajuda aí? ☕”, reutilizando o QR Code e o nome do desenvolvedor do Bancada. Apoio voluntário, sem iniciar pagamentos.

## Dados e backups

Dados reais ficam no **IndexedDB** do navegador, no banco `meu-atelie-v1`. Uma atualização dos arquivos do aplicativo não limpa os registros. Limpar os dados do navegador, usar navegação privada ou trocar de aparelho pode causar perda de acesso aos registros. Não há login ou envio dos cadastros para um servidor.

Em **Configurações**, baixe o backup completo regularmente. Para trocar de aparelho, exporte o JSON, abra o aplicativo no destino e restaure. A importação substitui os registros após mostrar o resumo e solicitar confirmação. Exporte o estado atual antes. Arquivos inválidos não alteram os dados. Limite de importação: 20 MB. CSV é para planilhas e não serve para restauração.

A exclusão geral exige digitar `APAGAR`. Não há exclusão individual silenciosa de pagamentos: corrija com devolução e novo recebimento. Cancelar não devolve dinheiro automaticamente. Para reduzir um pedido abaixo do recebido, devolva o excedente primeiro.

O primeiro uso começa vazio. A demonstração é opcional e possui uma faixa visível. Uma importação ou exclusão feita dentro da demonstração afeta apenas a demonstração.

## Vincular uma pasta

Use **Vincular pasta**, logo abaixo de Configurações no menu lateral (ou em Mais no celular). Em navegadores compatíveis, o seletor do próprio navegador pede a pasta e a autorização de leitura/gravação. O app salva uma primeira cópia dos dados reais e, após alterações, novas cópias completas em JSON. Os nomes incluem data, hora e identificador; as cópias anteriores não são substituídas ou apagadas.

O botão passa a indicar **Pasta vinculada**. Clique nele para salvar uma cópia imediatamente, trocar ou desvincular a pasta. Se o navegador pedir autorização novamente, o botão oferece **Reconectar pasta**. A escolha é lembrada neste navegador; a permissão pode precisar ser renovada ao reabrir.

O cadastro principal continua no navegador. Vincular não importa os arquivos da pasta, não mescla cadastros e não sincroniza aparelhos. Para recuperar uma cópia, selecione o JSON em **Configurações → Restaurar backup**. O backup por download continua disponível. A demonstração permanece isolada e não vincula pastas aos dados fictícios.

A seleção de pastas depende do suporte do navegador; use Chrome ou Edge no computador. Quando a API não está disponível, o aplicativo informa isso e mantém o backup por download. Ao apagar os dados locais, o vínculo é removido; os backups que já estão na pasta são preservados.

## Desenvolvimento e verificação

Para **usar** o aplicativo, basta abrir o `index.html` pronto. As ferramentas abaixo são necessárias apenas para alterar o código e gerar uma nova versão. Requerem Node.js 22.12 ou superior e npm.

```bash
npm ci
npm run build     # gera novamente index.html e dist/index.html autossuficientes
npm test          # domínio e integração com IndexedDB simulado
npm run test:file # build e testes de interface usando file://, sem servidor
```

Edite `src/` e execute o build. Não edite manualmente o `index.html` gerado, pois o próximo build o substitui. `dev.html` é a entrada de desenvolvimento, e `scripts/build.mjs` incorpora JavaScript IIFE, CSS, favicon, licença e imagens no HTML final. Não é preciso enviar `src/`, `node_modules/` ou `dist/` para outra pessoa usar a versão pronta: copie somente o `index.html` e oriente sobre backups.

`npm run dev` e `npm run test:ui` continuam disponíveis para desenvolvimento via HTTP, mas não são necessários para o uso do arquivo. Dados de HTTP e do arquivo são separados. A configuração de desenvolvimento usa `dev.html` para não depender do artefato pronto.

Os testes de interface usam Google Chrome em `/opt/google/chrome/chrome` quando instalado. Em outro computador, instale o Chromium com `npx playwright install chromium`; a configuração usa o navegador do Playwright quando não encontra o Chrome local.

Para preparar novas versões para download: `npm run package` gera `distribuicao/Meu-Atelie.zip`, e `npm run check:release` confere seu conteúdo. A geração do ZIP usa Python 3, além das ferramentas de desenvolvimento acima. O uso do aplicativo pronto não precisa dessas ferramentas.

Veja [modelo e migrações](docs/MODELO.md), [regras financeiras](docs/FINANCEIRO.md) e [verificação realizada](docs/TESTES.md).

## Limites e próximas versões

A V1 não oferece sincronização, autenticação, instalação PWA, ficha técnica, receitas, estoque, lista automática de compras, fotos de produtos, orçamento em PDF ou cálculo tributário. O arquivo local funciona sem internet; abrir o WhatsApp exige conexão. A agenda e o cadastro continuam utilizáveis sem esses recursos. Custos manuais são estimativas, não apuração contábil.

V2: ingredientes, receitas, rendimento e precificação. V3: produção e estoque com movimentações auditáveis. Recursos ainda não implementados não possuem botões simulados.

## Referências e licença

O planejamento original está em [Meu_Atelie_Especificacao_Completa_Codex.md](Meu_Atelie_Especificacao_Completa_Codex.md). A imagem original permanece nesta pasta. As cinco artes PNG fornecidas estão em `src/assets/artes/`, incorporadas ao HTML, sem modificação dos arquivos originais. O logotipo usa um recorte visual da própria referência; os textos, cartões, tabelas e botões continuam componentes reais. Consulte [artes e composição](docs/ARTES.md). O HTML tem cerca de 11,5 MB por incluir as imagens em sua qualidade original.

Licença **MIT**, exatamente como em Bancada e Controle Renda Extra, com a mesma atribuição de autoria. Consulte [LICENSE](LICENSE). O QR Code de apoio foi reutilizado do Bancada conforme solicitado.

## Publicação e atualizações

Site estático no GitHub Pages, a partir da branch `main`, pasta raiz. O arquivo `.nojekyll` mantém a distribuição estática. O download é o anexo `Meu-Atelie.zip` da release mais recente; o link permanece o mesmo nas próximas versões. Consulte [publicação e releases](docs/PUBLICACAO.md). O workflow de validação apenas executa verificações; a publicação do Pages segue a configuração do repositório.

Desenvolvido por **[Lucio Danilo](https://github.com/ldanilo-ambrosio-so)**.
