# Regras financeiras da V1

- Total combinado = itens − desconto + taxa de entrega. O desconto pode chegar ao subtotal mais entrega, sem produzir total negativo.
- Recebimento cria `Payment(kind=payment)` e uma entrada `Transaction(origin=payment)` no mesmo commit. Nunca cadastrar manualmente a mesma entrada.
- Uma devolução possui `sourceId` apontando para o recebimento original e cria uma saída `reembolso`. Valor não pode superar a parte daquele recebimento ainda não devolvida, nem ocorrer antes dele. Não há transferência bancária automática.
- O saldo de um pedido não cancelado é total menos pagamentos líquidos. Pagamento acima do total e total abaixo do recebido são bloqueados. Devolva o excedente antes de reduzir o pedido.
- Cancelamento mantém recebimentos e zera o saldo a receber. Recebimento líquido ainda retido aparece como devolução pendente. Cancelamento não equivale a reembolso.
- Entrega e pagamento são independentes. Etapa entregue exige data efetiva até hoje. Reabrir remove a data efetiva atual, registrando a mudança no histórico.
- Vendas do período usam somente pedidos atualmente entregues, pela data efetiva. Cancelados e pedidos ainda em produção não entram nas vendas realizadas.
- Recebimentos do período usam datas dos recebimentos, incluindo sinais; devoluções são exibidas separadamente e abatidas no líquido, pela data da devolução.
- Gastos são os gastos operacionais já pagos. Retiradas e devoluções não são despesas operacionais.
- Caixa do período = entradas de pedidos + outras entradas − gastos − retiradas − devoluções.
- Caixa acumulado inclui o saldo inicial informado e todas as movimentações cadastradas. Não representa saldo bancário conciliado.
- A receber total considera os saldos dos pedidos não cancelados, inclusive orçamentos quando o usuário retorna um pedido a essa etapa. A etapa e o pagamento continuam independentes. Os cartões de entregas e atrasos excluem orçamentos.
- Movimentações manuais podem ser corrigidas preservando ID e histórico. Recebimentos vinculados são corrigidos por devolução e novo recebimento. Não há exclusão silenciosa de dinheiro.
- Margem do pedido exige custo manual em todos os itens. Estimativa = itens menos desconto menos custos dos itens; exclui taxa de entrega e despesas gerais. Não representa lucro mensal ou líquido. A compra de ingredientes continua sendo saída de caixa e não é abatida novamente da margem individual.

Cada operação monetária é em centavos. Quantidades fracionadas usam cálculo inteiro intermediário e arredondamento por linha. Pagamentos e gastos futuros não são aceitos como efetivados. O aplicativo não apura impostos ou taxas bancárias automaticamente.
