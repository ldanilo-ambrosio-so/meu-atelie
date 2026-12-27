# Meu Ateliê — especificação completa para o Codex

> Nome provisório | Documento de planejamento | 26/12/2026
> Atualização autorizada: a versão implementada abre diretamente pelo `index.html` autossuficiente, sem servidor. Os dados continuam no IndexedDB do navegador. O código-fonte usa React/TypeScript e o build incorpora todos os recursos no HTML.

## 1. Visão do produto

Criar um aplicativo web simples, acolhedor e responsivo para pessoas que produzem e vendem bolos, doces, salgados e outros alimentos artesanais. O aplicativo ajuda a organizar encomendas, clientes, pagamentos, gastos, receitas e ingredientes, começando com poucos dados e oferecendo recursos avançados conforme a pessoa precisar.

O projeto se inspira no controle de renda extra do proprietário: lançamentos de entradas e saídas, categorias, exportação e reserva opcional. Não presumir que o código ou o repositório desse aplicativo estejam disponíveis. Se forem fornecidos, inspecionar a arquitetura, licença e funcionalidades antes de reaproveitar código; caso contrário, implementar independentemente.

**Público:** pequenos negócios, produção em casa, confeiteiras, salgadeiras, pessoas que vendem por encomenda, WhatsApp, Instagram, feiras ou retirada.

**Promessa:** “Organize encomendas, descubra seus custos e acompanhe o dinheiro do seu negócio.”

**Princípio:** registrar uma primeira encomenda sem cadastrar receita, estoque ou ficha técnica. Recursos de ingredientes e estoque são opcionais.

## 2. Pesquisa e hipóteses

A pesquisa encontrou interesse em agenda de encomendas, sinal e saldo, ficha técnica, rendimento de receitas, gastos esquecidos na precificação, alteração de preços de ingredientes e estoque. O Sebrae recomenda incluir ingredientes, embalagem e demais custos e acompanhar perdas e validade. Em conversas de comunidade surgem dúvidas sobre custo por unidade e mudanças nos preços. Fontes comerciais descrevem funcionalidades existentes, mas suas afirmações sobre clientes são relatos de fornecedores, não pesquisas independentes.

Fontes consultadas:
- Sebrae, redução de desperdícios e custos: https://bibliotecas.sebrae.com.br/chronus/ARQUIVOS_CHRONUS/bds/bds.nsf/1d4982c258b4969725725941f0673d04/%24File/32272.pdf
- Sebrae, planejamento e custos na confeitaria: https://sebraepr.com.br/comunidade/artigo/do-forno-ao-futuro-como-o-mei-confeiteiro-pode-lucrar%2C-gerar-empregos-e-cuidar-da-comunidade-ao-mesmo-tempo
- Discussão sobre custo de cookies e rendimento: https://www.reddit.com/r/doce/comments/1oe5432/
- Discussão sobre ficha técnica e atualização de insumos: https://www.reddit.com/r/empreendedorismo/comments/1q89cc9/
- Exemplo de planilha de encomendas: https://smartplanilhas.com.br/planilha-gratuita/controle-de-encomendas-para-confeitaria/
- Exemplo de solução de estoque e produção: https://www.coki.com.br/

As fontes não provam a frequência dessas dores nem garantem demanda para o aplicativo. Validar com 3–5 pessoas reais, observando como registram encomendas, compras e pagamentos; não coletar dados reais sem autorização.

## 3. Diretrizes de produto

- Simples no primeiro contato; completo progressivamente.
- Foco no celular, sem prejudicar desktop.
- Português brasileiro, moeda BRL, data dd/mm/aaaa e linguagem cotidiana.
- Evitar jargão e campos obrigatórios desnecessários.
- Mostrar valores de caixa, vendas e custo estimado separadamente.
- Histórico de pedidos e valores preservado mesmo quando preços atuais mudarem.
- Recursos opcionais não bloqueiam o uso dos essenciais.
- Sem promessas de faturamento, cálculo tributário oficial ou precisão de lucro sem dados suficientes.

## 4. Escopo por versões

### V1 — aplicativo utilizável
1. Tela inicial, agenda e cadastro de encomendas.
2. Produtos simples, clientes simples e vendas rápidas sem cliente obrigatório.
3. Pagamentos parciais, sinal, saldo e estornos identificados.
4. Lançamentos financeiros de entradas e saídas, categorias, filtros e resumo.
5. Backup JSON versionado, restauração segura e exportação CSV.
6. Experiência responsiva, acessibilidade e testes dos fluxos críticos.

### V2 — receitas e precificação
Ingredientes com preço de referência, receitas, rendimento, custos proporcionais, embalagem, mão de obra e preço sugerido. Preservar custos dos pedidos por fotografia (snapshot).

### V3 — estoque e produção
Movimentações de estoque, compras, consumo confirmado, alertas de mínimo, validade opcional por lote e lista de compras. Baixa apenas mediante confirmação explícita e sem duplicidade.

### V4 — evolução
Catálogo compartilhável, PDF de orçamento, relatórios avançados, fotos, sincronização opcional e perfis. Sem prometer integrações antes de sua implementação.

## 5. Visual e navegação

O conceito visual aprovado como referência inicial está no arquivo “5f75787b-8246-4178-9019-abd63b255bc9.png”, disponível nesta pasta. A imagem é referência de direção, não especificação pixel a pixel. Paleta sugerida: fundo creme #F8F4EF, superfície #FFFFFF, texto marrom-escuro #402B24, terracota #B84F2E, verde sálvia #71865D e bordas #E8DDD5. Ajustar tons para contraste acessível. Ilustrações culinárias discretas, com decoração menor em telas pequenas. Não depender de imagens externas para funcionamento.

Desktop: barra lateral com Início, Encomendas, Agenda, Produtos e receitas, Ingredientes, Financeiro, Clientes e Configurações. Em V1, recursos futuros podem ficar ocultos até implementados. Cabeçalho com saudação e botão Nova encomenda.

Mobile: navegação inferior com Início, Encomendas, Produtos, Financeiro e Mais; agenda e clientes acessíveis em Mais. Formulários com alvos de toque confortáveis, cabeçalhos claros, tabelas convertidas em cartões e campos adequados ao teclado móvel. Evitar rolagem horizontal e botões que encubram dados.

Tela inicial: entregas de hoje; a receber em aberto; recebido no mês; gastos pagos no mês; encomendas de hoje; próximas entregas; lista de compras quando habilitada. Valores de exemplo apenas em modo demonstrativo; dados reais começam vazios. Oferecer ações Nova encomenda, Nova venda e Novo gasto. Pedidos de exemplo não devem entrar na contabilidade real.

Estados: vazio com orientação e ação, carregando, erro recuperável, nenhum resultado de busca e confirmação para ações irreversíveis. Não usar apenas cores para transmitir status.

## 6. Fluxos principais

### 6.1 Primeira execução
- Apresentar o aplicativo e escolha opcional de nome do negócio.
- Criar primeira encomenda ou conhecer dados demonstrativos isolados.
- Informar claramente que dados ficam neste navegador e que backups são necessários.
- Oferecer opção de importar backup sem iniciar com registros fictícios.

### 6.2 Encomenda
Obrigatório para confirmação: pelo menos um item descritivo, valor total não negativo e data prevista. Cliente e horário são opcionais; indicar sem horário. Pode ser criada sem catálogo nem receita. Campos: cliente, contato, itens, quantidades, preço unitário ou valor personalizado, desconto, entrega/retirada, taxa de entrega, data e horário, observações e endereço opcional. Resumo visível antes de salvar.

Total = soma dos itens − desconto + taxa de entrega. Definir validações para evitar total negativo; desconto não pode exceder o subtotal mais taxa. Moeda em centavos inteiros. Produtos adicionados a um pedido guardam descrição, quantidade, preço e custo estimado disponíveis no momento; alterações no produto não modificam o pedido existente.

Produção: orçamento, confirmado, em produção, pronto, entregue ou cancelado. Pagamento é dimensão separada, derivada dos pagamentos líquidos: não pago, parcial, pago; se houver devolução, mostrar informação de reembolso separadamente. Pedidos podem ser entregues sem pagamento integral e pagos antecipadamente. Permitir reabrir ou corrigir estado com confirmação e registro local de alteração; cancelamento não apaga pagamentos nem reembolsa automaticamente. Exibir ação explícita para reembolso e não incluir pedidos cancelados como vendas realizadas; pagamentos não devolvidos seguem no caixa e saldo devido do pedido cancelado deve ser zerado, com crédito/reembolso pendente visível.

### 6.3 Pagamentos
Adicionar um ou mais pagamentos com valor, data e meio (Pix, dinheiro, cartão, transferência, outro); nota opcional. Cada pagamento cria um único lançamento financeiro vinculado. Impedir pagamentos acima do saldo, exceto se um fluxo futuro de crédito estiver implementado. Correção por edição controlada do pagamento e lançamento vinculado ou reversão explícita. Reembolso é uma saída vinculada ao pagamento; não permitir reembolso maior que o valor líquido pago. Não excluir registros silenciosamente.

Saldo pendente = total do pedido ativo − pagamentos líquidos; limitar visualização a zero após validação. Em pedidos cancelados, apresentar pagamentos líquidos como valor recebido e possível devolução pendente, não como saldo a receber.

### 6.4 Venda rápida
Cadastrar descrição/produto, valor, data e forma de pagamento opcional; cliente opcional. É uma venda com entrega imediata. Se registrada como recebida, gerar pagamento e lançamento uma única vez; caso contrário, manter valor a receber. Usar o mesmo modelo de pedido para evitar duas fontes de verdade.

### 6.5 Gasto
Descrição, categoria, data, valor, meio de pagamento opcional e observação. Categorias iniciais: ingredientes, embalagens, gás/energia, transporte, equipamentos, taxas, outros. Gastos pessoais separados de gastos do negócio. Retirada do proprietário aparece como retirada, afeta o caixa mas não se apresenta como custo operacional do produto.

### 6.6 Clientes
Nome e telefone opcionais, observações e endereço somente quando necessários; histórico por vínculo. Pesquisa por nome/telefone. Permitir arquivar cliente preservando encomendas. Não coletar dados sensíveis desnecessários.

### 6.7 Agenda e WhatsApp
Lista de hoje, próximos dias e calendário mensal, ordenados por data e horário; pedidos sem horário após os que têm horário no dia. Filtros por status e pagamento. Abrir mensagem previamente preenchida por link WhatsApp, com texto editável e envio manual pelo usuário. Normalizar telefone e informar se número estiver incompleto; não enviar mensagens automaticamente.

## 7. Financeiro e indicadores

Usar conceitos explícitos:
- Vendas do período: soma dos pedidos não cancelados marcados como entregues no período pela data de entrega efetiva; sinalizar que é regime de competência simplificado, não caixa.
- Recebido: pagamentos líquidos efetivados no período, pela data do pagamento, incluindo sinais. Exibir reembolsos separadamente e no líquido.
- Gastos: saídas do negócio pagas no período, por data do pagamento; retirar valores de reembolso da categoria despesas operacionais.
- Saldo de caixa do período: entradas efetivas − todas as saídas efetivas, incluindo reembolsos e retiradas. O saldo acumulado exige saldo inicial e todos os períodos históricos; não confundir com saldo do mês.
- A receber: soma de saldos de pedidos ativos independentemente do período de entrega, com filtro opcional.
- Lucro estimado: receitas de pedidos entregues menos custos estimados associados e despesas pertinentes, apenas se existirem dados suficientes; indicar cobertura e não somar novamente compras de ingredientes já incorporadas ao custo da receita. Antes dessa apuração estar bem definida, exibir custo/margem estimada por pedido e não inventar lucro mensal.

Compra de insumo é saída de caixa. Se custo da receita for reconhecido como custo do produto, não subtrair novamente a compra ao calcular margem. Não lançar novamente pagamento de pedido em uma entrada manual. Exclusão ou correção de entidade vinculada deve ser transacional.

Reserva opcional: percentual configurado sobre recebimentos selecionados, mostrado como planejamento, não imposto apurado. Reserva virtual não é uma saída real do caixa; transferência real deve ser registrada explicitamente, sem contagem duplicada. Não criar estimativas tributárias legais automáticas.

## 8. Ingredientes, receitas e precificação — V2

Ingredientes: nome, categoria, unidade-base, quantidade e preço da última compra ou referência, data do preço. Embalagens também podem ser cadastradas como insumos. Estoque é opcional.

Unidades: massa g/kg, volume ml/l, contagem unidade/dúzia/cento; conversões exatas dentro de cada dimensão. Não converter massa em volume nem unidade em gramas sem equivalência específica informada. Aceitar quantidades decimais com precisão suficiente, sem números de ponto flutuante para dinheiro.

Receita: nome, lista de ingredientes e respectivas quantidades, rendimento em unidade, peso ou porções, tempo de trabalho, embalagem e outros custos. Custo de ingrediente = (preço da embalagem ÷ quantidade contida na mesma unidade) × quantidade usada. Custo por unidade = custo total da receita ÷ rendimento. Arredondar somente na exibição e no fechamento dos valores monetários, com regra consistente; guardar precisão intermediária.

Exemplo de teste: pacote de 1 kg por R$ 40,00, uso de 200 g = R$ 8,00. Receita com custo total R$ 18,00 e rendimento 10 = R$ 1,80 por unidade. Mudança no preço atual do ingrediente atualiza custo corrente da receita, mas não altera snapshots já gravados em pedidos confirmados; permitir revisão explícita e guardar histórico.

Preço sugerido: custo fixo unitário C, taxas percentuais t e margem desejada m, ambos como proporção do preço, P = C / (1 − t − m). Validar C >= 0, 0 <= t,m < 1 e t + m < 1. Exemplo: custo R$ 55,00, taxa 0% e margem 30% = R$ 78,57, margem aproximada R$ 23,57. Se houver taxa de 5% e margem 30%, R$ 55 / 0,65 = R$ 84,62. Explicar diferença entre margem e acréscimo sobre custo. Se taxa tiver componente fixo por transação, incluir no custo ou fórmula conforme unidade e explicitar. Não duplicar custos fixos ou mão de obra já incluídos. Exibir sempre preço escolhido pelo usuário e sugestão como estimativa.

## 9. Estoque e compras — V3

Separar cadastro de preço de controle de quantidade. Estoque habilitado individualmente. Criar saldo inicial explícito e movimentações auditáveis: compra/entrada, consumo de produção, ajuste, perda e devolução. Saldo calculado a partir do histórico; proibir estoque negativo por padrão, com ajuste autorizado e aviso claro. Alertas de mínimo configuráveis.

Criar produção planejada sem movimentar estoque. Apenas após confirmação de produção, calcular quantidades efetivamente utilizadas, permitir ajuste e registrar uma movimentação por ingrediente. Operação deve ser idempotente; duplo clique não duplica baixa. Cancelar pedido não estorna consumo já realizado automaticamente. Correção de produção gera movimentação compensatória, preservando trilha. Não dar baixa tanto na encomenda quanto na entrega.

Lista de compras: projetar necessidades dos pedidos selecionados, multiplicar pela quantidade e comparar com estoque disponível, quando controlado; sem estoque, exibir quantidade necessária, não falta estimada. Contabilizar reservas de forma consistente caso sejam implementadas; sem reservas, avisar que projeção não reserva estoque. Permitir itens manuais e marcar comprados sem alterar estoque automaticamente; registrar compra separadamente.

Validade por lote, opcional, sem atribuir uma única validade falsa ao estoque agregado. Compra pode criar entrada e gasto financeiro vinculado numa única transação, com deduplicação.

## 10. Dados e arquitetura proposta

Aplicativo web estático, TypeScript + React + Vite, CSS responsivo; biblioteca visual leve opcional. IndexedDB para persistência local estruturada e migrações; usar uma camada de repositório para separar interface e persistência. Escolher dependências existentes no repositório, se houver. Data local para prazos e datas financeiras; armazenar data de calendário como YYYY-MM-DD, horário HH:mm e timestamps em UTC quando necessário. Identificadores UUID. Valores monetários inteiros em centavos; quantidade decimal representada com precisão controlada.

Entidades sugeridas:
- Settings: nome do negócio, moeda BRL, configurações e versão de dados.
- Customer: id, nome, contato, endereço opcional, notas, archivedAt.
- Product: id, nome, categoria, unidade, preço padrão, custo manual opcional, archivedAt.
- Order: id, cliente opcional, itens com snapshot, datas prevista/efetiva, entrega, subtotal, descontos, taxa, total, status, observações, timestamps.
- Payment: id, orderId, tipo pagamento/reembolso, valor positivo, data, meio, vínculo de origem.
- Transaction: id, tipo entrada/saída/retirada/reembolso, categoria, valor, data, origem e id de origem, observação.
- Ingredient, Recipe, RecipeLine, Production, StockMovement e Purchase em V2/V3, com versões e snapshots.

Definir integridade: ids únicos, vínculos válidos, índices para data e status, transações atômicas entre pagamento e lançamento, e migrações testadas. Arquivar ao invés de apagar registros referenciados. Excluir dados locais apenas com confirmação clara.

**Offline:** após o primeiro carregamento completo e instalação de recursos, considerar PWA opcional; não prometer funcionamento offline sem service worker implementado e testado. Uma atualização do site nunca deve sobrescrever ou limpar dados.

**Limitações:** dados locais pertencem ao navegador e podem ser apagados, não sincronizam automaticamente e não são protegidos contra quem tem acesso ao dispositivo. Não oferecer login fictício. Hospedagem estática não disponibiliza backend. Testar compatibilidade de backup e importação no Android, iOS e desktop.

## 11. Backup, exportação e privacidade

- Exportar backup JSON completo, versionado, com data e esquema, sem depender de API de pasta; download padrão.
- Importar arquivo local após validação de estrutura, versão, referências e tamanho. Mostrar resumo e oferecer substituição somente após confirmação; sugerir exportar backup atual antes. Nunca mesclar silenciosamente. Importação deve ser atômica: falha mantém dados antigos intactos.
- CSV separado por tipo: encomendas, pagamentos, gastos, produtos e clientes, com cabeçalhos claros, UTF-8 e compatibilidade com planilhas; proteger valores textuais iniciados por caracteres interpretados como fórmulas em planilhas.
- Fornecer opção clara de apagar todos os dados após confirmação.
- Não coletar analytics, dados pessoais ou enviar informações a terceiros sem projeto explícito e consentimento aplicável. Sem afirmar conformidade legal automática. Se futuramente houver nuvem, tratar autenticação, autorização, retenção e privacidade como projeto próprio.
- Acesso direto a pasta escolhida é melhoria opcional, sujeita a suporte do navegador e permissões; nunca substituir backup portátil.

## 12. Componentes de interface

AppShell, Sidebar, BottomNav, SummaryCard, OrderCard, OrderForm, PaymentDialog, CustomerPicker, ProductPicker, DateAgenda, ExpenseForm, FinanceSummary, SearchFilter, EmptyState, ConfirmDialog, BackupPanel; versões posteriores RecipeEditor, IngredientPicker, PricingCalculator, StockMovementDialog e ShoppingList.

Critérios: uso por teclado, foco visível, rótulos ligados a campos, avisos anunciados, contraste adequado, áreas de toque confortáveis e tela 320 px sem cortes. Erros orientam como corrigir. Não depender apenas de gráficos ou cores. Respeitar preferência de movimento reduzido.

## 13. Casos de teste e aceite

1. Cadastro rápido: pedido de R$ 180 com sinal R$ 60 mostra saldo R$ 120 e um único recebimento R$ 60.
2. Registrar saldo de R$ 120: pedido pago, recebimentos totais R$ 180, sem duplicação.
3. Entrega e pagamento independentes: entregue pode estar parcial; pago pode estar em produção.
4. Cancelamento preserva histórico e pagamentos; reembolso explícito reduz caixa e não cria saldo a receber.
5. Venda rápida recebida aparece uma vez em vendas e recebimentos, respeitando datas de cada indicador.
6. Compra e lançamento vinculados não são duplicados; retirada afeta caixa sem ser custo operacional.
7. Receita e preço: exemplos de R$ 8,00, R$ 1,80, R$ 78,57 e R$ 84,62 acima; rejeitar margem + taxa >= 100%.
8. Alterar preço de ingrediente atualiza custo atual e preserva snapshot dos pedidos confirmados.
9. Baixa confirmada duas vezes não duplica movimentos; corrigir produção mantém trilha.
10. Backup exportado/importado restaura valores e relacionamentos; arquivo inválido não modifica dados.
11. Atualizar navegador ou reabrir mantém dados; interface funciona em celular e desktop; testar formatos de data e moeda pt-BR.
12. Navegação por teclado, mensagens de erro, contraste e estados vazios verificáveis.

Automatizar prioritariamente cálculos, persistência, integridade de pagamentos, backup e estoque; complementar com teste de interface dos fluxos críticos. Documentar comandos e resultados reais. Não alegar testes que não foram executados.

## 14. Plano de execução para o Codex

1. Inspecionar repositório, arquivos AGENTS.md e projeto existente; preservar alterações do usuário. Se vazio, criar base da aplicação.
2. Definir e documentar arquitetura, modelo de dados, migrações e decisões de armazenamento.
3. Criar navegação responsiva, tema visual, tela inicial e estados vazios.
4. Implementar clientes e produtos simples, depois pedidos e agenda.
5. Implementar pagamentos e transações atômicas, depois gastos e indicadores.
6. Implementar backup, restauração e CSV; verificar integridade e falhas.
7. Executar testes críticos, build e revisão responsiva; corrigir falhas e documentar limitações.
8. Desenvolver V2 e V3 em etapas separadas após V1 funcional; não deixar botões que simulam funções inexistentes.

Entregáveis: código-fonte, README com requisitos, instalação, execução, build, testes, armazenamento e backup; documentação de modelo e migrações; testes críticos; dados demonstrativos opcionais isolados. GitHub Pages pode hospedar build estático mediante configuração de base path correta; não presume backend nem sincronização. Não publicar sem instrução do proprietário.

## 15. Questões para validar com usuários

- Como recebe e registra pedidos? Qual detalhe é esquecido com mais frequência?
- Precisa de horário obrigatório ou só data? Quantos pedidos por dia?
- Cobra sinal? Em quantas parcelas? Precisa registrar taxas de entrega?
- Usa receitas fixas ou cada bolo é personalizado? Vende por unidade, peso ou cento?
- Precisa de estoque real ou apenas lista de compras e custo?
- Usa um ou mais celulares? Precisa acessar pelo computador? Há internet sempre?
- O que faz hoje quando troca de aparelho ou perde dados?
- Testar criação de pedido sem instruções e observar onde há dúvida.

## 16. Prompt inicial para iniciar no Codex

“Leia este documento integralmente. Inspecione o repositório e as instruções locais antes de alterar qualquer arquivo. Implemente a V1 do Meu Ateliê com interface em português brasileiro, responsiva, persistência local, encomendas, pagamentos, clientes, produtos, gastos, backup/restauração e exportação. Siga as regras financeiras e os critérios de aceite deste documento. Se houver um aplicativo existente de renda extra, avalie o que pode ser reaproveitado sem perder dados; não presuma que o repositório exista. Execute os testes apropriados e explique o que foi feito e quaisquer limitações. Deixe V2 e V3 planejadas para implementação posterior.”
