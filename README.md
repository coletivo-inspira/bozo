# Bloco de Bozó 🎲✍️

Um placar digital e calculadora de pontos para o jogo de dados **Bozó**, desenhado para parecer um bloco de notas de papel rabiscado de caneta em cima da mesa.

A ideia nasceu para resolver um incômodo simples das partidas: manter o charme clássico do papel riscado na mão, com a grade em formato de "U" e o total circulado no rodapé, mas sem precisar ficar fazendo conta de cabeça e sem deixar a interface com cara de planilha.

---

## O que o projeto faz

### Visual de bloco de notas manuscrito
- **Papel sobre madeira:** folha pontilhada (`#FAF7F0`) com topo serrilhado sobre uma superfície de mesa de madeira.
- **Layout clássico do Bozó:** grade desenhada com traços irregulares (simulando rabisco de caneta), curva em "U" na coluna central, espaço reservado para o General embaixo, linha de fechamento e total circulado no final de cada coluna.
- **Tipografia cursiva e cores de caneta:** usa fontes manuscritas (`Marck Script` e `Caveat`) com leve inclinação natural nos números e seletor com **5 cores de tinta** de caneta esferográfica (Azul BIC, Preta, Vermelha, Verde e Grafite).
- **Gabarito opcional:** botão para mostrar ou esconder o nome de cada casa dentro da grade, prático para quem está aprendendo ou quer conferir rápido onde anotar.

### Pontuação 100% por toque (sem abrir teclado)
No Bozó não existe pontuação aleatória: cada casa aceita apenas valores fixos (ou um `X` quando o jogador decide riscar). Por isso, o preenchimento dispensa teclado virtual no celular:
- Todas as 10 casas funcionam como botões táteis.
- Ao tocar em uma casa, abre um painel apenas com os valores válidos daquela jogada (incluindo opções normais e **"de boca"**), além de `X` para riscar e `Limpar`.
- A soma de cada coluna atualiza em tempo real, com destaque de coroa para quem está na liderança.

### Jogadores com foto e histórico local
- **Avatar circular e nome:** cada jogador pode ter nome editável e uma foto redonda ao lado, tirada na hora ou escolhida da galeria. A imagem é recortada e otimizada automaticamente no navegador (180x180) e salva localmente.
- **Histórico de jogadores (`bozo_player_roster_v1`):** depois que você cadastra nome e foto de alguém, o perfil fica salvo no dispositivo. Nas próximas partidas, ao tocar em `+ Jogador`, basta escolher a pessoa na lista com um toque, sem recadastrar tudo do zero.
- **Controle da lista:** jogadores que já entraram na folha aparecem sinalizados com o selo `"Na folha"`, e o modo `"Gerenciar"` permite apagar perfis antigos do histórico.
- **Proteção contra cliques acidentais:** excluir um jogador da partida pede confirmação (e mantém o perfil salvo no histórico), assim como iniciar uma **Nova Folha** (que zera os pontos, mantendo os jogadores na mesa).

### Finalização e compartilhamento em imagem
- **Exportação em PNG (alta resolução 2x):** ao encerrar a partida, o app renderiza a folha inteira em um `<canvas>` puro e gera uma imagem pronta para mandar no grupo.
- **Envio direto:** suporte para compartilhamento nativo do celular (Web Share API para WhatsApp e outros apps), download direto do arquivo `placar-bozo.png` ou cópia do resumo em texto.

---

## Pontuações configuradas

| Casa | Valores disponíveis |
| :--- | :--- |
| **Ás (1)** | `1`, `2`, `3`, `4`, `5` ou `X` |
| **Duque (2)** | `2`, `4`, `6`, `8`, `10` ou `X` |
| **Terno (3)** | `3`, `6`, `9`, `12`, `15` ou `X` |
| **Quadra (4)** | `4`, `8`, `12`, `16`, `20` ou `X` |
| **Quina (5)** | `5`, `10`, `15`, `20`, `25` ou `X` |
| **Sena (6)** | `6`, `12`, `18`, `24`, `30` ou `X` |
| **Fula** | `10`, `15` (de boca) ou `X` |
| **Seguida** | `20`, `25` (de boca) ou `X` |
| **Quadrada** | `30`, `35` (de boca) ou `X` |
| **General** | `40`, `50` (de boca) ou `X` |

---

## Arquitetura e stack

O projeto segue uma abordagem **estática, leve e sem etapa de build**, rodando em um único arquivo HTML com tudo integrado:
- **HTML5 + CSS3 + JavaScript puro** (sem frameworks ou dependências externas de JS).
- **Google Fonts:** `Marck Script`, `Caveat` e `Inter`.
- **HTML5 Canvas API:** renderização do placar final em PNG 2x retina.
- **LocalStorage:** persistência local do estado da partida, cor da caneta, gabarito e histórico de jogadores com avatares.
- **Mobile-first:** interface pensada para uso no celular durante a partida, com modais isolados no `<body>` e empilhamento (`z-index`) ajustado para Safari/iOS.

---

## Como usar

1. Clone o repositório ou baixe o arquivo HTML:
   ```bash
   git clone [https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git](https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git)
