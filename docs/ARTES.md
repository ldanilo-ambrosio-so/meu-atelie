# Artes fornecidas e composição visual

Os arquivos enviados pelo proprietário foram copiados para `src/assets/artes/` sem edição ou conversão. Não foram geradas substituições das artes. O build incorpora os PNGs como URLs de dados: o `index.html` continua funcionando sozinho, sem servidor ou acesso à pasta Downloads.

| Arquivo enviado | Cópia no projeto | Aplicação |
| --- | --- | --- |
| `1e551b53-1223-4664-aa7a-d3662c12da35.png` | `bolo-cabecalho.png` | Fotografia do bolo e utensílios no cabeçalho, com proporção preservada |
| `0c60dc8d-ddc5-4dc2-8b75-7b271a0504cb.png` | `tigela.png` | Base do painel de encomendas |
| `f9ded85d-6bb2-4ab8-8145-0999cfc2da98.png` | `fouet-coracao.png` | Detalhe inferior direito do painel |
| `ed42409d-cf71-438a-8157-c538b2b0c3f0.png` | `ingredientes.png` | Decoração da lista manual de compras |
| `bfd4784a-3ef7-4261-9b70-46a48fddf841.png` | `ramo.png` | Rodapé da navegação lateral |
| `5f75787b-8246-4178-9019-abd63b255bc9.png` | `referencia.png` | Direção visual e recorte do logotipo via viewBox SVG |

A referência inteira não é usada como tela ou fundo da aplicação. Cada cartão, célula, filtro, botão e campo continua funcional, com dados reais ou demonstração explicitamente identificada. A saudação e as datas acompanham o momento de uso; valores refletem o banco local. Recursos de versões futuras não foram acrescentados como menus sem função.

Tema em `src/reference.css`, componentes das artes em `src/Illustration.tsx`. A lista de compras está em `src/ShoppingList.tsx`. As decorações não recebem foco ou eventos de toque e são ocultadas dos leitores de tela. No celular, tabela e imagens se reorganizam para evitar rolagem horizontal.

A lista é manual. Marcar um item não altera o estoque, registra uma compra ou gera uma saída no caixa. Ela faz parte das preferências no backup; os backups anteriores, sem lista, recebem uma lista vazia durante a importação.

O tamanho aproximado do HTML passou para 11,5 MB para preservar os PNGs originais e incluir o logotipo da referência. Não foram acrescentadas fontes, bibliotecas ou imagens externas.
