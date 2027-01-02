# Simoni — direção aprovada

## Objetivo e escopo
Corrigir funcionamento, mídias e contatos do site institucional e melhorar o design
usando ui-ux-pro-max. Aprovação do usuário em 25/12/2026. Manter HTML, CSS e JS
puro, sem dependências de produção ou backend.

## Dados confirmados
- Marca: SIMONI. Usar `Logo.Simoni01.png`, sem distorcer ou recolorir.
- WhatsApp/telefone: (45) 99847-7656; internacional: 5545998477656.
- Instagram: @sm03.2025.
- Endereço: Travessa Vereador Neldo Meinerz, 74, Nova Santa Rosa–PR.
- Não publicar horário, e-mail, domínio ou depoimentos não confirmados.

## Abordagem
Reparar a base estática existente, com uma configuração de contatos e mídias.
Uma reconstrução com framework adicionaria complexidade desnecessária.
Fundo claro, azul e roxo do logo, hierarquia tipográfica legível, fotos reais,
espaçamento generoso, navegação curta e orçamento em destaque.

## Mídias e interação
Inspecionar o conteúdo, não inferir categorias pela ordem dos arquivos.
Galeria com filtros, botões acessíveis e ampliação por teclado.
Antes/depois lado a lado: as fotos têm enquadramentos diferentes; não sobrepor
imagens de modo enganoso. Somente pares identificáveis. Incluir os vídeos
locais nas duas seções, com controles, capa e sem reprodução automática.
Preservar os originais; não exibir o anúncio antigo com telefone divergente.

Formulário abre pelos CTAs e serviços, mantém seleção, valida os dados e leva
uma mensagem com quebras reais ao WhatsApp. Usar dialog nativo para foco/ESC.
Conteúdo permanece visível se animações não estiverem disponíveis.

## Verificação
Testes de arquivos e dados com Node nativo; interação e layout no Chrome
headless instalado, sem instalar pacotes. Nenhuma mensagem real será enviada.
Mapa é uma busca pelo endereço informado, não uma localização verificada.
