# Changelog

Cada versão começa com `## <versão> - <data>`. O app mostra este arquivo na aba **Atualizações** e o
workflow de release usa a seção da versão como descrição da release no GitHub (é o texto que o app
exibe quando encontra uma atualização). Use `###` para grupos e `-` para itens.

Traduções: `CHANGELOG.en.md` e `CHANGELOG.es.md` (mesmas versões; uma versão sem tradução aparece em português).

## 0.1.3 - 2026-12-26

### Correções
- Segurança reforçada: as janelas do app só exibem as próprias páginas (sem abrir sites nem janelas extras) e seguem uma política de conteúdo restrita.

## 0.1.2 - 2026-12-26

### Novidades
- **7 dias de Pro grátis** ao entrar com o Discord pela primeira vez, sem cartão. O cartão da conta mostra até quando vai o teste, e dá para assinar durante ele: a primeira cobrança só vem quando o teste acabar.

## 0.1.1 - 2026-12-26

### Novidades
- **Comparar tentativas** (aba Comparar no chefe): coloca duas tentativas lado a lado na linha do tempo e mostra **a partir de quando a vida do chefe começou a se separar**, e o que mudou entre elas: mortes, kicks, CDs, mecânicas e jogadores.
- **Em que fase wipou**: as intermissões são deduzidas da vida do chefe. Cada wipe diz a fase em que parou, as Tentativas ganham um resumo por fase e a linha do tempo mostra as intermissões sombreadas.
- **Notas no pull**: escreva o que combinaram para a próxima ("trocar o soak", "bloodlust na P2"). A nota fica salva no pull e pode ir junto no **Compartilhar** e no resumo do **Discord** (opção "Incluir a nota").
- **Poção e pedra de vida antes da morte** (aba Mortes): mostra quem morreu sem usar poção de cura nem pedra de vida, em qualquer idioma do jogo.
- **Dispells** (aba Mecânicas): quantos debuffs dispelláveis foram tirados, o tempo médio até o dispell e quem dispellou.
- **Ritmo da Mítica+** (primeira aba da dungeon): o tempo até cada chefe comparado com a **sua melhor run da mesma dungeon**, o trecho em que mais se perdeu tempo e o porquê (wipes e mortes nesse trecho).

### Melhorias
- Aba Jogadores: a coluna **"O que mais acertou"** lista uma mecânica por linha, mais fácil de ler.
- **Sugestões e bugs** ganhou uma aba própria nas Configurações.
- Listas de opção e o botão de fechar do Compartilhar com visual mais limpo.

As análises novas aparecem nos pulls gravados a partir desta versão.

## 0.1.0 - 2026-12-25

### Novidades
- **WoWverlay Pro está no ar.** Em **Configurações → Conta**, entre com o Discord e assine para receber o **resumo automático no canal do Discord** ao fim de cada pull e de cada run (texto e imagem, com a opção de mandar só os kills). Também dá para enviar na hora pelo botão **Enviar ao Discord** do Compartilhar.
- O cartão da conta mostra **quando o Pro renova** ou, se a renovação foi cancelada, até quando ele vale. Se o pagamento não passar, avisa para atualizar o cartão.
- **Gerenciar assinatura** abre o portal seguro do Stripe para trocar o cartão ou cancelar.
- **Exportar CSV/JSON** (Pro) no Compartilhar: uma linha por jogador com dano, cura, mortes, kicks e mecânicas evitáveis, pronta para planilhas, ou o relatório completo em JSON.
- **Sugestões e bugs** nas Configurações: conte uma ideia ou um problema direto pelo app, com ou sem conta. Num bug, dá para mandar junto um diagnóstico (sem nomes de jogadores).
- Links para os **Termos de uso** e a **Política de privacidade** no cartão da conta.

### Correções
- **Apagar conta** cancela a assinatura junto e avisa antes. Se o cancelamento não puder ser feito na hora, a conta não é apagada e o app explica o motivo.

Tudo o que já existia continua grátis, sem conta e sem limite.

## 0.0.9 - 2026-12-25

### Novidades
- O cartão da conta mostra **quando o Pro renova** ou, se a renovação foi cancelada, até quando ele vale. Se o pagamento não passar, avisa para atualizar o cartão.

## 0.0.8 - 2026-12-25

### Novidades
- **WoWverlay Pro disponível**: entre com o Discord em **Configurações → Conta** e assine para receber o resumo automático no canal do Discord.

### Mudanças
- O plano Guilda saiu da tela de assinatura até ganhar os recursos próprios.

## 0.0.7 - 2026-12-26

### Novidades
- Cartão **WoWverlay Pro (em breve)** nas Configurações, com os planos previstos e a lista de espera no site. Tudo o que existe hoje continua grátis.
- Preparação para o **WoWverlay Pro**: entrar com o Discord, assinar e o **resumo automático no canal do Discord**. Aparece nas Configurações assim que o serviço abrir; até lá, nada muda.

### Bastidores
- As atualizações automáticas passam a vir de um repositório público só de releases. Para você nada muda: o app continua se atualizando sozinho.

## 0.0.6 - 2026-12-25

### Correções
- Espaçamento revisado em todo o relatório: o texto de introdução, as opções, os gráficos, as tabelas e os títulos de seção de cada aba não ficam mais colados.
- Cartões de gráfico e das Configurações com espaço entre título, explicação e conteúdo.
- Selos dentro das tabelas separados do texto ("melhor" na aba Tentativas) e entre si (principais mecânicas na aba Jogadores).
- Na run de dungeon, o gráfico da aba Chefes tem título próprio e só aparece quando houve wipe.

## 0.0.5 - 2026-12-25

### Novidades
- **Gráficos no relatório**, para ler as informações de relance:
  - **Progresso nas tentativas** (aba Tentativas): a vida do chefe ao fim de cada tentativa, com o melhor wipe em destaque e o kill marcado; clique numa barra para abrir o pull.
  - **Progresso da noite** (noite de raide): cada pull na ordem da noite, agrupado por chefe.
  - **Quem tomou o quê** (aba Mecânicas): mapa de calor de jogadores × mecânicas evitáveis.
  - **Causas de morte** (aba Mortes): os golpes finais mais comuns.
  - **Vida antes da morte**: ao abrir uma morte, um gráfico da vida do jogador nos últimos 10 s, com cada golpe e cura.
  - Barras dentro das tabelas: jogadores atingidos por mecânica, acertos evitáveis por jogador e interrompidas × passaram em cada magia.
- Todos os gráficos têm tooltip ao passar o mouse.

### Visual
- Visual mais moderno: fonte Inter, cartões com relevo sutil, cantos mais arredondados, abas e seletores em pílula, item ativo destacado na barra lateral, cabeçalho das tabelas fixo ao rolar e números maiores nos blocos de resumo.

## 0.0.4 - 2026-12-24

### Novidades
- **Idiomas**: o app agora está em português (Brasil), inglês e espanhol. Na primeira execução usa o idioma do Windows; dá para trocar em Configurações › Aparência. Nomes de habilidades, chefes e jogadores continuam como o WoW grava no log.
- Botão **Compartilhar** em cada pull de chefe, noite de raide e run de dungeon, para colar no Discord:
  - **Copiar imagem**: cartão com o resultado, o veredito, a linha do tempo e as mortes (ou a sequência de chefes da noite/run).
  - **Copiar texto**: resumo em Markdown do Discord, dentro do limite de 2000 caracteres.
  - **Salvar PNG** para guardar ou enviar por outro lugar.
- Opção **Ocultar nomes**, que troca os jogadores por função e número (Tanque 1, Cura 2, DPS 3), e opção de incluir ou não a preparação (sem flask/comida).
- Pré-visualização do texto e da imagem antes de copiar. Nada é enviado pela internet: tudo vai para a área de transferência ou para um arquivo.

### Visual
- Barra de título própria nas janelas de Configurações e Relatório, na cor do tema (os botões do Windows continuam com Snap Layouts).
- Widget **Resumo do pull** mostra a vida do chefe em destaque e o "por que wipou?" em até 3 frases; a comparação com a melhor tentativa não conta mais o kill (antes aparecia "melhor 0%").
- Widgets do overlay com mais contraste sobre o jogo (fundo mais opaco, sombra e texto secundário mais claro).
- Relatório: cabeçalho com o título e o botão Compartilhar na mesma linha e os números numa faixa só; abas que rolam em janelas estreitas em vez de quebrar o texto; chefes com uma tentativa no mesmo formato dos demais.
- Configurações: botões no mesmo tamanho e diagnóstico do log recolhido quando está tudo certo.

## 0.0.3 - 2026-12-24

### Novidades
- **Por que wipou?**: no topo de cada pull, um resumo do que decidiu a tentativa (quando o pull desmoronou, a 1ª morte, a mecânica que mais matou, mortes sem defensivo, kicks perdidos e comparação com a melhor tentativa).
- **Linha do tempo do pull**: vida do chefe ao longo da luta, com mortes, lust, CDs de raide e b-res marcados, e a curva da melhor tentativa por baixo para comparar.
- Aba **Preparação** em cada pull: especialização, item level, flask, comida e runa de cada jogador, quem trocou de talentos e quais buffs de raide estavam faltando.
- Atalho **Ctrl+Shift+H** para mostrar ou ocultar o overlay.
- Opção **Iniciar com o Windows**, abrindo direto na bandeja.
- O relatório sempre abre no pull (ou run) mais recente e pula sozinho para o próximo quando ele termina; a opção "Seguir o mais recente" saiu.
- Limpeza dos combat logs antigos: mostra o tamanho da pasta Logs e manda para a Lixeira os arquivos mais antigos que 7, 14, 30 ou 90 dias, na hora ou ao abrir o app.

## 0.0.2 - 2026-12-24

### Novidades
- Atualização automática: o app procura versões novas, baixa em segundo plano e instala ao fechar ou pelo botão **Reiniciar e atualizar**.
- Aba **Atualizações** nas Configurações, com o estado da atualização e as novidades de cada versão.
- Aviso na bandeja quando uma atualização está pronta para instalar.
- Ligar e desligar o overlay pelo menu da bandeja ou pelo botão **Overlay ativo** nas Configurações. Desligado, o log continua sendo lido e os relatórios seguem funcionando.

## 0.0.1 - 2026-12-23

### Primeira versão
- Relatório de pulls de chefe: mortes com recap, mecânicas, casts inimigos, tentativas e visão por jogador.
- Análise de dungeons e raides inteiras, com sequência de chefes, trash, dano e cura por jogador.
- Overlay com o resumo do pull e os eventos da luta (pull, lust, CDs de raide, b-res).
- Addon **WoWverlay Logger**, que religa o `/combatlog` ao entrar em instâncias.
- Cores por classe e configurações separadas em abas.
