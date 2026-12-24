# WoWverlay

Overlay desktop (Electron + React + TypeScript) para World of Warcraft Retail.
Lê o combat log do jogo em tempo real e exibe widgets transparentes, sempre no topo, que deixam os cliques passarem para o jogo.

Não lê memória nem injeta nada no jogo: usa apenas o arquivo `WoWCombatLog-*.txt` que o próprio WoW grava.

## Desenvolvimento

```bash
npm install
npm run dev        # app com hot reload
npm test           # testes do parser do combat log
npm run typecheck
npm run dist       # gera o instalador Windows em dist/
npm run icons      # regenera os PNG/ICO a partir de resources/icons/*.svg (usa o Edge instalado)
```

### Lançar uma versão

1. Aumente `version` no `package.json` e escreva a seção `## <versão> - AAAA-MM-DD` no `CHANGELOG.md`
   (`###` para grupos, `-` para itens). Ela vira a descrição da release e aparece na aba **Atualizações** do app;
   sem ela o teste e o workflow falham.
2. Faça o merge/push na `main`. O workflow **Release** (`.github/workflows/release.yml`) vê que a versão ainda
   não tem tag, compila no Windows, roda testes e typecheck, cria a tag `v<versão>` e a release e anexa
   `WoWverlay-Setup-<versão>.exe`, `.blockmap` e `latest.yml`. Merges sem mudar a versão não geram release.
   Para refazer uma versão existente: Actions › Release › Run workflow, informando a tag.
3. No site (`../wowverlay-site`): `npm run release` e push.

### Conta (login com Discord)

O cartão só aparece quando a API diz que as contas estão abertas (`GET /features`, controlado por `PUBLIC_ACCOUNTS`
na API), quando já existe sessão neste PC, ou rodando com `WOWVERLAY_API_URL` apontando para uma API
([wowverlay-api](../wowverlay-api)), que liga sem perguntar. Ex.:
`WOWVERLAY_API_URL=http://127.0.0.1:3000 npm run dev`. Com a conta, o cartão mostra **Assinar Pro/Guilda** (checkout do Stripe no navegador) ou **Gerenciar assinatura**
(portal do cliente), e o cartão **Resumo no Discord** (Pro): o resumo de cada pull/run vai ao canal pela API, que confere
o plano; o link do webhook fica só no servidor. A sessão fica em `account.bin`, criptografada pelo Windows
(`safeStorage`); só o token de renovação é salvo.

### Repositório de releases

Os instaladores e o `latest.yml` saem em **`brunood07/wowverlay-releases`** (público, só releases), de onde o app
(>= 0.0.7) busca atualizações e o site baixa o instalador. Assim o código deste repositório pode ficar privado.
O workflow precisa do segredo **`RELEASES_TOKEN`**: um token *fine-grained* com acesso só a `wowverlay-releases` e
permissão **Contents: Read and write**. Sem ele, a release nem começa (para não sair uma versão sem atualização).
Durante a transição a release também sai neste repositório, para quem ainda está na 0.0.6 ou antes.

### Atualização automática

O app instalado (a partir da 0.0.2) usa o `electron-updater` (`src/main/updater.ts`): 15 s depois de abrir e a
cada 4 h ele lê o `latest.yml` da release mais recente. Se houver versão nova, baixa em segundo plano (conferindo o
sha512), avisa na bandeja e instala ao fechar o app, ou na hora por **Reiniciar e atualizar** (bandeja ou
Configurações › Atualizações). A aba mostra as notas da versão que chegou (descrição da release no GitHub) e o
`CHANGELOG.md` embutido (versão instalada e anteriores). Não roda no `npm run dev`. Releases sem `latest.yml` (a 0.0.1) não são oferecidas.

### Ícone

A fonte é `resources/icons/icon.svg` (app) e `tray.svg` (bandeja). `npm run icons` gera `build/icon.ico` e
`build/icon.png` (executável e instalador) e `resources/icons/*.png` (janelas e bandeja).

**`npm run dist` falhando com "Cannot create symbolic link"**: o pacote `winCodeSign` do electron-builder traz
links de arquivos de macOS que o Windows só cria com Modo de Desenvolvedor ativo ou como administrador. Sem ele o
`.exe` sai com o ícone padrão do Electron. Alternativa sem privilégio: extrair o pacote uma vez em
`%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0` com o `7za.exe` de `node_modules/7zip-bin`
(os dois erros de `.dylib` podem ser ignorados).

### Idiomas

A interface está em português (Brasil), inglês e espanhol (`src/shared/i18n`). O `pt.ts` é a referência: `en.ts` e
`es.ts` são tipados a partir dele, então uma chave faltando é erro de compilação, e um teste confere se os parâmetros `{x}`
batem. Texto novo: adicione a chave nos três arquivos e use `t('chave')` (ou `tn` para plural, `<Rich>` para `**negrito**`,
`código` e `[[Tecla]]`). Nomes que vêm do jogo (habilidades, chefes, jogadores) aparecem como o log grava; marcadores internos
gravados nos relatórios ("Corpo a corpo", "Desconhecido"…) são traduzidos na exibição por `display()`. O changelog tem
`CHANGELOG.en.md` e `CHANGELOG.es.md`; a release no GitHub leva os três e o app mostra o do idioma escolhido.

## Uso

1. Na primeira execução, escolha a pasta `World of Warcraft` (ou `_retail_`).
2. No jogo: modo de tela **Janela (tela cheia)**, digite `/combatlog` e, de preferência, ative **Advanced Combat Logging**.
3. `Ctrl+Shift+O` alterna o modo de edição para arrastar os widgets.
4. Configurações e saída ficam no ícone da bandeja.
5. **Mostrar overlay** (bandeja) ou o botão **Overlay ativo/oculto** (Configurações) liga e desliga o overlay.
   Oculto, o app continua lendo o log, então o relatório de pulls segue atualizado.

## Estrutura

```
src/
├─ main/                 processo principal (Node)
│  ├─ index.ts           janelas, overlay, bandeja, atalho, IPC
│  ├─ combatLogWatcher.ts  "tail -f" do combat log
│  ├─ config.ts          config.json em %APPDATA%/wow-overlay
│  └─ wow.ts             validação da pasta do WoW
├─ preload/index.ts      API segura exposta ao React (window.api)
├─ shared/
│  ├─ combatLog.ts       parser + medidor de dano (segmentos, pets, encontros)
│  └─ types.ts
└─ renderer/src/         UI React (Setup, Overlay, DpsMeter, Draggable)
```

## Relatório de pulls (raid leader)

O WoW só grava o combat log no disco **ao fim do combate**, então o foco do app é a análise pós-pull
de encontros de chefe (`ENCOUNTER_START` → `ENCOUNTER_END`). Abra pelo ícone da bandeja ou pelas Configurações.

| Aba | O que mostra |
|---|---|
| Mortes | ordem das mortes, golpe final e overkill, recap dos últimos 10 s (golpes, curas e vida), defensivos usados nos 30 s anteriores |
| Mecânicas | dano recebido por habilidade: quantos jogadores atingidos, por jogador, mortes causadas; debuffs aplicados por inimigos |
| Casts | magias de inimigos com conjuração: iniciadas, interrompidas (e por quem) e as que passaram |
| Tentativas | histórico do chefe: resultado, % de vida no wipe, melhor tentativa, 1ª morte recorrente |
| Preparação | `COMBATANT_INFO` do início do pull: especialização, item level, flask/comida/runa, troca de talentos e buffs de raide faltando |

No topo de cada pull ficam o **veredito** ("Por que wipou?", `src/shared/verdict.ts`) e a **linha do tempo**
(vida do chefe, mortes, lust, CDs de raide e b-res, com a melhor tentativa por baixo).

| Jogadores | por chefe (todas as tentativas): mortes, 1ª morte, mortes sem defensivo, kicks e acertos em mecânicas evitáveis |

**Raides:** cada noite de raide (entrada → saída da instância) mostra a sequência de chefes na ordem em que foram
puxados, com wipes, % de vida e kill; clicar num pull abre o detalhe em Chefes. A aba Jogadores soma todos os
pulls de chefe da noite.

**Dungeons:** o seletor no topo da barra lateral alterna para runs inteiras (entrada → saída da instância, ou
`CHALLENGE_MODE_START` → `END` em Mítica+), com trash incluído: duração, tempo em combate, pulls de trash, chefes,
mortes com local (chefe/trash), mecânicas, casts e a visão por jogador. Correr de fantasma para fora e voltar em até
15 min continua a mesma run.

**Compartilhar** (topo do pull e da run): copia um resumo em Markdown do Discord ou uma imagem do cartão (`src/renderer/src/share`), com opção de ocultar nomes. A imagem é desenhada numa janela offscreen (`src/main/shareImage.ts`, rota `#/card`) e capturada em 2x. Nada sai do computador.

"Evitável" é heurística: sem corpo a corpo e, nos chefes, sem mecânicas que acertam ≥80% do grupo em média
(agrupadas pelo nome da habilidade). O histórico fica em `%APPDATA%/wow-overlay/pulls.json` (últimos 200 pulls)
e `runs.json` (últimas 50 runs). O widget **Resumo do pull** mostra
o essencial no overlay ao fim de cada pull. Defensivos reconhecidos ficam em `src/shared/notableSpells.ts`.

## Widgets

Todos podem ser ligados/desligados em **Configurações** (ícone da bandeja), com número de linhas, colunas
(total, por segundo, %, crítico) e filtro "só meu personagem". Tamanho e opacidade são globais.

| Widget | Fonte no log |
|---|---|
| Dano causado / DPS | `SWING/SPELL/SPELL_PERIODIC/RANGE_DAMAGE`, `DAMAGE_SHIELD` |
| Cura / HPS | `SPELL_HEAL`, `SPELL_PERIODIC_HEAL` (sem overheal) + `SPELL_ABSORBED` |
| Dano recebido / DTPS | dano de fora do grupo em jogadores + `ENVIRONMENTAL_DAMAGE` |
| Interrupções | `SPELL_INTERRUPT` |
| Dispels | `SPELL_DISPEL`, `SPELL_STOLEN` |
| Mortes | `UNIT_DIED` + último golpe recebido (até 10 s antes) |
| Minhas habilidades | dano por habilidade (e pets) do seu personagem, com % de crítico |
| Eventos da luta | pull (primeiro contato com inimigo), lust e CDs de raide (`SPELL_CAST_SUCCESS` por ID), b-res (`SPELL_RESURRECT` em combate), mortes |

Lust e CDs de raide são reconhecidos pelo **ID da magia** (o nome no log vem no idioma do cliente).
A lista fica em `src/shared/notableSpells.ts`: para acompanhar outra habilidade, basta incluir o ID.

## Como o medidor funciona

- Conta ações de jogadores do seu grupo/raide (flags de afiliação) e atribui pets/guardiões ao dono.
- Cura, dispels e interrupções só contam durante um combate (iniciado por dano causado ou recebido).
- Segmentos: `ENCOUNTER_START/END` definem lutas de chefe (com vitória/wipe); fora disso, 6 s sem dano encerram o segmento.
- DPS = dano / duração ativa do segmento. Pode diferir um pouco do Details!, que usa outras regras de tempo e conta absorções.
