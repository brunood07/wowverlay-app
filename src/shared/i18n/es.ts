import type { Dict } from './pt'

export const es: Dict = {
  stored: {
    melee: 'Cuerpo a cuerpo',
    unknown: 'Desconocido',
    environment: 'Entorno',
    trash: 'Trash',
    encounter: 'Encuentro',
    combat: 'Combate',
    raid: 'Banda',
    falling: 'Caída',
    drowning: 'Ahogamiento',
    fatigue: 'Fatiga',
    fire: 'Fuego',
    lava: 'Lava',
    slime: 'Babosa'
  },
  verdict: {
    inProgress: 'Pull en curso ({time}).',
    killNoDeaths: 'Kill en {time} sin muertes.',
    killWithDeaths: { one: 'Kill en {time} con {n} muerte.', other: 'Kill en {time} con {n} muertes.' },
    reset: 'Wipe rápido a los {time}: probablemente un reset.',
    wipeBossHp: 'Wipe con {boss} al {hp} a los {time}.',
    wipeBoss: 'Wipe con {boss} a los {time}.',
    wipeHp: 'Wipe al {hp} a los {time}.',
    wipe: 'Wipe a los {time}.',
    bestSoFar: 'Mejor intento hasta ahora.',
    bestWas: 'El mejor intento (#{n}) llegó al {hp}.',
    collapse: 'El pull se vino abajo a los {time}: {n} muertes en {s} s.',
    collapseCause: 'El pull se vino abajo a los {time}: {n} muertes en {s} s, {k} de ellas por {ability}.',
    avoidable: 'mecánica evitable',
    noDefensive: 'sin defensivo',
    firstDeath: '1.ª muerte: {name} por {ability} a los {time}.',
    firstDeathDetails: '1.ª muerte: {name} por {ability} a los {time} ({details}).',
    killer: '{ability} mató a {n} jugadores.',
    noDefDeaths: '{n} de {total} muertes sin ningún defensivo en los 30 s anteriores.',
    avoidableHit: '{ability} alcanzó a {players} de {group} jugadores ({hits}).',
    hits: { one: '{n} golpe', other: '{n} golpes' },
    missedCasts: { one: '{n} lanzamiento interrumpible pasó', other: '{n} lanzamientos interrumpibles pasaron' },
    missed: '{missed}.',
    missedTop: '{missed} (más: {ability} ×{n}).',
    noLust: 'No se registró ningún lust en el pull.',
    noFlask: '{n} sin frasco ({names})',
    noFood: '{n} sin comida ({names})',
    prep: 'Preparación: {list}.',
    andMore: '{names} y {n} más'
  },
  widgets: {
    damage: { label: 'Daño infligido', description: 'Daño total y DPS de cada jugador del grupo.' },
    healing: { label: 'Sanación', description: 'Sanación efectiva (sin sobresanación) más escudos absorbidos.' },
    damageTaken: { label: 'Daño recibido', description: 'Cuánto daño recibió cada jugador de enemigos y del entorno.' },
    interrupts: { label: 'Interrupciones', description: 'Cuántos hechizos interrumpió cada jugador.' },
    dispels: { label: 'Disipaciones', description: 'Disipaciones y robos de hechizo de cada jugador.' },
    deaths: {
      label: 'Muertes',
      description: 'Muertes de la sesión (no desaparecen al cambiar de combate): quién, dónde, cuándo y qué lo mató.'
    },
    mySpells: {
      label: 'Mis habilidades',
      description: 'Daño por habilidad de tu personaje (incluidas mascotas), con % de crítico.'
    },
    pullSummary: {
      label: 'Resumen del pull',
      description:
        'Al final de cada pull de jefe: wipe/kill, % de vida del jefe comparado con el mejor intento y el "¿por qué hicimos wipe?" en hasta 3 frases (1.ª muerte, mecánica más letal, kicks perdidos). Detalles en el Informe de pulls.'
    },
    fightEvents: {
      label: 'Eventos del combate',
      description: 'Línea de tiempo: quién hizo el pull, Ansia de sangre/Heroísmo, resurrecciones en combate, CDs de banda y muertes.'
    }
  },
  events: {
    pull: { tag: 'Pull', option: 'Quién hizo el pull' },
    lust: { tag: 'Lust', option: 'Ansia de sangre / Heroísmo' },
    bres: { tag: 'B-res', option: 'Resurrección en combate' },
    raidcd: { tag: 'CD', option: 'CDs de banda' },
    death: { tag: 'Muerte', option: 'Muertes' }
  },
  columns: { total: 'Total', perSecond: 'Por segundo', percent: '% del total', crit: '% crítico' },
  classes: {
    deathknight: 'Caballero de la Muerte',
    demonhunter: 'Cazador de demonios',
    druid: 'Druida',
    evoker: 'Evocador',
    hunter: 'Cazador',
    mage: 'Mago',
    monk: 'Monje',
    paladin: 'Paladín',
    priest: 'Sacerdote',
    rogue: 'Pícaro',
    shaman: 'Chamán',
    warlock: 'Brujo',
    warrior: 'Guerrero'
  },
  specs: {
    '71': 'Armas',
    '72': 'Furia',
    '73': 'Protección',
    '65': 'Sagrado',
    '66': 'Protección',
    '70': 'Reprensión',
    '253': 'Dominio de bestias',
    '254': 'Puntería',
    '255': 'Supervivencia',
    '259': 'Asesinato',
    '260': 'Forajido',
    '261': 'Sutileza',
    '256': 'Disciplina',
    '257': 'Sagrado',
    '258': 'Sombra',
    '250': 'Sangre',
    '251': 'Escarcha',
    '252': 'Profano',
    '262': 'Elemental',
    '263': 'Mejora',
    '264': 'Restauración',
    '62': 'Arcano',
    '63': 'Fuego',
    '64': 'Escarcha',
    '265': 'Aflicción',
    '266': 'Demonología',
    '267': 'Destrucción',
    '268': 'Maestro cervecero',
    '269': 'Viajero del viento',
    '270': 'Tejedor de niebla',
    '102': 'Equilibrio',
    '103': 'Feral',
    '104': 'Guardián',
    '105': 'Restauración',
    '577': 'Devastación',
    '581': 'Venganza',
    '1480': 'Devorador',
    '1467': 'Devastación',
    '1468': 'Preservación',
    '1473': 'Aumento'
  },
  roles: { tank: 'Tanque', healer: 'Sanador', dps: 'Daño', alias: { tank: 'Tanque', healer: 'Sanador', dps: 'DPS', player: 'Jugador' } },
  buffs: {
    int: 'Intelecto Arcano',
    stam: 'Palabra de poder: entereza',
    ap: 'Grito de batalla',
    vers: 'Marca de lo Salvaje',
    skyfury: 'Furia celestial',
    bronze: 'Bendición del Bronce'
  },
  difficulty: {
    '1': 'Normal',
    '2': 'Heroico',
    '8': 'Mítica+',
    '14': 'Normal',
    '15': 'Heroico',
    '16': 'Mítico',
    '17': 'Buscador de bandas',
    '23': 'Mítico',
    '24': 'Paseo en el tiempo',
    '33': 'Paseo en el tiempo',
    other: 'Dificultad {id}'
  },
  discord: {
    footer: '-# Generado por WoWverlay · wowverlay.brunolabs.tech',
    kill: '✅ **Kill** en {time}',
    wipeHp: '❌ **Wipe al {hp}** a los {time}',
    wipe: '❌ **Wipe** a los {time}',
    inProgress: 'En curso ({time})',
    deaths: '**Muertes ({n}):**',
    prep: '**Preparación:** {list}',
    noFlask: 'sin frasco: {names}',
    noFood: 'sin comida: {names}',
    allPrepared: 'todos con frasco y comida ✅',
    raidNight: 'Noche de banda · {name}',
    kills: { one: '{n} kill', other: '{n} kills' },
    wipes: { one: '{n} wipe', other: '{n} wipes' },
    deathsCount: { one: '{n} muerte', other: '{n} muertes' },
    trashPulls: { one: '{n} pull de trash', other: '{n} pulls de trash' },
    bosses: 'Jefes',
    killAt: 'kill en el #{n}',
    best: 'mejor {hp}',
    duration: '{total} ({combat} en combate)',
    deathsWhere: '{boss} en jefes, {trash} en trash',
    weighed: 'Lo que más pesó',
    avoidable: '{ability}: {hits} en {players} jugadores',
    frequentFirst: '1.ª muerte más frecuente: {name} ({n} pulls)'
  },
  time: { now: 'ahora', secondsAgo: 'hace {n}s', minutesAgo: 'hace {n} min', hoursAgo: 'hace {n} h' },
  result: { kill: 'Kill', wipe: 'Wipe', inProgress: 'En curso' },
  titlebar: { settings: 'Configuración', report: 'Informe de pulls' },
  settings: {
    title: 'Configuración',
    subtitle: 'Los cambios se aplican al instante.',
    openReport: 'Informe de pulls',
    starting: 'Iniciando…',
    start: 'Iniciar overlay',
    applyFolder: 'Aplicar nueva carpeta',
    overlayOn: 'Overlay activo',
    overlayOff: 'Overlay oculto',
    overlayOnHint: 'Haz clic para ocultar el overlay. El log se sigue leyendo y los informes siguen funcionando.',
    overlayOffHint: 'Haz clic para mostrar el overlay en el juego.',
    tabs: { general: 'General', appearance: 'Apariencia', widgets: 'Widgets', updates: 'Actualizaciones' },
    folder: { title: 'Carpeta de World of Warcraft', none: 'Ninguna carpeta seleccionada', choose: 'Elegir…' },
    tips: {
      title: 'Cómo preparar el juego',
      windowed: 'Modo de pantalla **Ventana (pantalla completa)**: en pantalla completa exclusiva no aparece ningún overlay.',
      combatlog: 'Escribe `/combatlog` en el chat en cada sesión para grabar el log.',
      advanced: 'Activa **Registro de combate avanzado** en Opciones › Red (mejora la atribución de mascotas).',
      shortcuts:
        '[[Ctrl]]+[[Shift]]+[[O]] alterna el modo de edición para mover los widgets; [[Ctrl]]+[[Shift]]+[[H]] muestra u oculta el overlay.'
    },
    addon: {
      title: 'Addon: log automático',
      text: 'WoW desactiva `/combatlog` al volver a conectar, cambiar de personaje o hacer `/reload`. El addon **WoWverlay Logger** lo vuelve a activar al entrar en una mazmorra, banda o gesta, y mantiene el registro avanzado activo. En el juego: `/wol` muestra el estado, `/wol sempre` lo activa también en el mundo abierto.',
      notInstalled: 'No instalado',
      installed: 'Instalado (v{v})',
      outdated: 'Instalado (v{v}), hay una actualización',
      installing: 'Instalando…',
      install: 'Instalar addon',
      reinstall: 'Reinstalar',
      update: 'Actualizar addon'
    },
    diag: {
      title: 'Diagnóstico del log',
      error: 'error de lectura',
      ok: 'leyendo con normalidad',
      none: 'sin log',
      file: 'Archivo',
      noFile: 'ninguno (escribe /combatlog en el juego)',
      history: 'Historial',
      replaying: 'releyendo el log… {pct}%',
      lastRead: 'Última lectura',
      lag: 'Retraso de WoW',
      lastMeasure: '(última medición; sin actividad ahora)',
      errorLabel: 'Error',
      note: 'WoW escribe el combat log por bloques, así que parte del retraso viene del propio juego: suele ser mayor con poca acción (solo) y menor en grupo/banda.'
    },
    language: {
      title: 'Idioma',
      note: 'Los nombres de habilidades, jefes y jugadores aparecen como WoW los escribe en el log, en el idioma de tu juego.'
    },
    appearance: {
      title: 'Color y tamaño',
      color: 'Color de la app',
      colorHint: 'elige tu clase',
      size: 'Tamaño',
      opacity: 'Opacidad',
      note: 'El tamaño y la opacidad se aplican a los widgets del overlay; el color, a toda la app.'
    },
    widgets: {
      title: 'Widgets',
      visible: '({n} visibles)',
      reset: 'Restaurar posiciones',
      analysis: 'Análisis',
      analysisHint: 'lo que el juego no muestra',
      meters: 'Medidores',
      metersHint: 'el juego ya los tiene; útil si los quieres en el overlay',
      rows: 'Filas',
      onlyMe: 'Solo mi personaje'
    }
  },
  system: {
    title: 'Sistema',
    launchAtLogin: 'Iniciar con Windows',
    launchHint: 'abre directamente en la bandeja, ya leyendo el log',
    launchUnavailable: 'solo disponible en la app instalada',
    shortcutOverlay: '[[Ctrl]]+[[Shift]]+[[H]] muestra u oculta el overlay',
    shortcutEdit: '[[Ctrl]]+[[Shift]]+[[O]] activa el modo de edición para mover los widgets'
  },
  logs: {
    title: 'Logs de combate',
    files: { one: '{n} archivo', other: '{n} archivos' },
    text: 'WoW crea un archivo por sesión y nunca borra ninguno. El historial de la app no depende de ellos: los pulls y runs se guardan aparte. El log actual y los de las últimas 24 horas nunca se tocan.',
    olderThan: 'Más antiguos que',
    days: '{n} días',
    moving: 'Moviendo…',
    nothing: 'Nada que limpiar',
    move: 'Mover {n} a la Papelera ({size})',
    auto: 'Limpiar automáticamente al abrir la app',
    moved: { one: '{n} archivo se movió a la Papelera ({size}).', other: '{n} archivos se movieron a la Papelera ({size}).' },
    partial: '{removed} archivos se movieron a la Papelera; {failed} no se pudieron mover (en uso o sin permiso).'
  },
  updates: {
    title: 'Actualizaciones',
    installedVersion: 'versión instalada {v}',
    whatsNew: 'Novedades de la {v}',
    badgeReady: 'lista para instalar',
    badgeDownloading: 'descargando',
    badgeInstalled: 'instalada',
    noNotes: 'Esta versión no trae notas.',
    older: 'Versiones anteriores',
    checked: ' · comprobado {ago}',
    unknownError: 'error desconocido',
    restart: 'Reiniciar y actualizar',
    checking: 'Comprobando…',
    checkNow: 'Comprobar ahora',
    state: {
      disabled: 'La actualización automática solo funciona en la app instalada.',
      idle: 'Comprobación automática activa: al abrir la app y cada 4 horas.',
      checking: 'Buscando actualizaciones…',
      none: 'Tienes la versión más reciente{checked}.',
      downloading: 'Descargando la versión {v} ({pct}%)…',
      ready: 'Versión {v} descargada. Se instala al cerrar la app, o ahora con el botón.',
      error: 'No se pudo comprobar{checked}: {message}'
    }
  },
  overlay: {
    noDeaths: 'Ninguna muerte en esta sesión.',
    noEvents: 'Ningún evento en este combate.',
    waitingCombat: 'Esperando combate…',
    waitingDamage: 'Esperando tu daño…',
    nothingYet: 'Nada registrado en este combate.',
    pre: 'pre',
    count: 'Cant.',
    groupRate: 'Grupo: {value} {rate}',
    live: 'en vivo',
    victory: 'victoria',
    wipe: 'wipe',
    starting: 'Iniciando…',
    readError: 'Error al leer el log: {error}',
    noLog: 'No se encontró ningún combat log. Escribe /combatlog en el juego.',
    waitingPull: 'Esperando un pull de jefe…',
    pullInProgress: 'WoW escribe el log al terminar el combate: el resumen aparece cuando acabe el pull.',
    bossHpLeft: 'de vida del jefe',
    bestSoFar: 'mejor intento hasta ahora',
    best: 'mejor: {hp}',
    bossDefeated: 'Jefe derrotado',
    missedKicks: { one: '{n} kick perdido', other: '{n} kicks perdidos' },
    staleNoLog: 'No se encontró ningún combat log.',
    stale: 'El combat log no se actualiza desde hace {n} min.',
    staleHint:
      'Si estás jugando, escribe `/combatlog` (WoW lo desactiva al volver a conectar o hacer reload). El addon de la Configuración lo hace automáticamente.',
    editBanner: 'Modo edición: arrastra los widgets. [[Ctrl]]+[[Shift]]+[[O]] o',
    done: 'Listo'
  },
  common: { loading: 'Cargando…' },
  account: {
    title: 'Cuenta WoWverlay',
    signedOutText: 'Inicia sesión con Discord para prepararte para WoWverlay Pro. La app sigue funcionando sin cuenta, y solo leemos tu nombre y avatar de Discord.',
    signIn: 'Entrar con Discord',
    signingIn: 'Continúa en el navegador para entrar con Discord.',
    cancel: 'Cancelar',
    plan: { free: 'Gratis', pro: 'Pro', guild: 'Hermandad' },
    signOut: 'Salir',
    delete: 'Borrar cuenta',
    terms: 'Términos de uso',
    privacy: 'Política de privacidad',
    deleteConfirm: 'Borrar la cuenta elimina tus datos del servidor y cancela al momento la suscripción, si la tienes. El historial de pulls de este PC no se ve afectado.',
    deleteYes: 'Borrar definitivamente',
    keep: 'Mantener',
    freeHint: 'Plan gratis: toda la app, sin límites.',
    subscribePro: 'Suscribirse a Pro',
    subscribeGuild: 'Suscribirse a Hermandad',
    seePlans: 'Ver planes',
    compUntil: 'Cortesía hasta el {date}. ¡Disfrútala!',
    thanks: '¡Gracias por apoyar a WoWverlay!',
    renews: '{plan} · se renueva el {date}.',
    ends: '{plan} hasta el {date}. La renovación fue cancelada.',
    pastDue: 'El pago del {plan} no se procesó. Actualiza la tarjeta en Gestionar suscripción.',
    manage: 'Gestionar suscripción',
    errors: {
      denied: 'Inicio de sesión cancelado en Discord.',
      timeout: 'El inicio de sesión tardó demasiado. Inténtalo de nuevo.',
      network: 'No se pudo contactar con el servidor. Revisa tu conexión.',
      server: 'El servidor rechazó el inicio de sesión. Inténtalo de nuevo.',
      session_expired: 'Tu sesión expiró. Vuelve a entrar.',
      billing_cancel_failed: 'No se pudo cancelar la suscripción ahora, así que la cuenta no se borró. Inténtalo de nuevo en unos minutos.'
    },
    browser: {
      okTitle: '¡Listo, entraste!',
      okText: 'Puedes cerrar esta pestaña y volver a WoWverlay.',
      failTitle: 'No se pudo entrar',
      failText: 'Vuelve a WoWverlay e inténtalo de nuevo.'
    }
  },
  discordPost: {
    title: 'Resumen en Discord',
    locked: 'Envía el resumen de cada pull directo al canal de la hermandad, solo, al terminar el combate. Función del plan Pro.',
    howTo: 'En Discord: **Ajustes del servidor → Integraciones → Webhooks → Nuevo webhook**, elige el canal y haz clic en **Copiar URL de webhook**. Pégala aquí:',
    connect: 'Conectar',
    privacy: 'El enlace se guarda cifrado en el servidor de WoWverlay y no vuelve a este PC. Nunca se envían menciones como @everyone.',
    saved: 'Canal conectado.',
    connected: 'Conectado a **{name}**',
    test: 'Enviar prueba',
    testSent: 'Mensaje de prueba enviado. Revisa el canal.',
    remove: 'Desconectar',
    auto: 'Enviar automáticamente',
    autoHint: 'al terminar cada combate, con la app abierta',
    pulls: 'Pulls de jefe:',
    pullsAll: 'kills y wipes',
    pullsKills: 'solo kills',
    pullsNone: 'ninguno',
    runs: 'Resumen de la run al terminar la mazmorra',
    usesShare: 'Usa las mismas opciones de "Compartir" (ocultar nombres, preparación).',
    lastOk: 'Último envío: {label} a las {time}.',
    lastFail: 'No se pudo enviar {label} a las {time}: {error}',
    testMessage: '✅ ¡WoWverlay conectado! Los resúmenes de los pulls aparecerán aquí.'
  },
  apiErrors: {
    generic: 'Algo salió mal ({code}). Inténtalo de nuevo.',
    invalid_url: 'Eso no parece un enlace de webhook de Discord.',
    webhook_not_found: 'Discord no encontró ese webhook. Copia el enlace de nuevo.',
    pro_required: 'Función del plan Pro.',
    no_webhook: 'Conecta un canal de Discord primero.',
    webhook_gone: 'El webhook fue borrado en Discord. Conéctalo de nuevo.',
    rate_limited: 'Demasiados envíos en poco tiempo. Espera un poco.',
    discord_rate_limited: 'Discord pidió esperar un poco.',
    discord_error: 'Discord no aceptó el mensaje. Inténtalo de nuevo.',
    unavailable: 'Servicio no disponible en este momento.',
    billing_unavailable: 'Las suscripciones aún no están disponibles.',
    already_subscribed: 'Ya tienes este plan.',
    no_customer: 'No hay suscripción que gestionar.',
    network: 'No se pudo contactar con el servidor. Revisa tu conexión.',
    server: 'El servidor no respondió como se esperaba. Inténtalo de nuevo.',
    session_expired: 'Tu sesión expiró. Vuelve a entrar.',
    signed_out: 'Inicia sesión con Discord primero.',
    not_found: 'Informe no encontrado.',
    invalid_image: 'La imagen generada no es válida.',
    invalid_request: 'Solicitud no válida.',
    internal: 'No se pudo armar el resumen de este pull.'
  },
  pro: {
    title: 'WoWverlay Pro',
    badge: 'próximamente',
    text: 'Todo lo que existe hoy sigue siendo gratis. El Pro traerá historial en la nube, evolución entre semanas, resumen automático en Discord y herramientas para la hermandad.',
    button: 'Conocer y unirse a la lista'
  },
  charts: {
    progress: {
      aria: 'Vida del jefe al final de cada intento',
      title: 'Progreso en los intentos',
      sub: 'Vida del jefe al final de cada intento: cuanto más baja la barra, más cerca del kill. Haz clic en una barra para abrir el pull.',
      best: 'Mejor wipe',
      wipe: 'Wipe',
      kill: 'Kill'
    },
    night: {
      title: 'Progreso de la noche',
      sub: 'Cada pull en el orden de la noche, agrupado por jefe. Haz clic en una barra para abrir el pull en Jefes.'
    },
    run: { title: 'Jefes de la run', sub: 'Cada pull de jefe en el orden de la run. Haz clic en una barra para abrir el pull en Jefes.' },
    hp: { aria: 'Vida del jugador antes de morir', death: 'muerte', hit: 'Golpe', heal: 'Sanación' },
    heat: {
      title: 'Quién recibió qué',
      sub: 'Golpes de cada jugador en las mecánicas evitables con más golpes (sin cuerpo a cuerpo ni daño que alcanza a casi todo el grupo). Más oscuro = más golpes.'
    },
    causes: { title: 'Causas de muerte', sub: 'Golpe final de cada muerte, del más común al menos común.' },
    casts: { split: 'Interrumpidos × pasaron', hint: 'Gris = interrumpidos, rojo = pasaron; el % es la parte interrumpida' }
  },
  tray: {
    restartUpdate: 'Reiniciar y actualizar a la v{v}',
    showOverlay: 'Mostrar overlay (Ctrl+Shift+H)',
    finishEdit: 'Terminar edición (Ctrl+Shift+O)',
    moveWidgets: 'Mover widgets (Ctrl+Shift+O)',
    report: 'Informe de pulls…',
    settings: 'Configuración…',
    quit: 'Salir'
  },
  main: {
    chooseFolder: 'Selecciona la carpeta de World of Warcraft',
    notFound: 'Pull o run no encontrado.',
    saveImage: 'Guardar imagen',
    pngImage: 'Imagen PNG',
    emptyImage: 'La imagen salió vacía.',
    cardTimeout: 'La tarjeta tardó demasiado en estar lista.',
    updateReadyTitle: 'WoWverlay {v} listo',
    updateReadyText: 'La actualización se instala al cerrar la app, o ahora desde el menú de la bandeja.',
    noRetail: 'No se encontró la carpeta "_retail_". Selecciona la carpeta "World of Warcraft".',
    logFound: 'Combat log encontrado: {file}',
    noLogYet: 'Carpeta válida. Aún no hay combat log: escribe /combatlog en el juego.',
    addonInstalled: 'Addon instalado. En el juego, haz /reload (o vuelve a conectar) para cargarlo.',
    addonFailed: 'No se pudo instalar: {error}'
  },
  share: {
    button: 'Compartir',
    buttonHint: 'Copiar texto o imagen para pegar en Discord',
    close: 'Cerrar',
    hideNames: 'Ocultar nombres',
    hideNamesHint: 'los cambia por rol y número (Tanque 1, Sanador 2, DPS 3)',
    includePrep: 'Incluir preparación',
    includePrepHint: 'quién no tenía frasco o comida',
    copyImage: 'Copiar imagen',
    copyText: 'Copiar texto',
    savePng: 'Guardar PNG…',
    sendDiscord: 'Enviar a Discord',
    discordSent: 'Enviado a {name}.',
    generating: 'Generando…',
    image: 'Imagen',
    text: 'Texto',
    chars: '{n}/2000 caracteres',
    textCopied: 'Texto copiado. Pégalo en Discord con Ctrl+V.',
    imageCopied: 'Imagen copiada. Pégala en Discord con Ctrl+V.',
    imageSaved: 'Imagen guardada en {path}',
    imageError: 'No se pudo generar la imagen: {message}',
    andMore: 'y {n} más'
  },
  report: {
    modes: { bosses: 'Jefes', dungeons: 'Mazmorras', raids: 'Bandas' },
    today: 'Hoy',
    yesterday: 'Ayer',
    players: { one: '{n} jugador', other: '{n} jugadores' },
    tabs: {
      deaths: 'Muertes',
      performance: 'Daño y sanación',
      mechanics: 'Mecánicas',
      casts: 'Lanzamientos',
      prep: 'Preparación',
      players: 'Jugadores',
      attempts: 'Intentos'
    },
    col: {
      result: 'Resultado',
      bossHp: 'Vida del jefe',
      duration: 'Duración',
      deaths: 'Muertes',
      firstDeath: '1.ª muerte',
      missedKicks: 'Kicks perdidos'
    }
  },
  boss: {
    empty: 'Aún no hay pulls de jefe registrados. Los pulls aparecen aquí cuando termina el encuentro (WoW escribe el log al terminar el combate).',
    select: 'Selecciona un pull a la izquierda.',
    rateNote: 'DPS/HPS según la duración del pull.'
  },
  attempts: {
    attempts: 'Intentos',
    kills: 'Kills',
    bestWipe: 'Mejor wipe',
    avgDuration: 'Duración media',
    best: 'mejor',
    recurring: 'En **{n}** de {total} wipes la primera muerte fue por **{ability}**.'
  },
  casts: {
    intro:
      'Hechizos enemigos con tiempo de lanzamiento. El log no dice cuáles son interrumpibles; consideramos interrumpible el hechizo que alguien **ya interrumpió** en esta sesión. **Pasaron** = lanzados hasta el final.',
    onlyInterruptible: 'Solo interrumpibles',
    noneInterruptible: 'No se identificó ningún hechizo interrumpible en este pull. Desmarca el filtro para verlos todos.',
    none: 'Ningún hechizo lanzado por enemigos.',
    notInterrupted: '(nunca interrumpido)',
    col: {
      spell: 'Hechizo',
      caster: 'Lanzador',
      started: 'Iniciados',
      interrupted: 'Interrumpidos',
      completed: 'Pasaron',
      interrupters: 'Quién interrumpió'
    }
  },
  deaths: {
    none: 'Nadie murió.',
    introRun: 'Todas las muertes de la run, en orden, con el jefe (o trash) en que ocurrieron.',
    introPull: 'En orden de muerte. La primera muerte suele ser la que inicia el wipe.',
    clickHint: 'Haz clic en una fila para ver los últimos 10 s antes de la muerte.',
    noneDefensive: 'ninguno',
    beforeDeath: '{s} antes de la muerte',
    noRecap: 'No hay eventos registrados en los 10 s antes de la muerte.',
    col: {
      time: 'Tiempo',
      where: 'Dónde',
      player: 'Jugador',
      killingBlow: 'Golpe final',
      damage: 'Daño',
      overkill: 'Exceso',
      defensive: 'Defensivo (30 s antes)'
    },
    recap: { before: 'Antes', event: 'Evento', source: 'Origen', value: 'Valor', hp: 'Vida' }
  },
  mechanics: {
    intro:
      'Daño que recibió la banda, por habilidad. Las mecánicas que alcanzan a **muchos jugadores** o que **mataron a alguien** suelen ser las evitables. Haz clic para ver a quién alcanzaron.',
    hideMelee: 'Ocultar cuerpo a cuerpo',
    none: 'No hay daño recibido registrado.',
    debuffs: 'Perjuicios aplicados por enemigos',
    debuffsHint: 'Marcas y efectos que los enemigos pusieron en la banda (p. ej. objetivos de mecánica).',
    col: {
      ability: 'Habilidad',
      source: 'Origen',
      players: 'Jugadores',
      hits: 'Golpes',
      damage: 'Daño',
      deaths: 'Muertes',
      debuff: 'Perjuicio',
      applications: 'Aplicaciones',
      who: 'Quién'
    }
  },
  performance: {
    legacy:
      'Este registro lo guardó una versión anterior de la app, sin daño ni sanación. Se recalcula cuando se vuelve a leer el log correspondiente (al abrir la app, si sigue siendo el log actual).',
    none: 'No hay datos de daño ni sanación registrados.',
    note: 'Las mascotas y los guardianes cuentan para su dueño; sanación = efectiva (sin sobresanación) + escudos absorbidos.',
    overheal: 'Sobresanación',
    group: 'Grupo: {total} · {rate} {label}',
    nothing: 'Nada registrado.'
  },
  players: {
    none: 'No hay jugadores registrados.',
    sumBoss: 'Sumando {n} intentos de este jefe.',
    sumRaid: 'Sumando {n} pulls de jefe de esta banda.',
    sumRun: 'Sumando la run entera (jefes y trash).',
    avoidableBoss:
      '**Golpes evitables** = daño de mecánicas, sin contar cuerpo a cuerpo ni lo que alcanza a casi todo el grupo en cada intento. Ordenado por quién recibió más.',
    avoidableRun:
      '**Golpes evitables** = daño de mecánicas, sin contar cuerpo a cuerpo (en una run entera no se puede separar el daño inevitable). Ordenado por quién recibió más.',
    raidWide: 'Considerado daño a todo el grupo (fuera de la cuenta):',
    col: {
      pulls: 'Pulls',
      firstDeathHint: 'Veces que fue el primero en morir',
      noDefensiveHint: 'Muertes sin defensivo en los 30 s anteriores',
      kicks: 'Kicks',
      avoidableHits: 'Golpes evitables',
      avoidableDamage: 'Daño evitable',
      topMechanics: 'Mecánicas principales'
    }
  },
  sequence: {
    none: 'No se hizo pull a ningún jefe.',
    intro: 'En el orden en que se hizo pull. Los pulls seguidos al mismo jefe aparecen juntos. Haz clic en un pull para abrir el detalle en Jefes.',
    pulls: { one: '{n} pull', other: '{n} pulls' },
    killAt: 'kill en el {n}.º',
    col: { time: 'Hora', attempt: 'Intento' }
  },
  prep: {
    empty:
      'No hay datos de preparación en este pull. Vienen de `COMBATANT_INFO`, que WoW escribe al inicio de cada encuentro (pulls registrados a partir de la versión 0.0.3, con el registro avanzado activado).',
    noFlask: 'Sin frasco',
    noFood: 'Sin comida',
    noRune: 'Sin runa',
    talentChanges: 'Cambiaron talentos',
    avgIlvl: 'Nivel de objeto medio',
    raidBuffs: 'Beneficios de banda:',
    missingIn: 'faltan en {n}',
    changed: 'cambió',
    missing: 'sin',
    note: 'Los consumibles se reconocen por el nombre del aura (el log solo escribe el ID al inicio del pull; el nombre viene de otros eventos y se guarda entre sesiones). Un frasco tomado antes de que empezara el log puede aparecer como ausente hasta que la app vea su nombre una vez. El nivel de objeto es el del propio objeto, sin el escalado de Paseo en el tiempo o contenido antiguo.',
    col: {
      spec: 'Especialización',
      ilvlHint: 'Nivel de objeto medio del equipo, tal como se escribe en el log',
      flask: 'Frasco',
      food: 'Comida',
      rune: 'Runa',
      talents: 'Talentos',
      talentsHint: 'Talentos distintos a los del pull anterior'
    }
  },
  timeline: {
    bossHp: 'Vida del jefe',
    best: 'Mejor intento (#{n})',
    bestHp: 'Mejor intento (#{n}, {hp})',
    death: 'Muerte',
    lust: 'Lust',
    raidcd: 'CD de banda',
    bres: 'B-res',
    nthDeath: '{n}.ª muerte: {name} ({ability})',
    hoverBest: '(mejor: {hp})'
  },
  run: {
    result: {
      inProgress: 'En curso',
      finished: 'Terminada',
      completed: 'Llave completada',
      failed: 'Llave no completada',
      outside: 'Fuera de la instancia'
    },
    tabs: { sequenceRaid: 'Secuencia de jefes', sequenceDungeon: 'Jefes' },
    empty: {
      dungeon:
        'Aún no hay runs registradas. Una run empieza al entrar en una mazmorra (o al inicio de la llave) y termina al salir o al completar la llave.',
      raid: 'Aún no hay bandas registradas. Una noche de banda empieza al entrar en la instancia y termina al salir (volver en menos de 15 min continúa la misma).'
    },
    select: { dungeon: 'Selecciona una run a la izquierda.', raid: 'Selecciona una banda a la izquierda.' },
    killsInPulls: '{kills} en {pulls} pulls',
    bossesShort: '{k}/{n} jefes',
    rateNote: {
      dungeon: 'DPS/HPS según el tiempo en combate de la run (sin contar desplazamientos y pausas).',
      raid: 'DPS/HPS según el tiempo en combate de la noche (sin contar desplazamientos y pausas).'
    },
    tiles: {
      inCombat: 'En combate',
      inCombatHint: '{pct}% del tiempo; el resto es desplazamiento/pausa',
      bossesKilled: 'Jefes derrotados',
      bossesKilledHint: 'jefes distintos derrotados / con pull',
      pulls: 'Pulls',
      wipes: 'Wipes',
      trashPulls: 'Pulls de trash',
      bosses: 'Jefes',
      bossesHint: 'derrotados / pulls de jefe'
    }
  }
}
