# SIMONI — identidade do site

## Fonte e direção

Direção aprovada: "Cuidado editorial" — base clara e acolhedora em tom de papel,
azul com detalhes roxos, fotografias reais, tipografia editorial e contatos fáceis
de encontrar. Orientação consultada: skill `ui-ux-pro-max`, consulta
`laundry cleaning service trustworthy`. Usar as recomendações de clareza,
contraste, espaçamento e foco; adaptar a paleta à identidade fornecida, não adotar
cores genéricas de outro produto. Uma única banda escura (Resultados) e rodapé
escuro; o restante permanece claro.

Logo oficial fornecido: `Logo.Simoni01.png`. Usar proporções originais e
miniaturas derivadas WebP, sem filtros ou alterações de cor.

## Tokens

| Papel | Valor |
|---|---|
| Azul de ação | `#075985` |
| Azul escuro / títulos | `#0c3652` |
| Azul-tinta (banda escura e rodapé) | `#0b2239` |
| Roxo de destaque e foco | `#7440a2` |
| Roxo claro (destaque em fundo escuro) | `#d4b5ef` |
| Texto principal | `#142e42` |
| Texto secundário | `#526473` |
| Fundo (branco) | `#ffffff` |
| Papel (fundo quente) | `#faf8f5` |
| Fundo suave | `#f3f7fa` |
| Fundo lilás | `#f4eff9` |
| Borda decorativa | `#d9e3eb` |
| WhatsApp | `#176b46` |

Tipografia self-hosted em `fonts/` (licenças OFL em `fonts/LICENCA-*.txt`):
Instrument Serif para títulos (itálico roxo nos destaques) e Inter variável para
texto e interface, carregadas via `@font-face` em `css/style.css` com `font-display: swap`.
Títulos 32–88px responsivos; texto 16–18px, legendas 12–14px.
Container até 1240px, margens laterais 20–24px, seções 64–124px.
Botões ≥44px, raios concêntricos (cards 20px, imagens 16px).
Movimento discreto só em `transform`/`opacity`, com `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`,
durações abaixo de 300ms e hover restrito a `@media (hover: hover) and (pointer: fine)`.
Dimensões reais das miniaturas (`w`/`h`) definidas em `js/config.js` para reservar o espaço.

## Componentes

- Cabeçalho com logo real, nome, navegação curta e WhatsApp.
- Abertura com título de benefício e fotografia, sem carrossel automático.
- Serviços com fotos reais e orçamento pré-selecionado.
- Comparações fotográficas lado a lado, nunca sobreposição de ângulos diferentes.
- Vídeos verticais com capas, controles nativos e sem autoplay.
- Galeria com filtros acessíveis e fotos ampliáveis em dialog nativo.
- Formulário sem e-mail obrigatório e sem apagar dados após abrir WhatsApp.

## Acessibilidade e conteúdo

Foco visível roxo, texto com contraste, controles sem emojis, teclado/ESC nos
dialogs, menu fechado inerte, preferência por movimento reduzido respeitada.
Conteúdo visível por padrão, sem depender de animação para aparecer.

Usar apenas informações confirmadas. Não inventar avaliações, certificações,
horários, condições de retirada/entrega ou promessas de remoção total de manchas.
Fotos têm legendas honestas sobre etapa e enquadramento.

O documento antigo, referente ao Framer e não à marca Simoni, foi preservado
em `docs/references/DESIGN-framer.md` apenas como referência histórica.
