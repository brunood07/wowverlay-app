// Dicionário de referência (pt-BR). en.ts e es.ts seguem exatamente esta estrutura.
// {nome} = parâmetro; chaves terminadas em .one/.other são plurais (tn).

export const pt = {
  stored: {
    melee: 'Corpo a corpo',
    unknown: 'Desconhecido',
    environment: 'Ambiente',
    trash: 'Trash',
    encounter: 'Encontro',
    combat: 'Combate',
    raid: 'Raide',
    falling: 'Queda',
    drowning: 'Afogamento',
    fatigue: 'Fadiga',
    fire: 'Fogo',
    lava: 'Lava',
    slime: 'Lodo'
  },
  verdict: {
    inProgress: 'Pull em andamento ({time}).',
    killNoDeaths: 'Kill em {time} sem mortes.',
    killWithDeaths: { one: 'Kill em {time} com {n} morte.', other: 'Kill em {time} com {n} mortes.' },
    reset: 'Wipe rápido aos {time}: provavelmente um reset.',
    wipeBossHp: 'Wipe com {boss} em {hp} aos {time}.',
    wipeBoss: 'Wipe com {boss} aos {time}.',
    wipeHp: 'Wipe em {hp} aos {time}.',
    wipe: 'Wipe aos {time}.',
    bestSoFar: 'Melhor tentativa até agora.',
    bestWas: 'A melhor tentativa (#{n}) chegou a {hp}.',
    collapse: 'O pull desmoronou aos {time}: {n} mortes em {s} s.',
    collapseCause: 'O pull desmoronou aos {time}: {n} mortes em {s} s, {k} delas por {ability}.',
    avoidable: 'mecânica evitável',
    noDefensive: 'sem defensivo',
    firstDeath: '1ª morte: {name} por {ability} aos {time}.',
    firstDeathDetails: '1ª morte: {name} por {ability} aos {time} ({details}).',
    killer: '{ability} matou {n} jogadores.',
    noDefDeaths: '{n} de {total} mortes sem nenhum defensivo nos 30 s anteriores.',
    avoidableHit: '{ability} acertou {players} de {group} jogadores ({hits}).',
    hits: { one: '{n} acerto', other: '{n} acertos' },
    missedCasts: { one: '{n} cast interrompível passou', other: '{n} casts interrompíveis passaram' },
    missed: '{missed}.',
    missedTop: '{missed} (mais: {ability} ×{n}).',
    noLust: 'Nenhum lust registrado no pull.',
    noFlask: '{n} sem flask ({names})',
    noFood: '{n} sem comida ({names})',
    prep: 'Preparação: {list}.',
    andMore: '{names} e mais {n}'
  },
  widgets: {
    damage: { label: 'Dano causado', description: 'Dano total e DPS de cada jogador do grupo.' },
    healing: { label: 'Cura', description: 'Cura efetiva (sem overheal) somada a escudos absorvidos.' },
    damageTaken: { label: 'Dano recebido', description: 'Quanto dano cada jogador tomou de inimigos e do ambiente.' },
    interrupts: { label: 'Interrupções', description: 'Quantas magias cada jogador interrompeu.' },
    dispels: { label: 'Dispels', description: 'Dispels e roubos de magia de cada jogador.' },
    deaths: {
      label: 'Mortes',
      description: 'Mortes da sessão (não somem ao trocar de combate): quem, onde, quando e o que matou.'
    },
    mySpells: {
      label: 'Minhas habilidades',
      description: 'Dano por habilidade do seu personagem (incluindo pets), com % de crítico.'
    },
    pullSummary: {
      label: 'Resumo do pull',
      description:
        'Ao fim de cada pull de chefe: wipe/kill, % de vida do chefe comparado à melhor tentativa e o "por que wipou?" em até 3 frases (1ª morte, mecânica que mais matou, kicks perdidos). Detalhes no Relatório de pulls.'
    },
    fightEvents: {
      label: 'Eventos da luta',
      description: 'Linha do tempo: quem puxou, Bloodlust/Heroísmo, ressurreições em combate, CDs de raide e mortes.'
    }
  },
  events: {
    pull: { tag: 'Pull', option: 'Quem puxou' },
    lust: { tag: 'Lust', option: 'Bloodlust / Heroísmo' },
    bres: { tag: 'B-res', option: 'Ressurreição em combate' },
    raidcd: { tag: 'CD', option: 'CDs de raide' },
    death: { tag: 'Morte', option: 'Mortes' }
  },
  columns: { total: 'Total', perSecond: 'Por segundo', percent: '% do total', crit: '% crítico' },
  classes: {
    deathknight: 'Cavaleiro da Morte',
    demonhunter: 'Caçador de Demônios',
    druid: 'Druida',
    evoker: 'Evocador',
    hunter: 'Caçador',
    mage: 'Mago',
    monk: 'Monge',
    paladin: 'Paladino',
    priest: 'Sacerdote',
    rogue: 'Ladino',
    shaman: 'Xamã',
    warlock: 'Bruxo',
    warrior: 'Guerreiro'
  },
  specs: {
    '71': 'Armas',
    '72': 'Fúria',
    '73': 'Proteção',
    '65': 'Sagrado',
    '66': 'Proteção',
    '70': 'Retribuição',
    '253': 'Domínio das Feras',
    '254': 'Precisão',
    '255': 'Sobrevivência',
    '259': 'Assassinato',
    '260': 'Fora da Lei',
    '261': 'Subterfúgio',
    '256': 'Disciplina',
    '257': 'Sagrado',
    '258': 'Sombra',
    '250': 'Sangue',
    '251': 'Gélido',
    '252': 'Profano',
    '262': 'Elemental',
    '263': 'Aperfeiçoamento',
    '264': 'Restauração',
    '62': 'Arcano',
    '63': 'Fogo',
    '64': 'Gélido',
    '265': 'Suplício',
    '266': 'Demonologia',
    '267': 'Destruição',
    '268': 'Mestre Cervejeiro',
    '269': 'Andarilho do Vento',
    '270': 'Tecelão da Névoa',
    '102': 'Equilíbrio',
    '103': 'Feral',
    '104': 'Guardião',
    '105': 'Restauração',
    '577': 'Devastação',
    '581': 'Vingança',
    '1480': 'Devorador',
    '1467': 'Devastação',
    '1468': 'Preservação',
    '1473': 'Aumento'
  },
  roles: { tank: 'Tanque', healer: 'Cura', dps: 'Dano', alias: { tank: 'Tanque', healer: 'Cura', dps: 'DPS', player: 'Jogador' } },
  buffs: {
    int: 'Intelecto Arcano',
    stam: 'Palavra de Poder: Fortitude',
    ap: 'Grito de Batalha',
    vers: 'Marca do Selvagem',
    skyfury: 'Fúria Celeste',
    bronze: 'Bênção do Bronze'
  },
  difficulty: {
    '1': 'Normal',
    '2': 'Heroico',
    '8': 'Mítica+',
    '14': 'Normal',
    '15': 'Heroico',
    '16': 'Mítico',
    '17': 'LFR',
    '23': 'Mítico',
    '24': 'Timewalking',
    '33': 'Timewalking',
    other: 'Dificuldade {id}'
  },
  discord: {
    footer: '-# Gerado pelo WoWverlay · wowverlay.brunolabs.tech',
    kill: '✅ **Kill** em {time}',
    wipeHp: '❌ **Wipe em {hp}** aos {time}',
    wipe: '❌ **Wipe** aos {time}',
    inProgress: 'Em andamento ({time})',
    deaths: '**Mortes ({n}):**',
    prep: '**Preparação:** {list}',
    noFlask: 'sem flask: {names}',
    noFood: 'sem comida: {names}',
    allPrepared: 'todos com flask e comida ✅',
    raidNight: 'Noite de raide · {name}',
    kills: { one: '{n} kill', other: '{n} kills' },
    wipes: { one: '{n} wipe', other: '{n} wipes' },
    deathsCount: { one: '{n} morte', other: '{n} mortes' },
    trashPulls: { one: '{n} pull de trash', other: '{n} pulls de trash' },
    bosses: 'Chefes',
    killAt: 'kill na #{n}',
    best: 'melhor {hp}',
    duration: '{total} ({combat} em combate)',
    deathsWhere: '{boss} em chefes, {trash} no trash',
    weighed: 'O que mais pesou',
    avoidable: '{ability}: {hits} em {players} jogadores',
    frequentFirst: '1ª morte mais frequente: {name} ({n} pulls)'
  },
  time: { now: 'agora', secondsAgo: 'há {n}s', minutesAgo: 'há {n} min', hoursAgo: 'há {n} h' },
  result: { kill: 'Kill', wipe: 'Wipe', inProgress: 'Em andamento' },
  titlebar: { settings: 'Configurações', report: 'Relatório de pulls' },
  settings: {
    title: 'Configurações',
    subtitle: 'As alterações valem na hora.',
    openReport: 'Relatório de pulls',
    starting: 'Iniciando…',
    start: 'Iniciar overlay',
    applyFolder: 'Aplicar nova pasta',
    overlayOn: 'Overlay ativo',
    overlayOff: 'Overlay oculto',
    overlayOnHint: 'Clique para ocultar o overlay. O log continua sendo lido e os relatórios seguem funcionando.',
    overlayOffHint: 'Clique para mostrar o overlay no jogo.',
    tabs: { general: 'Geral', appearance: 'Aparência', widgets: 'Widgets', updates: 'Atualizações' },
    folder: { title: 'Pasta do World of Warcraft', none: 'Nenhuma pasta selecionada', choose: 'Escolher…' },
    tips: {
      title: 'Como preparar o jogo',
      windowed: 'Modo de tela **Janela (tela cheia)**: em tela cheia exclusiva nenhum overlay aparece.',
      combatlog: 'Digite `/combatlog` no chat a cada sessão para gravar o log.',
      advanced: 'Ative **Advanced Combat Logging** em Opções › Rede (melhora a atribuição de pets).',
      shortcuts:
        '[[Ctrl]]+[[Shift]]+[[O]] alterna o modo de edição para mover os widgets; [[Ctrl]]+[[Shift]]+[[H]] mostra ou oculta o overlay.'
    },
    addon: {
      title: 'Addon: log automático',
      text: 'O WoW desliga o `/combatlog` ao relogar, trocar de personagem ou dar `/reload`. O addon **WoWverlay Logger** religa sozinho ao entrar em dungeon, raide ou cenário, e mantém o log avançado ativo. No jogo: `/wol` mostra o estado, `/wol sempre` liga também no mundo aberto.',
      notInstalled: 'Não instalado',
      installed: 'Instalado (v{v})',
      outdated: 'Instalado (v{v}), há atualização',
      installing: 'Instalando…',
      install: 'Instalar addon',
      reinstall: 'Reinstalar',
      update: 'Atualizar addon'
    },
    diag: {
      title: 'Diagnóstico do log',
      error: 'erro na leitura',
      ok: 'lendo normalmente',
      none: 'nenhum log',
      file: 'Arquivo',
      noFile: 'nenhum (digite /combatlog no jogo)',
      history: 'Histórico',
      replaying: 'relendo o log… {pct}%',
      lastRead: 'Última leitura',
      lag: 'Atraso do WoW',
      lastMeasure: '(última medição; sem atividade agora)',
      errorLabel: 'Erro',
      note: 'O WoW grava o combat log em blocos, então parte do atraso vem do próprio jogo: costuma ser maior quando há pouca ação (solo) e menor em grupo/raide.'
    },
    language: {
      title: 'Idioma',
      note: 'Nomes de habilidades, chefes e jogadores aparecem como o WoW grava no log, no idioma do seu jogo.'
    },
    appearance: {
      title: 'Cor e tamanho',
      color: 'Cor do app',
      colorHint: 'escolha a sua classe',
      size: 'Tamanho',
      opacity: 'Opacidade',
      note: 'Tamanho e opacidade valem para os widgets do overlay; a cor vale para todo o app.'
    },
    widgets: {
      title: 'Widgets',
      visible: '({n} visíveis)',
      reset: 'Restaurar posições',
      analysis: 'Análise',
      analysisHint: 'o que o jogo não mostra',
      meters: 'Medidores',
      metersHint: 'o jogo já tem; útil se quiser no overlay',
      rows: 'Linhas',
      onlyMe: 'Só meu personagem'
    }
  },
  system: {
    title: 'Sistema',
    launchAtLogin: 'Iniciar com o Windows',
    launchHint: 'abre direto na bandeja, já lendo o log',
    launchUnavailable: 'disponível só no app instalado',
    shortcutOverlay: '[[Ctrl]]+[[Shift]]+[[H]] mostra ou oculta o overlay',
    shortcutEdit: '[[Ctrl]]+[[Shift]]+[[O]] liga o modo de edição para mover os widgets'
  },
  logs: {
    title: 'Logs do combate',
    files: { one: '{n} arquivo', other: '{n} arquivos' },
    text: 'O WoW cria um arquivo por sessão e nunca apaga nenhum. O histórico do app não depende deles: os pulls e runs ficam salvos à parte. O log atual e os das últimas 24 horas nunca são mexidos.',
    olderThan: 'Mais antigos que',
    days: '{n} dias',
    moving: 'Movendo…',
    nothing: 'Nada para limpar',
    move: 'Mover {n} para a Lixeira ({size})',
    auto: 'Limpar automaticamente ao abrir o app',
    moved: { one: '{n} arquivo foi para a Lixeira ({size}).', other: '{n} arquivos foram para a Lixeira ({size}).' },
    partial: '{removed} arquivos foram para a Lixeira; {failed} não puderam ser movidos (em uso ou sem permissão).'
  },
  updates: {
    title: 'Atualizações',
    installedVersion: 'versão instalada {v}',
    whatsNew: 'Novidades da {v}',
    badgeReady: 'pronta para instalar',
    badgeDownloading: 'baixando',
    badgeInstalled: 'instalada',
    noNotes: 'Esta versão não trouxe notas.',
    older: 'Versões anteriores',
    checked: ' · verificado {ago}',
    unknownError: 'erro desconhecido',
    restart: 'Reiniciar e atualizar',
    checking: 'Verificando…',
    checkNow: 'Verificar agora',
    state: {
      disabled: 'A atualização automática só funciona no app instalado.',
      idle: 'Verificação automática ativa: ao abrir o app e a cada 4 horas.',
      checking: 'Procurando atualizações…',
      none: 'Você está na versão mais recente{checked}.',
      downloading: 'Baixando a versão {v} ({pct}%)…',
      ready: 'Versão {v} baixada. Ela é instalada ao fechar o app, ou agora pelo botão.',
      error: 'Não foi possível verificar{checked}: {message}'
    }
  },
  overlay: {
    noDeaths: 'Nenhuma morte nesta sessão.',
    noEvents: 'Nenhum evento neste combate.',
    waitingCombat: 'Aguardando combate…',
    waitingDamage: 'Aguardando seu dano…',
    nothingYet: 'Nada registrado neste combate.',
    pre: 'pré',
    count: 'Qtd',
    groupRate: 'Grupo: {value} {rate}',
    live: 'ao vivo',
    victory: 'vitória',
    wipe: 'wipe',
    starting: 'Iniciando…',
    readError: 'Erro ao ler o log: {error}',
    noLog: 'Nenhum combat log encontrado. Digite /combatlog no jogo.',
    waitingPull: 'Aguardando um pull de chefe…',
    pullInProgress: 'O WoW grava o log ao fim do combate: o resumo aparece quando o pull acabar.',
    bossHpLeft: 'de vida no chefe',
    bestSoFar: 'melhor tentativa até agora',
    best: 'melhor: {hp}',
    bossDefeated: 'Chefe derrotado',
    missedKicks: { one: '{n} kick perdido', other: '{n} kicks perdidos' },
    staleNoLog: 'Nenhum combat log encontrado.',
    stale: 'O combat log não é atualizado há {n} min.',
    staleHint:
      'Se estiver jogando, digite `/combatlog` (o WoW desliga ao relogar/reload). O addon das Configurações faz isso automaticamente.',
    editBanner: 'Modo edição: arraste os widgets. [[Ctrl]]+[[Shift]]+[[O]] ou',
    done: 'Concluir'
  },
  common: { loading: 'Carregando…' },
  account: {
    title: 'Conta WoWverlay',
    signedOutText: 'Entre com o Discord para preparar o WoWverlay Pro. O app continua funcionando sem conta, e só lemos seu nome e avatar do Discord.',
    signIn: 'Entrar com Discord',
    signingIn: 'Continue no navegador para entrar com o Discord.',
    cancel: 'Cancelar',
    plan: { free: 'Grátis', pro: 'Pro', guild: 'Guilda' },
    signOut: 'Sair',
    delete: 'Apagar conta',
    terms: 'Termos de uso',
    privacy: 'Política de privacidade',
    deleteConfirm: 'Apagar a conta remove seus dados do servidor e cancela na hora a assinatura, se houver. O histórico de pulls deste PC não é afetado.',
    deleteYes: 'Apagar de vez',
    keep: 'Manter',
    freeHint: 'Plano grátis: todo o app, sem limite.',
    subscribePro: 'Assinar Pro',
    subscribeMonthly: 'Assinar Pro · {price}/mês',
    subscribeYearly: 'Anual · {price}/ano',
    yearlySave: '−{pct}%',
    subscribeGuild: 'Assinar Guilda',
    seePlans: 'Ver planos',
    compUntil: 'Cortesia até {date}. Aproveite!',
    thanks: 'Obrigado por apoiar o WoWverlay!',
    renews: '{plan} · renova em {date}.',
    ends: '{plan} até {date}. A renovação foi cancelada.',
    pastDue: 'O pagamento do {plan} não passou. Atualize o cartão em Gerenciar assinatura.',
    manage: 'Gerenciar assinatura',
    errors: {
      denied: 'Login cancelado no Discord.',
      timeout: 'O login demorou demais. Tente de novo.',
      network: 'Não foi possível falar com o servidor. Verifique a internet.',
      server: 'O servidor recusou o login. Tente de novo.',
      session_expired: 'Sua sessão expirou. Entre de novo.',
      billing_cancel_failed: 'Não foi possível cancelar a assinatura agora, então a conta não foi apagada. Tente de novo em alguns minutos.'
    },
    browser: {
      okTitle: 'Pronto, você entrou!',
      okText: 'Pode fechar esta aba e voltar para o WoWverlay.',
      failTitle: 'Não foi possível entrar',
      failText: 'Volte para o WoWverlay e tente de novo.'
    }
  },
  discordPost: {
    title: 'Resumo no Discord',
    locked: 'Mande o resumo de cada pull direto no canal da guilda, sozinho, ao fim da luta. Recurso do plano Pro.',
    howTo: 'No Discord: **Configurações do servidor → Integrações → Webhooks → Novo webhook**, escolha o canal e clique em **Copiar URL do webhook**. Cole aqui:',
    connect: 'Conectar',
    privacy: 'O link fica guardado criptografado no servidor do WoWverlay e não volta para este PC. Menções como @everyone nunca são enviadas.',
    saved: 'Canal conectado.',
    connected: 'Conectado a **{name}**',
    test: 'Enviar teste',
    testSent: 'Mensagem de teste enviada. Confira o canal.',
    remove: 'Desconectar',
    auto: 'Enviar automaticamente',
    autoHint: 'ao fim de cada luta, com o app aberto',
    pulls: 'Pulls de chefe:',
    pullsAll: 'kills e wipes',
    pullsKills: 'só kills',
    pullsNone: 'nenhum',
    runs: 'Resumo da run ao fim da dungeon',
    usesShare: 'Usa as mesmas opções do "Compartilhar" (ocultar nomes, preparação).',
    lastOk: 'Último envio: {label} às {time}.',
    lastFail: 'Falhou ao enviar {label} às {time}: {error}',
    testMessage: '✅ WoWverlay conectado! Os resumos dos pulls vão aparecer aqui.'
  },
  apiErrors: {
    generic: 'Algo deu errado ({code}). Tente de novo.',
    invalid_url: 'Esse não parece um link de webhook do Discord.',
    webhook_not_found: 'O Discord não encontrou esse webhook. Copie o link de novo.',
    pro_required: 'Recurso do plano Pro.',
    no_webhook: 'Conecte um canal do Discord primeiro.',
    webhook_gone: 'O webhook foi apagado no Discord. Conecte de novo.',
    rate_limited: 'Muitos envios em pouco tempo. Espere um pouco.',
    discord_rate_limited: 'O Discord pediu para esperar um pouco.',
    discord_error: 'O Discord não aceitou a mensagem. Tente de novo.',
    unavailable: 'Serviço indisponível no momento.',
    billing_unavailable: 'Assinaturas ainda não estão disponíveis.',
    already_subscribed: 'Você já tem esse plano.',
    no_customer: 'Não há assinatura para gerenciar.',
    network: 'Sem conexão com o servidor. Verifique a internet.',
    server: 'O servidor não respondeu como esperado. Tente de novo.',
    session_expired: 'Sua sessão expirou. Entre de novo.',
    signed_out: 'Entre com o Discord primeiro.',
    not_found: 'Relatório não encontrado.',
    write_failed: 'Não foi possível salvar o arquivo. Escolha outra pasta.',
    invalid_image: 'A imagem gerada é inválida.',
    invalid_request: 'Pedido inválido.',
    internal: 'Não foi possível montar o resumo deste pull.'
  },
  feedback: {
    title: 'Sugestões, bugs e pedidos',
    text: 'Encontrou um problema ou tem uma ideia? Conte aqui: tudo chega direto para quem faz o WoWverlay.',
    kindIdea: 'Sugestão',
    kindBug: 'Bug',
    kindRequest: 'Pedido',
    requestHint: 'Reembolso (até 7 dias da assinatura), cancelamento, cópia ou exclusão dos seus dados. A resposta vai pelo contato que você deixar.',
    placeholderRequest: 'O que você precisa? Se for reembolso, diga o nome de usuário do Discord usado na conta.',
    contactNeeded: 'Contato para a resposta: Discord ou e-mail (obrigatório)',
    contactRequired: 'Deixe um contato para recebermos e respondermos o pedido.',
    placeholderIdea: 'O que você gostaria que o WoWverlay fizesse?',
    placeholderBug: 'O que aconteceu, o que você esperava e em qual tela?',
    contact: 'Contato (opcional): Discord ou e-mail, se quiser resposta',
    send: 'Enviar',
    sending: 'Enviando…',
    sent: 'Recebido, obrigado!',
    diag: 'Incluir diagnóstico',
    diagHint: 'estado do leitor do log e do addon, último erro e versão. Sem nomes de jogadores nem histórico.',
    tooShort: 'Escreva pelo menos {n} caracteres.',
    note: 'Junto vão só a versão do app e do Windows e o idioma. Se você estiver na conta, o envio fica ligado a ela.'
  },
  export: {
    title: 'Exportar relatório',
    csv: {
      player: 'Jogador',
      damage: 'Dano',
      healing: 'Cura',
      overhealing: 'Overheal',
      damageTaken: 'Dano recebido',
      deaths: 'Mortes',
      firstDeaths: 'Primeira morte',
      deathsNoDefensive: 'Mortes sem defensivo',
      interrupts: 'Kicks',
      avoidableHits: 'Acertos evitáveis',
      avoidableDamage: 'Dano evitável'
    }
  },
  news: {
    tag: 'Novo',
    pro: 'WoWverlay Pro: o resumo de cada pull vai sozinho para o canal do Discord, e dá para exportar os relatórios. O app continua grátis.',
    see: 'Conhecer',
    close: 'Fechar aviso'
  },
  pro: {
    title: 'WoWverlay Pro',
    badge: 'em breve',
    text: 'Tudo o que existe hoje continua grátis. O Pro vai trazer histórico na nuvem, evolução entre semanas, resumo automático no Discord e ferramentas para a guilda.',
    button: 'Conhecer e entrar na lista'
  },
  charts: {
    progress: {
      aria: 'Vida do chefe ao fim de cada tentativa',
      title: 'Progresso nas tentativas',
      sub: 'Vida do chefe ao fim de cada tentativa: quanto mais baixa a barra, mais perto do kill. Clique numa barra para abrir o pull.',
      best: 'Melhor wipe',
      wipe: 'Wipe',
      kill: 'Kill'
    },
    night: {
      title: 'Progresso da noite',
      sub: 'Cada pull na ordem da noite, agrupado por chefe. Clique numa barra para abrir o pull em Chefes.'
    },
    run: { title: 'Chefes da run', sub: 'Cada pull de chefe na ordem da run. Clique numa barra para abrir o pull em Chefes.' },
    hp: { aria: 'Vida do jogador antes da morte', death: 'morte', hit: 'Golpe', heal: 'Cura' },
    heat: {
      title: 'Quem tomou o quê',
      sub: 'Acertos de cada jogador nas mecânicas evitáveis com mais acertos (sem corpo a corpo nem dano que pega quase o grupo todo). Mais escuro = mais acertos.'
    },
    causes: { title: 'Causas de morte', sub: 'Golpe final de cada morte, do mais comum para o menos comum.' },
    casts: { split: 'Interrompidas × passaram', hint: 'Cinza = interrompidas, vermelho = passaram; a % é a parte interrompida' }
  },
  tray: {
    restartUpdate: 'Reiniciar e atualizar para v{v}',
    showOverlay: 'Mostrar overlay (Ctrl+Shift+H)',
    finishEdit: 'Concluir edição (Ctrl+Shift+O)',
    moveWidgets: 'Mover widgets (Ctrl+Shift+O)',
    report: 'Relatório de pulls…',
    settings: 'Configurações…',
    quit: 'Sair'
  },
  main: {
    chooseFolder: 'Selecione a pasta do World of Warcraft',
    notFound: 'Pull ou run não encontrado.',
    saveImage: 'Salvar imagem',
    pngImage: 'Imagem PNG',
    emptyImage: 'A imagem saiu vazia.',
    cardTimeout: 'O cartão demorou demais para ficar pronto.',
    updateReadyTitle: 'WoWverlay {v} pronto',
    updateReadyText: 'A atualização será instalada ao fechar o app, ou agora pelo menu da bandeja.',
    noRetail: 'Pasta "_retail_" não encontrada. Selecione a pasta "World of Warcraft".',
    logFound: 'Combat log encontrado: {file}',
    noLogYet: 'Pasta válida. Nenhum combat log ainda: digite /combatlog no jogo.',
    addonInstalled: 'Addon instalado. No jogo, dê /reload (ou relogue) para carregá-lo.',
    addonFailed: 'Não foi possível instalar: {error}'
  },
  share: {
    button: 'Compartilhar',
    buttonHint: 'Copiar texto ou imagem para colar no Discord',
    close: 'Fechar',
    hideNames: 'Ocultar nomes',
    hideNamesHint: 'troca por função e número (Tanque 1, Cura 2, DPS 3)',
    includePrep: 'Incluir preparação',
    includeNote: 'Incluir a nota',
    includeNoteHint: '(a que você escreveu neste pull)',
    includePrepHint: 'quem estava sem flask ou comida',
    copyImage: 'Copiar imagem',
    copyText: 'Copiar texto',
    savePng: 'Salvar PNG…',
    sendDiscord: 'Enviar ao Discord',
    exportCsv: 'Exportar CSV',
    exportJson: 'Exportar JSON',
    exported: 'Arquivo salvo em {path}',
    exportPro: 'Exportar é do Pro',
    upsell: 'Com o Pro, este resumo vai sozinho para o canal do Discord ao fim de cada pull.',
    upsellButton: 'Conhecer o Pro',
    discordSent: 'Enviado para {name}.',
    generating: 'Gerando…',
    image: 'Imagem',
    text: 'Texto',
    chars: '{n}/2000 caracteres',
    textCopied: 'Texto copiado. Cole no Discord com Ctrl+V.',
    imageCopied: 'Imagem copiada. Cole no Discord com Ctrl+V.',
    imageSaved: 'Imagem salva em {path}',
    imageError: 'Não foi possível gerar a imagem: {message}',
    andMore: 'e mais {n}'
  },
  report: {
    modes: { bosses: 'Chefes', dungeons: 'Dungeons', raids: 'Raides' },
    today: 'Hoje',
    yesterday: 'Ontem',
    players: { one: '{n} jogador', other: '{n} jogadores' },
    tabs: {
      deaths: 'Mortes',
      performance: 'Dano e cura',
      mechanics: 'Mecânicas',
      casts: 'Casts',
      prep: 'Preparação',
      players: 'Jogadores',
      attempts: 'Tentativas',
      compare: 'Comparar'
    },
    col: {
      result: 'Resultado',
      bossHp: 'Vida do chefe',
      duration: 'Duração',
      deaths: 'Mortes',
      firstDeath: '1ª morte',
      missedKicks: 'Kicks perdidos'
    }
  },
  boss: {
    empty:
      'Nenhum pull de chefe registrado ainda. Os pulls aparecem aqui quando o encontro termina (o WoW grava o log ao fim do combate).',
    select: 'Selecione um pull à esquerda.',
    rateNote: 'DPS/HPS pela duração do pull.'
  },
  attempts: {
    attempts: 'Tentativas',
    kills: 'Kills',
    bestWipe: 'Melhor wipe',
    avgDuration: 'Duração média',
    best: 'melhor',
    recurring: 'Em **{n}** de {total} wipes a primeira morte foi por **{ability}**.'
  },
  casts: {
    intro:
      'Magias com tempo de conjuração dos inimigos. O log não diz quais são interrompíveis; consideramos interrompível a magia que alguém **já interrompeu** nesta sessão. **Passaram** = conjuradas até o fim.',
    onlyInterruptible: 'Só interrompíveis',
    noneInterruptible: 'Nenhuma magia interrompível identificada neste pull. Desmarque o filtro para ver todas.',
    none: 'Nenhuma magia conjurada por inimigos.',
    notInterrupted: '(não interrompida)',
    col: {
      spell: 'Magia',
      caster: 'Conjurador',
      started: 'Iniciadas',
      interrupted: 'Interrompidas',
      completed: 'Passaram',
      interrupters: 'Quem interrompeu'
    }
  },
  deaths: {
    none: 'Ninguém morreu.',
    introRun: 'Todas as mortes da run, em ordem, com o chefe (ou trash) em que aconteceram.',
    introPull: 'Em ordem de morte. A primeira morte costuma ser a que inicia o wipe.',
    clickHint: 'Clique numa linha para ver os últimos 10 s antes da morte.',
    noneDefensive: 'nenhum',
    beforeDeath: '{s} antes da morte',
    noRecap: 'Sem eventos registrados nos 10 s antes da morte.',
    col: {
      time: 'Tempo',
      where: 'Onde',
      player: 'Jogador',
      killingBlow: 'Golpe final',
      damage: 'Dano',
      overkill: 'Overkill',
      defensive: 'Defensivo (30 s antes)'
    },
    recap: { before: 'Antes', event: 'Evento', source: 'Origem', value: 'Valor', hp: 'Vida' }
  },
  mechanics: {
    intro:
      'Dano que a raide recebeu, por habilidade. Mecânicas que acertam **muitos jogadores** ou que **mataram alguém** costumam ser as evitáveis. Clique para ver quem foi atingido.',
    hideMelee: 'Ocultar corpo a corpo',
    none: 'Nenhum dano recebido registrado.',
    debuffs: 'Debuffs aplicados por inimigos',
    debuffsHint: 'Marcações e efeitos que os inimigos colocaram na raide (ex.: alvos de mecânica).',
    col: {
      ability: 'Habilidade',
      source: 'Origem',
      players: 'Jogadores',
      hits: 'Acertos',
      damage: 'Dano',
      deaths: 'Mortes',
      debuff: 'Debuff',
      applications: 'Aplicações',
      who: 'Quem'
    }
  },
  performance: {
    legacy:
      'Este registro foi salvo por uma versão anterior do app, sem dano e cura. Ele é recalculado quando o log correspondente é relido (ao abrir o app, se ainda for o log atual).',
    none: 'Nenhum dado de dano ou cura registrado.',
    note: 'Pets e guardiões contam para o dono; cura = efetiva (sem overheal) + escudos absorvidos.',
    overheal: 'Overheal',
    group: 'Grupo: {total} · {rate} {label}',
    nothing: 'Nada registrado.'
  },
  players: {
    none: 'Nenhum jogador registrado.',
    sumBoss: 'Somando {n} tentativas deste chefe.',
    sumRaid: 'Somando {n} pulls de chefe desta raide.',
    sumRun: 'Somando a run inteira (chefes e trash).',
    avoidableBoss:
      '**Acertos evitáveis** = dano de mecânicas, sem contar corpo a corpo nem o que acerta quase o grupo todo em toda tentativa. Ordenado por quem mais tomou.',
    avoidableRun:
      '**Acertos evitáveis** = dano de mecânicas, sem contar corpo a corpo (numa run inteira não dá para separar o dano inevitável). Ordenado por quem mais tomou.',
    raidWide: 'Considerado dano de grupo todo (fora da conta):',
    col: {
      pulls: 'Pulls',
      firstDeathHint: 'Vezes em que foi o primeiro a morrer',
      noDefensiveHint: 'Mortes sem defensivo nos 30 s anteriores',
      kicks: 'Kicks',
      avoidableHits: 'Acertos evitáveis',
      avoidableDamage: 'Dano evitável',
      topMechanics: 'Principais mecânicas'
    }
  },
  sequence: {
    none: 'Nenhum chefe puxado.',
    intro: 'Na ordem em que foram puxados. Pulls seguidos do mesmo chefe aparecem juntos. Clique num pull para abrir o detalhe em Chefes.',
    pulls: { one: '{n} pull', other: '{n} pulls' },
    killAt: 'kill na {n}ª',
    col: { time: 'Hora', attempt: 'Tentativa' }
  },
  prep: {
    empty:
      'Sem dados de preparação neste pull. Eles vêm do `COMBATANT_INFO`, que o WoW grava no início de cada encontro (pulls registrados a partir da versão 0.0.3, com o log avançado ligado).',
    noFlask: 'Sem flask',
    noFood: 'Sem comida',
    noRune: 'Sem runa',
    talentChanges: 'Trocaram talentos',
    avgIlvl: 'Item level médio',
    raidBuffs: 'Buffs de raide:',
    missingIn: 'faltando em {n}',
    changed: 'trocou',
    missing: 'sem',
    note: 'Consumíveis são reconhecidos pelo nome da aura (o log grava só o ID no início do pull; o nome vem de outros eventos e fica salvo entre sessões). Uma flask tomada antes de o log começar pode aparecer como ausente até o app ver o nome dela uma vez. O item level é o do item, sem a escala de timewalking ou de conteúdo antigo.',
    col: {
      spec: 'Especialização',
      ilvlHint: 'Item level médio do equipamento, como gravado no log',
      flask: 'Flask',
      food: 'Comida',
      rune: 'Runa',
      talents: 'Talentos',
      talentsHint: 'Talentos diferentes do pull anterior'
    }
  },
  compare: {
    with: 'Comparar a #{a} com',
    none: 'Ainda não há outra tentativa deste chefe para comparar.',
    divergedAhead: 'Até **{at}** as duas tentativas estavam parecidas. A partir daí a **{a}** ficou à frente: **{gap} pontos** a menos de vida no chefe que a {b}.',
    divergedBehind: 'Até **{at}** as duas tentativas estavam parecidas. A partir daí a **{a}** ficou para trás: **{gap} pontos** a mais de vida no chefe que a {b}.',
    together: 'As curvas de vida do chefe ficaram próximas o tempo todo: a diferença está nos detalhes abaixo.',
    noCurve: 'Uma das tentativas não tem a curva de vida do chefe (pull salvo por uma versão antiga).',
    dashed: 'Tentativa {b}',
    metric: 'Indicador',
    mechanic: 'Mecânica',
    player: 'Jogador',
    rows: {
      duration: 'Duração',
      bossHp: 'Vida do chefe no fim',
      deaths: 'Mortes',
      firstDeath: '1ª morte',
      lust: 'Lust',
      raidCds: 'CDs de raide',
      bres: 'B-res',
      missedInterrupts: 'Kicks perdidos',
      avoidableHits: 'Acertos evitáveis',
      damage: 'Dano total',
      healing: 'Cura total'
    },
    kill: 'Kill',
    noDeath: 'sem mortes',
    mechanicsTitle: 'Mecânicas que mais mudaram',
    playersTitle: 'Jogadores que mais mudaram',
    deathsShort: 'mortes',
    hitsShort: 'acertos',
    legend: 'Verde: a tentativa que foi melhor naquele ponto. Acertos contam só mecânicas evitáveis (sem corpo a corpo e sem dano na raide toda).'
  },
  notes: {
    label: 'Nota do pull',
    placeholder: 'Anotar este pull (ex.: estratégia B, tank trocou em 40%)…',
    saving: 'salvando…',
    has: 'Tem nota'
  },
  timeline: {
    bossHp: 'Vida do chefe',
    best: 'Melhor tentativa (#{n})',
    bestHp: 'Melhor tentativa (#{n}, {hp})',
    death: 'Morte',
    lust: 'Lust',
    raidcd: 'CD de raide',
    bres: 'B-res',
    nthDeath: '{n}ª morte: {name} ({ability})',
    hoverBest: '(melhor: {hp})',
    hoverOther: '({name}: {hp})'
  },
  run: {
    result: {
      inProgress: 'Em andamento',
      finished: 'Concluída',
      completed: 'Key concluída',
      failed: 'Key não concluída',
      outside: 'Fora da instância'
    },
    tabs: { sequenceRaid: 'Sequência de chefes', sequenceDungeon: 'Chefes' },
    empty: {
      dungeon:
        'Nenhuma run registrada ainda. Uma run começa ao entrar numa dungeon (ou no início da key) e termina ao sair dela ou ao concluir a key.',
      raid: 'Nenhuma raide registrada ainda. Uma noite de raide começa ao entrar na instância e termina ao sair dela (voltar em até 15 min continua a mesma).'
    },
    select: { dungeon: 'Selecione uma run à esquerda.', raid: 'Selecione uma raide à esquerda.' },
    killsInPulls: '{kills} em {pulls} pulls',
    bossesShort: '{k}/{n} chefes',
    rateNote: {
      dungeon: 'DPS/HPS pelo tempo em combate da run (sem contar deslocamento e pausas).',
      raid: 'DPS/HPS pelo tempo em combate da noite (sem contar deslocamento e pausas).'
    },
    tiles: {
      inCombat: 'Em combate',
      inCombatHint: '{pct}% do tempo; o resto é deslocamento/pausa',
      bossesKilled: 'Chefes mortos',
      bossesKilledHint: 'chefes diferentes mortos / puxados',
      pulls: 'Pulls',
      wipes: 'Wipes',
      trashPulls: 'Pulls de trash',
      bosses: 'Chefes',
      bossesHint: 'mortos / pulls de chefe'
    }
  }
}

/** Mesmo formato do pt-BR, com qualquer texto (en.ts e es.ts são conferidos contra isso). */
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }
export type Dict = Widen<typeof pt>
