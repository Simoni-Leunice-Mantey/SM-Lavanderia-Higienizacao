# Hospedar a SIMONI na Cloudflare

O projeto continua estático, sem backend e sem dependências de produção.
Nenhuma conta foi acessada e nenhum deploy foi feito automaticamente.

## 1. Gerar o pacote

Na pasta do projeto, com Node instalado:

```powershell
node scripts/build.mjs
```

Use **somente a pasta `dist/`** para publicar. Ela contém HTML, CSS, JavaScript,
logo, mídias utilizadas, `404.html`, `robots.txt` e `_headers`.
Não envie a pasta inteira do projeto: testes, documentação, scripts e arquivos
não utilizados ficam fora do pacote.

O build confere o limite de 25 MiB por arquivo e 1.000 arquivos para upload
manual no Pages. Os nomes com espaços e letras maiúsculas são preservados.
O build não apaga arquivos desconhecidos em `dist/`: se houver algum, ele para
e pede que você mova a pasta para um backup. Não edite `dist/` manualmente.

Um `simoni-cloudflare.zip` também pode ser gerado no PowerShell:

```powershell
Compress-Archive -Path .\dist\* -DestinationPath .\simoni-cloudflare.zip -Force
```

O ZIP deve ter `index.html` diretamente na raiz, não dentro de outra pasta.
Sempre regenere o pacote e o ZIP depois de alterar o site.

## 2. Escolher o método de publicação

A documentação atual da Cloudflare recomenda **Workers Static Assets** para
novos sites. O mesmo pacote também funciona com **Cloudflare Pages**.
Escolha um dos métodos abaixo — não é necessário usar os dois.

### Opção A — Pages pelo painel, sem instalar ferramentas

1. Entre na sua conta Cloudflare e abra **Workers & Pages**.
2. Selecione **Create application**, a opção **Pages**, e procure
   **Drag and drop your files** / envio de arquivos.
3. Escolha um nome para o projeto, por exemplo `simoni-lavanderia`.
4. Envie `simoni-cloudflare.zip` ou a pasta `dist/`.
5. Confira que `index.html` e `_headers` estão na raiz enviada.
6. Confirme **Deploy site** / **Save and Deploy**.

A Cloudflare informa o endereço HTTPS `pages.dev` após a publicação. Esse
endereço não foi inventado nem inserido no projeto antecipadamente.

Para atualizar, use **Create a new deployment** e envie o novo pacote.
Para desfazer uma atualização problemática, use o rollback para uma versão
de produção anterior disponível no painel.

**Importante:** um projeto Pages criado com Direct Upload não pode ser
convertido posteriormente para integração Git; isso exige outro projeto.
Se preferir Git desde o início, configure:

- Framework: **None**.
- Build command: `node scripts/build.mjs`.
- Build output directory: `dist`.
- Root directory: raiz deste projeto.
- Node: versão LTS suportada pela Cloudflare, 22 ou superior.
- Sem variáveis secretas, banco, Functions ou Worker executável.

### Opção B — Workers Static Assets por Wrangler

O arquivo `wrangler.json` já aponta para `dist/`, com nome sugerido
`simoni-lavanderia`. Não há script de Worker ou rotas de domínio configuradas:
a Cloudflare serve os arquivos diretamente.
O Wrangler executa `node scripts/build.mjs` antes de publicar. Em **Workers
→ Settings → Builds**, use `npx wrangler deploy` como comando de implantação
e deixe o comando de build do painel em branco. O repositório conectado
precisa conter o `wrangler.json` atualizado e `scripts/build.mjs` na raiz
do projeto.

Se quiser outro nome, altere `name` em `wrangler.json` antes do deploy.
Com Wrangler instalado por você conforme a documentação oficial:

```powershell
wrangler login
wrangler deploy
```

`wrangler login` abre a autenticação na sua conta. **`wrangler deploy` publica
o site**; execute somente quando quiser colocar a versão no ar.
Não coloque tokens em `js/config.js` nem em arquivos públicos.

Para prévia local com o comportamento do provedor:

```powershell
wrangler dev
```

Não é necessário usar a API de upload de assets ou criar código de backend.

## 3. Proteções incluídas

`_headers` é interpretado pelo Pages e pelo Workers Static Assets:

- CSP: scripts, estilos, imagens e vídeos locais; iframe liberado apenas para
  Google Maps. Não usa `unsafe-inline` ou `unsafe-eval`.
- `X-Frame-Options: DENY` e `frame-ancestors 'none'`: impede incorporar o site
  dentro de páginas de terceiros.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: no-referrer`.
- Permissões de câmera, microfone, geolocalização, pagamento e USB desabilitadas.
- HSTS por um ano, **sem** impor `includeSubDomains` ou preload a outros serviços.
- Formulários não enviam dados por HTTP: o JavaScript apenas abre a mensagem
  no WhatsApp para revisão e confirmação pelo visitante.

Mantido o cache padrão da Cloudflare, que revalida arquivos modificados.
Não há cache `immutable`, pois os nomes dos assets não são versionados.
`404.html` evita tratar endereços inexistentes como a página inicial de uma SPA.

Não adicione Rocket Loader, analytics ou scripts externos sem revisar a CSP.
Os cabeçalhos só são interpretados pela Cloudflare ou por uma ferramenta de
teste compatível; `python -m http.server` não aplica `_headers`.

## 4. Endereço oficial e conferência final

URL oficial escolhida pelo proprietário:
**https://sm-lavanderia-higienizacao.pages.dev/**

O projeto já contém canonical, `og:url`, imagens absolutas de compartilhamento,
`robots.txt` e `sitemap.xml` com essa URL. O sitemap lista somente a home:
as seções de uma página única não são páginas separadas.

Essa URL só responde depois que existir um projeto Pages chamado exatamente
`sm-lavanderia-higienizacao` na conta Cloudflare (com `dist/` publicado ou
conectado ao GitHub). O projeto Pages anterior chama-se
`simoni-lavanderia-higienizacao` e continua no ar em
`https://simoni-lavanderia-higienizacao.pages.dev/`; o Worker
`sm-lavanderia-higienizacao` também continua publicado. O canonical dos três
aponta para a URL oficial escolhida.

Se decidir usar um domínio próprio:

- Pages: abra **Custom domains** e siga o assistente.
- Workers: use a configuração de **Custom Domain** do Worker.
- Aguarde a confirmação do certificado HTTPS; não altere registros DNS de
  outros serviços sem verificar sua função.
- Atualize a URL em `index.html`, `robots.txt` e `sitemap.xml`; gere o pacote
  novamente e publique. A configuração local não altera DNS automaticamente.

Após cada publicação:
- Confira que nenhuma regra de **Cache Everything** mantém HTML/JS antigos.
- Teste orçamento, Instagram, mapa, filtros, fotos e os quatro vídeos.
- Confira uma URL inexistente: deve responder **404**, não **200** com a home.
- No painel de rede do navegador, confirme CSP, `nosniff` e demais cabeçalhos.
- Confirme o ponto exato do mapa e a autorização para uso das mídias.

O build local não comprova certificado, DNS, aplicação de cabeçalhos pelo
provedor nem entrega de mensagens externas. Essas verificações dependem
da URL publicada.

## 5. Google Search Console e indexação

As alterações locais só chegam ao site depois de atualizar o GitHub e concluir
um novo deploy de produção na Cloudflare. Para esta atualização, envie:

- `index.html`
- `robots.txt`
- `sitemap.xml` (na raiz do repositório)
- `js/config.js` (apenas o comentário atualizado; opcional)
- `scripts/build.mjs` (para copiar o sitemap para `dist/`)

Documentação e testes também podem ser atualizados no GitHub, mas não são
servidos pelo site. Não envie `dist/` ou ZIP para o repositório.

Depois que a nova versão estiver no ar:

1. Confira `https://sm-lavanderia-higienizacao.pages.dev/sitemap.xml`.
   Deve abrir um XML, não a página de erro 404.
2. Acesse https://search.google.com/search-console/ com a sua conta Google.
3. Adicione uma propriedade do tipo **Prefixo do URL**:
   `https://sm-lavanderia-higienizacao.pages.dev/`.
   Não selecione **Domínio**, pois você não controla o DNS de `pages.dev`.
4. Escolha **Tag HTML** como método de verificação. Copie a tag
   `google-site-verification` e peça para adicioná-la ao `<head>` do `index.html`.
   Nenhuma tag foi inventada; o código deve vir da sua conta Search Console.
5. Publique a tag e conclua **Verificar** no Search Console.
6. Em **Sitemaps**, envie `sitemap.xml` (ou a URL completa do sitemap).
7. Em **Inspeção de URL**, informe a home, teste a URL publicada e selecione
   **Solicitar indexação**, se essa opção estiver disponível.

Não compartilhe senhas ou tokens de acesso. A tag HTML de verificação, por outro
lado, foi feita para ser pública no site e pode ser enviada para inclusão.
Não remover a tag depois da verificação, pois o Google pode verificá-la novamente.

Sitemap e canonical ajudam na descoberta e consistência das URLs, mas não são
uma garantia de indexação ou posição. O Google decide quando rastrear e indexar.
É possível aparecer pelo endereço antes de aparecer em uma busca pelo nome.

## Testes locais

```powershell
node --test tests/site.test.mjs tests/cloudflare.test.mjs tests/seo.test.mjs
$env:SIMONI_TEST_BUILD = "1"
node tests/browser.mjs
Remove-Item Env:\SIMONI_TEST_BUILD
```

O teste de navegador usa os arquivos de `dist/` com os cabeçalhos locais
simulados, sem enviar mensagens. Não substitui a conferência pós-publicação.

## Referências oficiais

- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/get-started/)
- [Headers em Workers](https://developers.cloudflare.com/workers/static-assets/headers/)
- [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Headers em Pages](https://developers.cloudflare.com/pages/configuration/headers/)
- [Limites do Pages](https://developers.cloudflare.com/pages/platform/limits/)
