# Publicação no GitHub

Destino: `ldanilo-ambrosio-so/meu-atelie`.

- Uso online: https://ldanilo-ambrosio-so.github.io/meu-atelie/
- Download estável: https://github.com/ldanilo-ambrosio-so/meu-atelie/releases/latest/download/Meu-Atelie.zip
- Código e documentação: https://github.com/ldanilo-ambrosio-so/meu-atelie

## O que é publicado

O GitHub Pages serve o `index.html` autossuficiente da raiz da branch `main`, com `.nojekyll`, seguindo o padrão do Renda+. Não existe backend, login ou transmissão dos cadastros para o repositório.

O arquivo `Meu-Atelie.zip` é anexado à release e mantém um nome fixo. Contém somente a pasta `Meu-Atelie` com `index.html`, `LICENSE`, `LEIA-ME.txt`, `VERSION.txt` e o atalho Linux `iniciar-app.sh`. O download não exige código-fonte, Node.js, compilação ou servidor.

Os seis prints enviados pelo proprietário estão em `docs/screenshots/` e são utilizados no README. As imagens mostram o modo de demonstração e seus dados fictícios.

## Preparar uma nova versão

1. Atualizar a versão do aplicativo e o histórico, mantendo `package.json`, o texto exibido na interface e `package-lock.json` coerentes.
2. Executar `npm test`, `npm run package` e `npm run check:release`.
3. Conferir visualmente o ZIP extraído e o app servido por HTTP no caminho `/meu-atelie/`.
4. Fazer o commit e enviar a branch `main`. O workflow de validação verifica domínio, persistência, build e pacote; ele não cria releases.
5. Criar a release correspondente e anexar `distribuicao/Meu-Atelie.zip` e `distribuicao/SHA256SUMS.txt`. As notas podem usar `docs/RELEASE_NOTES.md`.
6. Conferir o Pages, o download e o resultado da validação no GitHub antes de divulgar os links.

O Pages segue a configuração **Deploy from a branch → main → /(root)**. O primeiro cadastro dessa configuração exige permissões de administração no repositório. Atualizações do site passam a acompanhar os envios para `main`.

## Conteúdo local excluído

`node_modules/`, `dist/`, `distribuicao/`, resultados/perfis dos testes de navegador, `.env`, `data/`, `backups/`, `bkps/` e backups `meu-atelie-*.json` ficam fora do Git. Os cadastros reais pertencem ao navegador e não são incorporados no build. O vínculo com a pasta também não é exportado para o código ou para o ZIP.

O ZIP não é um backup de dados. Para migrar entre o arquivo local e o endereço online, use o backup JSON do próprio aplicativo. O acesso ao seletor de pastas varia por navegador; o download/importação do JSON continua disponível.

Referências: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) e [criação de releases pelo CLI](https://cli.github.com/manual/gh_release_create).
