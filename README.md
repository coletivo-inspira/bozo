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

### Partidas e jogadores

Jogue sem login. Os jogadores e fotos ficam na memória da página. PNG e resumo continuam públicos. A opção de recuperar uma folha da versão anterior lê o armazenamento do mesmo navegador e domínio sem alterar o original.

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
| **Full** | `10`, `15` (de boca) ou `X` |
| **Seguida** | `20`, `25` (de boca) ou `X` |
| **Quadrada** | `30`, `35` (de boca) ou `X` |
| **General** | `40`, `50` (de boca) ou `X` |

---

## Acesso público

[Abra o Bozó](https://bozo.inspira.dev.br/) e jogue ou exporte sem login. A partida fica na memória da página. Para recuperar uma folha da versão anterior, use o mesmo navegador no mesmo domínio.

Para guardar uma partida, escolha **Entrar para salvar**, autentique-se pelo Coletivo Inspira e toque em **Salvar versão** ao voltar. Cada salvamento cria uma nova versão. Em **Partidas**, escolha uma versão para continuar. Nomes e jogadas são salvos, mas fotos e perfis temporários ficam apenas na página e se perdem no redirecionamento. O login só fica disponível no endereço HTTPS oficial.

## Equipes e ordem

A folha começa vazia. Crie uma tabela e use **+ Pessoa na mesma tabela** para incluir até 32 pessoas com uma pontuação conjunta. Toque no retrato para editar. A primeira pessoa define a tinta e a letra dos pontos. Fotos ficam na página.

Em **Ordem**, use as setas para mover tabelas e **Dar vez** para escolher quem começa. **Próximo** pula tabelas completas e inicia nova rodada ao passar pelo fim da fila. Consulte **Como jogar?** para as regras desta versão.

## Compartilhar ao vivo

Entre com a conta do Coletivo, crie uma tabela e escolha **Compartilhar ao vivo**. Quem receber o link ou colar o código em **Ver por código** pode consultar o placar sem entrar. O código dá acesso a nomes, jogadas e turnos por até quatro horas. As fotos e o e-mail da conta ficam de fora. O placar é consultado a cada quatro segundos na aba visível. **Encerrar** invalida o link.

Só o titular envia alterações. Quando a sessão de edição expirar, entre novamente para continuar transmitindo. Salve versões para manter o histórico. A transmissão não substitui o salvamento.
