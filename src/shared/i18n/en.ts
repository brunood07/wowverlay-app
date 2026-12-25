import type { Dict } from './pt'

export const en: Dict = {
  stored: {
    melee: 'Melee',
    unknown: 'Unknown',
    environment: 'Environment',
    trash: 'Trash',
    encounter: 'Encounter',
    combat: 'Combat',
    raid: 'Raid',
    falling: 'Falling',
    drowning: 'Drowning',
    fatigue: 'Fatigue',
    fire: 'Fire',
    lava: 'Lava',
    slime: 'Slime'
  },
  verdict: {
    inProgress: 'Pull in progress ({time}).',
    killNoDeaths: 'Kill at {time} with no deaths.',
    killWithDeaths: { one: 'Kill at {time} with {n} death.', other: 'Kill at {time} with {n} deaths.' },
    reset: 'Quick wipe at {time}: probably a reset.',
    wipeBossHp: 'Wipe on {boss} at {hp} after {time}.',
    wipeBoss: 'Wipe on {boss} after {time}.',
    wipeHp: 'Wipe at {hp} after {time}.',
    wipe: 'Wipe after {time}.',
    bestSoFar: 'Best attempt so far.',
    bestWas: 'The best attempt (#{n}) got to {hp}.',
    collapse: 'The pull fell apart at {time}: {n} deaths in {s} s.',
    collapseCause: 'The pull fell apart at {time}: {n} deaths in {s} s, {k} of them to {ability}.',
    avoidable: 'avoidable mechanic',
    noDefensive: 'no defensive',
    firstDeath: 'First death: {name} to {ability} at {time}.',
    firstDeathDetails: 'First death: {name} to {ability} at {time} ({details}).',
    killer: '{ability} killed {n} players.',
    noDefDeaths: '{n} of {total} deaths with no defensive in the previous 30 s.',
    avoidableHit: '{ability} hit {players} of {group} players ({hits}).',
    hits: { one: '{n} hit', other: '{n} hits' },
    missedCasts: { one: '{n} interruptible cast went through', other: '{n} interruptible casts went through' },
    missed: '{missed}.',
    missedTop: '{missed} (most: {ability} ×{n}).',
    noLust: 'No lust recorded in this pull.',
    noFlask: '{n} without flask ({names})',
    noFood: '{n} without food ({names})',
    prep: 'Preparation: {list}.',
    andMore: '{names} and {n} more'
  },
  widgets: {
    damage: { label: 'Damage done', description: 'Total damage and DPS for each group member.' },
    healing: { label: 'Healing', description: 'Effective healing (no overheal) plus absorbed shields.' },
    damageTaken: { label: 'Damage taken', description: 'How much damage each player took from enemies and the environment.' },
    interrupts: { label: 'Interrupts', description: 'How many spells each player interrupted.' },
    dispels: { label: 'Dispels', description: 'Dispels and spell steals for each player.' },
    deaths: {
      label: 'Deaths',
      description: 'Session deaths (kept between fights): who, where, when and what killed them.'
    },
    mySpells: {
      label: 'My abilities',
      description: 'Damage per ability for your character (including pets), with crit %.'
    },
    pullSummary: {
      label: 'Pull summary',
      description:
        'After each boss pull: wipe/kill, boss health compared to the best attempt and "why did we wipe?" in up to 3 sentences (first death, deadliest mechanic, missed kicks). Details in the Pull report.'
    },
    fightEvents: {
      label: 'Fight events',
      description: 'Timeline: who pulled, Bloodlust/Heroism, combat resurrections, raid cooldowns and deaths.'
    }
  },
  events: {
    pull: { tag: 'Pull', option: 'Who pulled' },
    lust: { tag: 'Lust', option: 'Bloodlust / Heroism' },
    bres: { tag: 'B-res', option: 'Combat resurrection' },
    raidcd: { tag: 'CD', option: 'Raid cooldowns' },
    death: { tag: 'Death', option: 'Deaths' }
  },
  columns: { total: 'Total', perSecond: 'Per second', percent: '% of total', crit: 'Crit %' },
  classes: {
    deathknight: 'Death Knight',
    demonhunter: 'Demon Hunter',
    druid: 'Druid',
    evoker: 'Evoker',
    hunter: 'Hunter',
    mage: 'Mage',
    monk: 'Monk',
    paladin: 'Paladin',
    priest: 'Priest',
    rogue: 'Rogue',
    shaman: 'Shaman',
    warlock: 'Warlock',
    warrior: 'Warrior'
  },
  specs: {
    '71': 'Arms',
    '72': 'Fury',
    '73': 'Protection',
    '65': 'Holy',
    '66': 'Protection',
    '70': 'Retribution',
    '253': 'Beast Mastery',
    '254': 'Marksmanship',
    '255': 'Survival',
    '259': 'Assassination',
    '260': 'Outlaw',
    '261': 'Subtlety',
    '256': 'Discipline',
    '257': 'Holy',
    '258': 'Shadow',
    '250': 'Blood',
    '251': 'Frost',
    '252': 'Unholy',
    '262': 'Elemental',
    '263': 'Enhancement',
    '264': 'Restoration',
    '62': 'Arcane',
    '63': 'Fire',
    '64': 'Frost',
    '265': 'Affliction',
    '266': 'Demonology',
    '267': 'Destruction',
    '268': 'Brewmaster',
    '269': 'Windwalker',
    '270': 'Mistweaver',
    '102': 'Balance',
    '103': 'Feral',
    '104': 'Guardian',
    '105': 'Restoration',
    '577': 'Havoc',
    '581': 'Vengeance',
    '1480': 'Devourer',
    '1467': 'Devastation',
    '1468': 'Preservation',
    '1473': 'Augmentation'
  },
  roles: { tank: 'Tank', healer: 'Healer', dps: 'Damage', alias: { tank: 'Tank', healer: 'Healer', dps: 'DPS', player: 'Player' } },
  buffs: {
    int: 'Arcane Intellect',
    stam: 'Power Word: Fortitude',
    ap: 'Battle Shout',
    vers: 'Mark of the Wild',
    skyfury: 'Skyfury',
    bronze: 'Blessing of the Bronze'
  },
  difficulty: {
    '1': 'Normal',
    '2': 'Heroic',
    '8': 'Mythic+',
    '14': 'Normal',
    '15': 'Heroic',
    '16': 'Mythic',
    '17': 'LFR',
    '23': 'Mythic',
    '24': 'Timewalking',
    '33': 'Timewalking',
    other: 'Difficulty {id}'
  },
  discord: {
    footer: '-# Generated by WoWverlay · wowverlay.brunolabs.tech',
    kill: '✅ **Kill** at {time}',
    wipeHp: '❌ **Wipe at {hp}** after {time}',
    wipe: '❌ **Wipe** after {time}',
    inProgress: 'In progress ({time})',
    deaths: '**Deaths ({n}):**',
    prep: '**Preparation:** {list}',
    noFlask: 'no flask: {names}',
    noFood: 'no food: {names}',
    allPrepared: 'everyone had flask and food ✅',
    raidNight: 'Raid night · {name}',
    kills: { one: '{n} kill', other: '{n} kills' },
    wipes: { one: '{n} wipe', other: '{n} wipes' },
    deathsCount: { one: '{n} death', other: '{n} deaths' },
    trashPulls: { one: '{n} trash pull', other: '{n} trash pulls' },
    bosses: 'Bosses',
    killAt: 'killed on #{n}',
    best: 'best {hp}',
    duration: '{total} ({combat} in combat)',
    deathsWhere: '{boss} on bosses, {trash} on trash',
    weighed: 'What hurt the most',
    avoidable: '{ability}: {hits} on {players} players',
    frequentFirst: 'Most frequent first death: {name} ({n} pulls)'
  },
  time: { now: 'now', secondsAgo: '{n}s ago', minutesAgo: '{n} min ago', hoursAgo: '{n} h ago' },
  result: { kill: 'Kill', wipe: 'Wipe', inProgress: 'In progress' },
  titlebar: { settings: 'Settings', report: 'Pull report' },
  settings: {
    title: 'Settings',
    subtitle: 'Changes apply immediately.',
    openReport: 'Pull report',
    starting: 'Starting…',
    start: 'Start overlay',
    applyFolder: 'Apply new folder',
    overlayOn: 'Overlay on',
    overlayOff: 'Overlay hidden',
    overlayOnHint: 'Click to hide the overlay. The log keeps being read and reports keep working.',
    overlayOffHint: 'Click to show the overlay in game.',
    tabs: { general: 'General', appearance: 'Appearance', widgets: 'Widgets', updates: 'Updates' },
    folder: { title: 'World of Warcraft folder', none: 'No folder selected', choose: 'Choose…' },
    tips: {
      title: 'How to set up the game',
      windowed: 'Display mode **Windowed (Fullscreen)**: no overlay shows up in exclusive fullscreen.',
      combatlog: 'Type `/combatlog` in chat every session to record the log.',
      advanced: 'Enable **Advanced Combat Logging** in Options › Network (improves pet attribution).',
      shortcuts:
        '[[Ctrl]]+[[Shift]]+[[O]] toggles edit mode to move widgets; [[Ctrl]]+[[Shift]]+[[H]] shows or hides the overlay.'
    },
    addon: {
      title: 'Addon: automatic logging',
      text: 'WoW turns `/combatlog` off when you relog, switch characters or `/reload`. The **WoWverlay Logger** addon turns it back on when you enter a dungeon, raid or scenario, and keeps advanced logging enabled. In game: `/wol` shows the status, `/wol sempre` also enables it in the open world.',
      notInstalled: 'Not installed',
      installed: 'Installed (v{v})',
      outdated: 'Installed (v{v}), update available',
      installing: 'Installing…',
      install: 'Install addon',
      reinstall: 'Reinstall',
      update: 'Update addon'
    },
    diag: {
      title: 'Log diagnostics',
      error: 'read error',
      ok: 'reading normally',
      none: 'no log',
      file: 'File',
      noFile: 'none (type /combatlog in game)',
      history: 'History',
      replaying: 'replaying the log… {pct}%',
      lastRead: 'Last read',
      lag: 'WoW delay',
      lastMeasure: '(last measurement; no activity now)',
      errorLabel: 'Error',
      note: 'WoW writes the combat log in batches, so part of the delay comes from the game itself: it is usually higher with little action (solo) and lower in groups/raids.'
    },
    language: {
      title: 'Language',
      note: 'Ability, boss and player names show up the way WoW writes them to the log, in your game client language.'
    },
    appearance: {
      title: 'Color and size',
      color: 'App color',
      colorHint: 'pick your class',
      size: 'Size',
      opacity: 'Opacity',
      note: 'Size and opacity apply to the overlay widgets; the color applies to the whole app.'
    },
    widgets: {
      title: 'Widgets',
      visible: '({n} visible)',
      reset: 'Reset positions',
      analysis: 'Analysis',
      analysisHint: "what the game doesn't show",
      meters: 'Meters',
      metersHint: 'the game already has them; useful if you want them on the overlay',
      rows: 'Rows',
      onlyMe: 'Only my character'
    }
  },
  system: {
    title: 'System',
    launchAtLogin: 'Start with Windows',
    launchHint: 'opens straight to the tray, already reading the log',
    launchUnavailable: 'only available in the installed app',
    shortcutOverlay: '[[Ctrl]]+[[Shift]]+[[H]] shows or hides the overlay',
    shortcutEdit: '[[Ctrl]]+[[Shift]]+[[O]] turns on edit mode to move the widgets'
  },
  logs: {
    title: 'Combat logs',
    files: { one: '{n} file', other: '{n} files' },
    text: "WoW creates one file per session and never deletes any. The app's history doesn't depend on them: pulls and runs are saved separately. The current log and those from the last 24 hours are never touched.",
    olderThan: 'Older than',
    days: '{n} days',
    moving: 'Moving…',
    nothing: 'Nothing to clean',
    move: 'Move {n} to the Recycle Bin ({size})',
    auto: 'Clean automatically when the app starts',
    moved: { one: '{n} file went to the Recycle Bin ({size}).', other: '{n} files went to the Recycle Bin ({size}).' },
    partial: '{removed} files went to the Recycle Bin; {failed} could not be moved (in use or no permission).'
  },
  updates: {
    title: 'Updates',
    installedVersion: 'installed version {v}',
    whatsNew: "What's new in {v}",
    badgeReady: 'ready to install',
    badgeDownloading: 'downloading',
    badgeInstalled: 'installed',
    noNotes: 'This version has no notes.',
    older: 'Previous versions',
    checked: ' · checked {ago}',
    unknownError: 'unknown error',
    restart: 'Restart and update',
    checking: 'Checking…',
    checkNow: 'Check now',
    state: {
      disabled: 'Automatic updates only work in the installed app.',
      idle: 'Automatic checks on: when the app starts and every 4 hours.',
      checking: 'Looking for updates…',
      none: "You're on the latest version{checked}.",
      downloading: 'Downloading version {v} ({pct}%)…',
      ready: 'Version {v} downloaded. It installs when you close the app, or now with the button.',
      error: 'Could not check{checked}: {message}'
    }
  },
  overlay: {
    noDeaths: 'No deaths this session.',
    noEvents: 'No events in this fight.',
    waitingCombat: 'Waiting for combat…',
    waitingDamage: 'Waiting for your damage…',
    nothingYet: 'Nothing recorded in this fight.',
    pre: 'pre',
    count: 'Count',
    groupRate: 'Group: {value} {rate}',
    live: 'live',
    victory: 'victory',
    wipe: 'wipe',
    starting: 'Starting…',
    readError: 'Error reading the log: {error}',
    noLog: 'No combat log found. Type /combatlog in game.',
    waitingPull: 'Waiting for a boss pull…',
    pullInProgress: 'WoW writes the log when combat ends: the summary shows up when the pull is over.',
    bossHpLeft: 'boss health left',
    bestSoFar: 'best attempt so far',
    best: 'best: {hp}',
    bossDefeated: 'Boss defeated',
    missedKicks: { one: '{n} missed kick', other: '{n} missed kicks' },
    staleNoLog: 'No combat log found.',
    stale: "The combat log hasn't been updated for {n} min.",
    staleHint:
      'If you are playing, type `/combatlog` (WoW turns it off on relog/reload). The addon in Settings does this automatically.',
    editBanner: 'Edit mode: drag the widgets. [[Ctrl]]+[[Shift]]+[[O]] or',
    done: 'Done'
  },
  common: { loading: 'Loading…' },
  account: {
    title: 'WoWverlay account',
    signedOutText: 'Sign in with Discord to get ready for WoWverlay Pro. The app keeps working without an account, and we only read your Discord name and avatar.',
    signIn: 'Sign in with Discord',
    signingIn: 'Continue in your browser to sign in with Discord.',
    cancel: 'Cancel',
    plan: { free: 'Free', pro: 'Pro', guild: 'Guild' },
    signOut: 'Sign out',
    delete: 'Delete account',
    terms: 'Terms of use',
    privacy: 'Privacy policy',
    deleteConfirm: 'Deleting the account removes your data from the server and cancels your subscription right away, if you have one. The pull history on this PC is not affected.',
    deleteYes: 'Delete for good',
    keep: 'Keep',
    freeHint: 'Free plan: the whole app, no limits.',
    subscribePro: 'Get Pro',
    subscribeGuild: 'Get Guild',
    seePlans: 'See plans',
    compUntil: 'Complimentary plan until {date}. Enjoy!',
    thanks: 'Thanks for supporting WoWverlay!',
    renews: '{plan} · renews on {date}.',
    ends: '{plan} until {date}. Renewal was cancelled.',
    pastDue: 'The {plan} payment did not go through. Update your card in Manage subscription.',
    manage: 'Manage subscription',
    errors: {
      denied: 'Sign-in was cancelled on Discord.',
      timeout: 'Sign-in took too long. Try again.',
      network: 'Could not reach the server. Check your internet connection.',
      server: 'The server rejected the sign-in. Try again.',
      session_expired: 'Your session expired. Sign in again.',
      billing_cancel_failed: 'The subscription could not be cancelled right now, so the account was not deleted. Try again in a few minutes.'
    },
    browser: {
      okTitle: "You're signed in!",
      okText: 'You can close this tab and go back to WoWverlay.',
      failTitle: 'Could not sign in',
      failText: 'Go back to WoWverlay and try again.'
    }
  },
  discordPost: {
    title: 'Discord summary',
    locked: 'Post every pull summary straight to your guild channel, automatically, when the fight ends. A Pro feature.',
    howTo: 'In Discord: **Server Settings → Integrations → Webhooks → New Webhook**, pick the channel and click **Copy Webhook URL**. Paste it here:',
    connect: 'Connect',
    privacy: "The link is stored encrypted on WoWverlay's server and never comes back to this PC. Mentions like @everyone are never sent.",
    saved: 'Channel connected.',
    connected: 'Connected to **{name}**',
    test: 'Send test',
    testSent: 'Test message sent. Check the channel.',
    remove: 'Disconnect',
    auto: 'Send automatically',
    autoHint: 'when each fight ends, with the app open',
    pulls: 'Boss pulls:',
    pullsAll: 'kills and wipes',
    pullsKills: 'kills only',
    pullsNone: 'none',
    runs: 'Run summary when the dungeon ends',
    usesShare: 'Uses the same options as "Share" (hide names, preparation).',
    lastOk: 'Last sent: {label} at {time}.',
    lastFail: 'Failed to send {label} at {time}: {error}',
    testMessage: '✅ WoWverlay connected! Pull summaries will show up here.'
  },
  apiErrors: {
    generic: 'Something went wrong ({code}). Try again.',
    invalid_url: "That doesn't look like a Discord webhook link.",
    webhook_not_found: "Discord couldn't find that webhook. Copy the link again.",
    pro_required: 'A Pro feature.',
    no_webhook: 'Connect a Discord channel first.',
    webhook_gone: 'The webhook was deleted in Discord. Connect again.',
    rate_limited: 'Too many posts in a short time. Wait a bit.',
    discord_rate_limited: 'Discord asked us to wait a bit.',
    discord_error: "Discord didn't accept the message. Try again.",
    unavailable: 'Service unavailable right now.',
    billing_unavailable: 'Subscriptions are not available yet.',
    already_subscribed: 'You already have this plan.',
    no_customer: 'There is no subscription to manage.',
    network: 'Could not reach the server. Check your internet connection.',
    server: "The server didn't respond as expected. Try again.",
    session_expired: 'Your session expired. Sign in again.',
    signed_out: 'Sign in with Discord first.',
    not_found: 'Report not found.',
    invalid_image: 'The generated image is invalid.',
    invalid_request: 'Invalid request.',
    internal: 'Could not build the summary for this pull.'
  },
  pro: {
    title: 'WoWverlay Pro',
    badge: 'coming soon',
    text: 'Everything that exists today stays free. Pro will bring cloud history, progress across weeks, automatic Discord summaries and guild tools.',
    button: 'Learn more and join the list'
  },
  charts: {
    progress: {
      aria: 'Boss health at the end of each attempt',
      title: 'Progress across attempts',
      sub: 'Boss health at the end of each attempt: the lower the bar, the closer to the kill. Click a bar to open the pull.',
      best: 'Best wipe',
      wipe: 'Wipe',
      kill: 'Kill'
    },
    night: {
      title: 'Progress over the night',
      sub: 'Every pull in night order, grouped by boss. Click a bar to open the pull in Bosses.'
    },
    run: { title: 'Bosses in the run', sub: 'Every boss pull in run order. Click a bar to open the pull in Bosses.' },
    hp: { aria: 'Player health before death', death: 'death', hit: 'Hit', heal: 'Heal' },
    heat: {
      title: 'Who took what',
      sub: 'Hits per player on the avoidable mechanics with the most hits (no melee or damage that hits almost the whole group). Darker = more hits.'
    },
    causes: { title: 'Causes of death', sub: 'Killing blow of each death, from most to least common.' },
    casts: { split: 'Interrupted × went through', hint: 'Gray = interrupted, red = went through; the % is the interrupted share' }
  },
  tray: {
    restartUpdate: 'Restart and update to v{v}',
    showOverlay: 'Show overlay (Ctrl+Shift+H)',
    finishEdit: 'Finish editing (Ctrl+Shift+O)',
    moveWidgets: 'Move widgets (Ctrl+Shift+O)',
    report: 'Pull report…',
    settings: 'Settings…',
    quit: 'Quit'
  },
  main: {
    chooseFolder: 'Select the World of Warcraft folder',
    notFound: 'Pull or run not found.',
    saveImage: 'Save image',
    pngImage: 'PNG image',
    emptyImage: 'The image came out empty.',
    cardTimeout: 'The card took too long to render.',
    updateReadyTitle: 'WoWverlay {v} ready',
    updateReadyText: 'The update installs when you close the app, or now from the tray menu.',
    noRetail: '"_retail_" folder not found. Select the "World of Warcraft" folder.',
    logFound: 'Combat log found: {file}',
    noLogYet: 'Valid folder. No combat log yet: type /combatlog in game.',
    addonInstalled: 'Addon installed. In game, /reload (or relog) to load it.',
    addonFailed: 'Could not install: {error}'
  },
  share: {
    button: 'Share',
    buttonHint: 'Copy text or image to paste in Discord',
    close: 'Close',
    hideNames: 'Hide names',
    hideNamesHint: 'replaces them with role and number (Tank 1, Healer 2, DPS 3)',
    includePrep: 'Include preparation',
    includePrepHint: 'who had no flask or food',
    copyImage: 'Copy image',
    copyText: 'Copy text',
    savePng: 'Save PNG…',
    sendDiscord: 'Send to Discord',
    discordSent: 'Sent to {name}.',
    generating: 'Generating…',
    image: 'Image',
    text: 'Text',
    chars: '{n}/2000 characters',
    textCopied: 'Text copied. Paste it in Discord with Ctrl+V.',
    imageCopied: 'Image copied. Paste it in Discord with Ctrl+V.',
    imageSaved: 'Image saved to {path}',
    imageError: 'Could not generate the image: {message}',
    andMore: 'and {n} more'
  },
  report: {
    modes: { bosses: 'Bosses', dungeons: 'Dungeons', raids: 'Raids' },
    today: 'Today',
    yesterday: 'Yesterday',
    players: { one: '{n} player', other: '{n} players' },
    tabs: {
      deaths: 'Deaths',
      performance: 'Damage & healing',
      mechanics: 'Mechanics',
      casts: 'Casts',
      prep: 'Preparation',
      players: 'Players',
      attempts: 'Attempts'
    },
    col: {
      result: 'Result',
      bossHp: 'Boss health',
      duration: 'Duration',
      deaths: 'Deaths',
      firstDeath: 'First death',
      missedKicks: 'Missed kicks'
    }
  },
  boss: {
    empty: 'No boss pulls recorded yet. Pulls show up here when the encounter ends (WoW writes the log when combat ends).',
    select: 'Select a pull on the left.',
    rateNote: 'DPS/HPS over the pull duration.'
  },
  attempts: {
    attempts: 'Attempts',
    kills: 'Kills',
    bestWipe: 'Best wipe',
    avgDuration: 'Average duration',
    best: 'best',
    recurring: 'In **{n}** of {total} wipes the first death was to **{ability}**.'
  },
  casts: {
    intro:
      "Enemy spells with a cast time. The log doesn't say which ones are interruptible; we count a spell as interruptible if someone **has already interrupted it** this session. **Went through** = cast to completion.",
    onlyInterruptible: 'Interruptible only',
    noneInterruptible: 'No interruptible spells identified in this pull. Uncheck the filter to see all of them.',
    none: 'No spells cast by enemies.',
    notInterrupted: '(never interrupted)',
    col: {
      spell: 'Spell',
      caster: 'Caster',
      started: 'Started',
      interrupted: 'Interrupted',
      completed: 'Went through',
      interrupters: 'Interrupted by'
    }
  },
  deaths: {
    none: 'Nobody died.',
    introRun: 'Every death in the run, in order, with the boss (or trash) where it happened.',
    introPull: 'In order of death. The first death is usually what starts the wipe.',
    clickHint: 'Click a row to see the last 10 s before the death.',
    noneDefensive: 'none',
    beforeDeath: '{s} before death',
    noRecap: 'No events recorded in the 10 s before the death.',
    col: {
      time: 'Time',
      where: 'Where',
      player: 'Player',
      killingBlow: 'Killing blow',
      damage: 'Damage',
      overkill: 'Overkill',
      defensive: 'Defensive (30 s before)'
    },
    recap: { before: 'Before', event: 'Event', source: 'Source', value: 'Amount', hp: 'Health' }
  },
  mechanics: {
    intro:
      'Damage the raid took, per ability. Mechanics that hit **many players** or that **killed someone** are usually the avoidable ones. Click to see who got hit.',
    hideMelee: 'Hide melee',
    none: 'No damage taken recorded.',
    debuffs: 'Debuffs applied by enemies',
    debuffsHint: 'Marks and effects enemies put on the raid (e.g. mechanic targets).',
    col: {
      ability: 'Ability',
      source: 'Source',
      players: 'Players',
      hits: 'Hits',
      damage: 'Damage',
      deaths: 'Deaths',
      debuff: 'Debuff',
      applications: 'Applications',
      who: 'Who'
    }
  },
  performance: {
    legacy:
      'This record was saved by an older version of the app, without damage and healing. It is recalculated when the matching log is read again (on app start, if it is still the current log).',
    none: 'No damage or healing data recorded.',
    note: 'Pets and guardians count for their owner; healing = effective (no overheal) + absorbed shields.',
    overheal: 'Overheal',
    group: 'Group: {total} · {rate} {label}',
    nothing: 'Nothing recorded.'
  },
  players: {
    none: 'No players recorded.',
    sumBoss: 'Adding up {n} attempts on this boss.',
    sumRaid: 'Adding up {n} boss pulls from this raid.',
    sumRun: 'Adding up the whole run (bosses and trash).',
    avoidableBoss:
      '**Avoidable hits** = mechanic damage, not counting melee or what hits almost the whole group on every attempt. Sorted by who took the most.',
    avoidableRun:
      "**Avoidable hits** = mechanic damage, not counting melee (over a whole run, unavoidable damage can't be separated). Sorted by who took the most.",
    raidWide: 'Counted as group-wide damage (left out):',
    col: {
      pulls: 'Pulls',
      firstDeathHint: 'Times they were the first to die',
      noDefensiveHint: 'Deaths with no defensive in the previous 30 s',
      kicks: 'Kicks',
      avoidableHits: 'Avoidable hits',
      avoidableDamage: 'Avoidable damage',
      topMechanics: 'Top mechanics'
    }
  },
  sequence: {
    none: 'No bosses pulled.',
    intro: 'In the order they were pulled. Back-to-back pulls on the same boss are grouped. Click a pull to open its details in Bosses.',
    pulls: { one: '{n} pull', other: '{n} pulls' },
    killAt: 'killed on pull {n}',
    col: { time: 'Time', attempt: 'Attempt' }
  },
  prep: {
    empty:
      'No preparation data for this pull. It comes from `COMBATANT_INFO`, which WoW writes at the start of each encounter (pulls recorded from version 0.0.3 on, with advanced logging enabled).',
    noFlask: 'No flask',
    noFood: 'No food',
    noRune: 'No rune',
    talentChanges: 'Changed talents',
    avgIlvl: 'Average item level',
    raidBuffs: 'Raid buffs:',
    missingIn: 'missing on {n}',
    changed: 'changed',
    missing: 'none',
    note: "Consumables are recognized by the aura name (the log only writes the ID at the start of the pull; the name comes from other events and is saved between sessions). A flask used before the log started may show as missing until the app sees its name once. The item level is the item's own, without timewalking or legacy content scaling.",
    col: {
      spec: 'Specialization',
      ilvlHint: 'Average equipped item level, as written to the log',
      flask: 'Flask',
      food: 'Food',
      rune: 'Rune',
      talents: 'Talents',
      talentsHint: 'Different talents from the previous pull'
    }
  },
  timeline: {
    bossHp: 'Boss health',
    best: 'Best attempt (#{n})',
    bestHp: 'Best attempt (#{n}, {hp})',
    death: 'Death',
    lust: 'Lust',
    raidcd: 'Raid CD',
    bres: 'B-res',
    nthDeath: 'Death #{n}: {name} ({ability})',
    hoverBest: '(best: {hp})'
  },
  run: {
    result: {
      inProgress: 'In progress',
      finished: 'Finished',
      completed: 'Key completed',
      failed: 'Key not completed',
      outside: 'Outside the instance'
    },
    tabs: { sequenceRaid: 'Boss sequence', sequenceDungeon: 'Bosses' },
    empty: {
      dungeon:
        'No runs recorded yet. A run starts when you enter a dungeon (or when the key starts) and ends when you leave or complete the key.',
      raid: 'No raids recorded yet. A raid night starts when you enter the instance and ends when you leave (coming back within 15 min keeps the same one).'
    },
    select: { dungeon: 'Select a run on the left.', raid: 'Select a raid on the left.' },
    killsInPulls: '{kills} in {pulls} pulls',
    bossesShort: '{k}/{n} bosses',
    rateNote: {
      dungeon: 'DPS/HPS over the time in combat during the run (not counting travel and breaks).',
      raid: 'DPS/HPS over the time in combat during the night (not counting travel and breaks).'
    },
    tiles: {
      inCombat: 'In combat',
      inCombatHint: '{pct}% of the time; the rest is travel/breaks',
      bossesKilled: 'Bosses killed',
      bossesKilledHint: 'different bosses killed / pulled',
      pulls: 'Pulls',
      wipes: 'Wipes',
      trashPulls: 'Trash pulls',
      bosses: 'Bosses',
      bossesHint: 'killed / boss pulls'
    }
  }
}
