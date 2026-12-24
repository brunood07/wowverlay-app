# Changelog

Cada versão começa com `## <versão> - <data>`. O app mostra este arquivo na aba **Atualizações** e o
workflow de release usa a seção da versão como descrição da release no GitHub (é o texto que o app
exibe quando encontra uma atualização). Use `###` para grupos e `-` para itens.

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
