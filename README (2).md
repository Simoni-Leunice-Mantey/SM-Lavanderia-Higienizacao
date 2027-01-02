# SIMONI — Lavanderia e Higienização

Site estático em HTML, CSS e JavaScript puro. Não requer banco de dados,
framework, instalação de pacotes ou compilação.

## Abrir localmente

Abra a pasta no Visual Studio Code e use **Open with Live Server**, caso já
tenha essa extensão. Outra opção é abrir `index.html` diretamente no navegador.
Para servir por HTTP, com Python instalado:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Acesse `http://127.0.0.1:8080`. Use Ctrl+C para encerrar.

## Atualizar informações

`js/config.js` contém o telefone/WhatsApp, Instagram, endereço, serviços e mídias.
Os links e dados identificados por `data-*` são preenchidos a partir desse arquivo.
O HTML também contém contatos confirmados como alternativa sem JavaScript;
atualize essa alternativa e os metadados ao mudar os dados da empresa.

Dados confirmados:
- Telefone/WhatsApp: (45) 99847-7656.
- Instagram: @sm03.2025.
- Travessa Vereador Neldo Meinerz, 74, Nova Santa Rosa–PR.

Não foram publicados e-mail, horário, avaliações ou domínio fictícios.
O Google Maps faz uma busca textual pelo endereço: confirme o ponto antes
de divulgar a localização como um estabelecimento verificado.

## Mídias

Os originais permanecem em `img/`, `videos/` e `Logo.Simoni01.png`.
As miniaturas WebP e capas dos vídeos estão em `img/otimizadas/`.
O logo não foi recolorido nem distorcido.
A imagem de compartilhamento `img/otimizadas/og-simoni.jpg` (1200×630, JPEG) é
gerada a partir de `scripts/og-card.html` e usada em `og:image`/`twitter:image`.
Os metadados JSON-LD da home usam somente URL, telefone, endereço, Instagram e
imagem confirmados, sem horário, preço, avaliações ou coordenadas inventadas.

- Galeria: 13 fotos e 4 vídeos com categorias explícitas.
- Antes/depois: dois pares de fotos das mesmas poltronas e quatro vídeos.
- Os vídeos do sofá nomeados “antes” mostram a limpeza: aparecem como **Durante**.
- Fotos de colchão sem correspondente posterior não são apresentadas como um par.
- O anúncio `img/simoni/imagen.simoni.jpeg` contém telefone antigo: preservado,
  mas não publicado. As fotos duplicadas `img/geni/geni.poltrona depois.jpeg` e
  `img/simoni/imagen.simoni.06 antes.jpeg` (idêntica a `imagem.simoni.05antes.jpeg`)
  também foram preservadas, usando uma única cópia de cada uma na galeria.
- Comparações lado a lado respeitam os diferentes enquadramentos das fotos.
- Vídeos têm controles, capa, legenda de som em pt-BR (`videos/legendas/*.vtt`,
  ativada por padrão) e `preload="none"`; sem reprodução automática.
- Formulário apenas prepara a mensagem; o visitante confirma o envio no WhatsApp.
  Não há armazenamento ou envio automático pelo site.

Para regenerar as miniaturas, com Node e Chrome/Edge instalados:

```powershell
node scripts/prepare-media.mjs
```

Para regenerar apenas a imagem de compartilhamento:

```powershell
node scripts/prepare-og.mjs
```

## Testar

Node é usado **somente para desenvolvimento e testes**, não pelo site publicado:

```powershell
node --test tests/site.test.mjs tests/cloudflare.test.mjs tests/seo.test.mjs
node tests/browser.mjs
```

Para testar o pacote de `dist/` com a CSP e os cabeçalhos de `_headers`:

```powershell
$env:SIMONI_TEST_BUILD = "1"
node tests/browser.mjs
Remove-Item Env:\SIMONI_TEST_BUILD
```

O teste de navegador usa o Chrome/Edge instalado via protocolo de depuração,
sem bibliotecas extras. Defina `CHROME_PATH` se necessário. Perfis temporários
e capturas de tela ficam em `%LOCALAPPDATA%\Temp\opencode\simoni-browser-*`.
Os testes não enviam mensagens, bloqueiam o mapa externo e verificam interações
e telas de 375, 768, 812 e 1440px. O mapa/Instagram/WhatsApp devem ser conferidos
manualmente em uma conexão com internet antes da publicação.

## Publicar

O projeto está preparado para Cloudflare Pages e Workers Static Assets:

```powershell
node scripts/build.mjs
```

Publique **somente `dist/`**, nunca a pasta completa do projeto.
O pacote inclui apenas arquivos públicos utilizados, cabeçalhos de segurança,
`robots.txt`, `sitemap.xml` e página 404. Os originais permanecem preservados na pasta de trabalho.

Veja **[CLOUDFLARE.md](CLOUDFLARE.md)** para envio pelo painel, configuração
Wrangler, domínio próprio, testes e atualização. Nenhum upload é feito pelo build.
A URL oficial está configurada como
`https://sm-lavanderia-higienizacao.pages.dev/`, com canonical, sitemap
e URLs absolutas para compartilhamento. Se mudar para domínio próprio,
atualize esses endereços em `index.html`, `robots.txt` e `sitemap.xml`.
O cadastro e a solicitação de indexação no Google Search Console são feitos
pelo proprietário da conta; veja o passo a passo em `CLOUDFLARE.md`.
