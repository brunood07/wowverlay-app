import type { Locale } from './i18n'

export interface WidgetPosition {
  x: number
  y: number
}

export const WIDGET_IDS = [
  'pullSummary',
  'fightEvents',
  'damage',
  'healing',
  'damageTaken',
  'interrupts',
  'dispels',
  'deaths',
  'mySpells'
] as const
export type WidgetId = (typeof WIDGET_IDS)[number]

export type Column = 'total' | 'perSecond' | 'percent' | 'crit'

export const FIGHT_EVENT_KINDS = ['pull', 'lust', 'bres', 'raidcd', 'death'] as const
export type FightEventKind = (typeof FIGHT_EVENT_KINDS)[number]

export interface WidgetConfig {
  enabled: boolean
  x: number
  y: number
  maxRows: number
  onlyMe: boolean
  columns: Record<Column, boolean>
  /** Usado pelo widget de eventos da luta */
  categories: Record<FightEventKind, boolean>
}

export type WidgetPatch = Partial<Omit<WidgetConfig, 'columns' | 'categories'>> & {
  columns?: Partial<Record<Column, boolean>>
  categories?: Partial<Record<FightEventKind, boolean>>
}

export interface Appearance {
  /** 0.7 – 1.5 */
  scale: number
  /** 0.3 – 1 */
  opacity: number
  /** Tema de cor: 'default' ou a classe do jogador (ver shared/themes.ts) */
  theme: string
}

export interface AppConfig {
  wowPath: string | null
  /** Idioma da interface; null até a primeira execução escolher pelo Windows */
  language: Locale | null
  /** Overlay visível. Desligado, o log continua sendo lido (relatórios seguem funcionando). */
  overlayEnabled: boolean
  /** Limpeza dos combat logs antigos (vão para a Lixeira) */
  logCleanup: LogCleanupConfig
  /** Opções de "Compartilhar" (texto e imagem para o Discord) */
  share: ShareConfig
  /** Pro: envio automático do resumo ao Discord */
  discordAuto: DiscordAutoConfig
  /** Avisos de novidade já fechados (ids) */
  seenNews: string[]
  appearance: Appearance
  widgets: Record<WidgetId, WidgetConfig>
}

export interface DiscordAutoConfig {
  enabled: boolean
  /** Pulls de chefe: todos (kills e wipes), só kills, ou nenhum */
  pulls: 'all' | 'kills' | 'none'
  /** Resumo da run ao fim da dungeon / noite */
  runs: boolean
}

export interface ConfigPatch {
  wowPath?: string | null
  language?: Locale
  overlayEnabled?: boolean
  logCleanup?: Partial<LogCleanupConfig>
  share?: Partial<ShareConfig>
  discordAuto?: Partial<DiscordAutoConfig>
  seenNews?: string[]
  appearance?: Partial<Appearance>
  widgets?: Partial<Record<WidgetId, WidgetPatch>>
}

export interface ShareConfig {
  /** Troca os nomes dos jogadores por função + número */
  hideNames: boolean
  /** Inclui quem estava sem flask/comida */
  includePrep: boolean
  /** Inclui a nota do raid leader no pull (se houver) */
  includeNote: boolean
}

/** O que compartilhar: um pull de chefe ou uma run (noite de raide / dungeon). */
export interface ShareTarget {
  kind: 'pull' | 'run'
  id: string
}

export interface ShareImageResult {
  ok: boolean
  /** Arquivo salvo (ação "save") */
  path?: string
  message?: string
}

export interface LogCleanupConfig {
  /** Limpa sozinho ao abrir o app */
  auto: boolean
  /** Idade mínima, em dias, dos arquivos levados à Lixeira */
  days: number
}

export interface LogsInfo {
  files: number
  totalBytes: number
  /** Arquivos que a limpeza com `days` levaria */
  oldFiles: number
  oldBytes: number
  days: number
}

export interface LogsCleanupResult {
  removed: number
  bytes: number
  failed: number
}

export interface LaunchAtLogin {
  /** Só no app instalado */
  available: boolean
  enabled: boolean
}

/** Conta WoWverlay (login com Discord). */
export interface AccountUser {
  id: string
  discordUsername: string
  displayName: string | null
  avatarUrl: string | null
  plan: string
  /** Plano vem de cortesia até esta data (ISO) */
  compUntil?: string | null
  /** A cortesia é o teste grátis automático do primeiro login */
  trial?: boolean
  /** Já assinou pelo Stripe: o portal do cliente está disponível */
  hasBilling?: boolean
  /** Assinatura em vigor: renova (ou termina, se cancelada) em renewsAt (ISO) */
  subscription?: AccountSubscription | null
}

export interface AccountSubscription {
  plan: string
  /** active, trialing ou past_due (cobrança falhou e o Stripe está tentando de novo) */
  status: string
  renewsAt: string | null
  cancelAtPeriodEnd: boolean
}

/** Sugestão ou relato de bug enviado pelo cartão das Configurações */
export interface FeedbackInput {
  /** request = pedido (reembolso, cancelamento, dados pessoais): exige contato */
  kind: 'bug' | 'idea' | 'request'
  message: string
  /** Como falar com a pessoa (Discord, e-mail…), opcional */
  contact?: string
  /** Mandar junto o diagnóstico do app (estado do leitor, addon, último erro) */
  includeDiagnostics?: boolean
}

/** Resultado de uma chamada à API (erro = código curto, traduzido na interface) */
export type ApiResult<T = null> = { ok: true; value: T } | { ok: false; error: string }

export interface DiscordWebhookInfo {
  configured: boolean
  name: string | null
}

/** Último envio ao Discord (automático ou manual) */
export interface DiscordPostStatus {
  at: number
  ok: boolean
  error?: string
  label: string
}

/** Preço oferecido pela API (centavos), lido do Stripe */
export interface PlanPrice {
  plan: 'pro' | 'guild'
  interval: 'month' | 'year'
  amount: number
  currency: string
}

export interface AccountState {
  /** false enquanto as contas não foram lançadas: o cartão nem aparece */
  enabled: boolean
  /** Preços disponíveis para assinar (vazio = só o botão genérico) */
  plans?: PlanPrice[]
  /** Dias de Pro grátis para quem entra pela primeira vez (0 = sem teste) */
  trialDays?: number
  status: 'signed-out' | 'signing-in' | 'signed-in'
  user?: AccountUser
  /** Código do último erro (cancelled, denied, timeout, network, server, session_expired) */
  error?: string
}

export interface AppState {
  overlayRunning: boolean
}

/** Atualização automática (releases do GitHub). */
export interface UpdateStatus {
  /** disabled: rodando no dev (sem app instalado) */
  state: 'disabled' | 'idle' | 'checking' | 'none' | 'downloading' | 'ready' | 'error'
  currentVersion: string
  /** Versão nova encontrada (downloading/ready) */
  version?: string
  /** Progresso do download, 0–100 */
  percent?: number
  message?: string
  checkedAt?: number
  /** Notas da release nova (HTML do GitHub), para mostrar antes de instalar */
  releaseNotes?: string
  releaseDate?: string
}

export interface AddonStatus {
  installed: boolean
  upToDate: boolean
  version: string | null
}

export interface WowValidation {
  ok: boolean
  retailDir: string | null
  logsDir: string | null
  latestLog: string | null
  message: string
  addon: AddonStatus | null
}

export interface AddonInstallResult {
  ok: boolean
  message: string
  status: AddonStatus
}

// ---------- Estatísticas de combate ----------

export interface ActorStats {
  guid: string
  name: string
  isMe: boolean
  damage: number
  /** Cura efetiva (sem overheal) + escudos absorvidos */
  healing: number
  overhealing: number
  damageTaken: number
  interrupts: number
  dispels: number
  deaths: number
}

export interface DeathRecord {
  guid: string
  name: string
  isMe: boolean
  /** ms desde o início do segmento */
  offsetMs: number
  ability: string
  source: string
  amount: number
}

/** Morte guardada no histórico da sessão (sobrevive à troca de combate). */
export interface SessionDeath extends DeathRecord {
  segmentName: string
  /** ms desde a morte, no tempo do log */
  agoMs: number
}

export interface SpellStats {
  key: string
  name: string
  damage: number
  hits: number
  crits: number
}

export interface FightEvent {
  kind: FightEventKind
  /** ms desde o início do segmento (negativo = pré-pull) */
  offsetMs: number
  name: string
  isMe: boolean
  /** Habilidade usada (nome vindo do log, no idioma do cliente) */
  ability: string
  /** Alvo, quando relevante (ex.: quem foi ressuscitado) */
  target?: string
}

export interface MeterSegment {
  name: string
  durationMs: number
  active: boolean
  isEncounter: boolean
  result: 'kill' | 'wipe' | null
}

export interface CombatSnapshot {
  segment: MeterSegment | null
  actors: ActorStats[]
  deaths: DeathRecord[]
  mySpells: SpellStats[]
  /** Linha do tempo: pull, lust, b-res, CDs de raide e mortes, em ordem */
  events: FightEvent[]
  /** Mortes recentes da sessão, mais recentes primeiro */
  recentDeaths: SessionDeath[]
}

// ---------- Análise de pulls (relatório para raid leader) ----------

export interface RecapEntry {
  /** ms antes da morte (negativo) */
  offsetMs: number
  kind: 'hit' | 'heal'
  ability: string
  source: string
  amount: number
  /** Vida do jogador após o evento, quando o log avançado informa */
  hpPct: number | null
}

export interface DefensiveUse {
  /** ms antes da morte (negativo) */
  offsetMs: number
  ability: string
}

/** Poção de cura ou pedra de vida usada antes da morte */
export interface ConsumableUse {
  /** ms antes da morte (negativo) */
  offsetMs: number
  kind: 'potion' | 'healthstone'
  ability: string
}

export interface PullDeath {
  order: number
  guid: string
  name: string
  /** ms desde o início do pull (ou da run) */
  offsetMs: number
  /** Onde morreu: nome do chefe ou "Trash" (análise de run) */
  context?: string
  ability: string
  source: string
  amount: number
  overkill: number
  recap: RecapEntry[]
  defensives: DefensiveUse[]
  /** Ausente em pulls salvos antes da 0.1.1 */
  consumables?: ConsumableUse[]
}

export interface MechanicPlayer {
  guid: string
  name: string
  hits: number
  damage: number
}

export interface MechanicStat {
  spellId: string
  ability: string
  source: string
  hits: number
  damage: number
  killingBlows: number
  players: MechanicPlayer[]
}

export interface DebuffStat {
  spellId: string
  ability: string
  source: string
  applications: number
  players: { guid: string; name: string; count: number }[]
  /** Campos abaixo ausentes em pulls salvos antes da 0.1.1 */
  /** Quantas aplicações foram dispelladas */
  dispelled?: number
  /** Tempo médio entre aplicar e dispellar (ms) */
  dispelMs?: number | null
  /** Foi dispellado ao menos uma vez na sessão (heurística de "dispellável") */
  dispellable?: boolean
  dispellers?: { guid: string; name: string; count: number }[]
}

export interface EnemyCastStat {
  spellId: string
  ability: string
  caster: string
  started: number
  interrupted: number
  completed: number
  /** Foi interrompida ao menos uma vez na sessão (heurística de "interrompível") */
  interruptible: boolean
  interrupters: { guid: string; name: string; count: number }[]
}

export interface PullSummary {
  id: string
  encounterId: number
  encounterName: string
  difficultyId: number
  groupSize: number
  attempt: number
  /** Timestamp do log (hora local tratada como UTC) */
  startedAt: number
  durationMs: number
  result: 'kill' | 'wipe' | 'inProgress'
  bossName: string | null
  bossHpPct: number | null
  deathCount: number
  firstDeath: { name: string; ability: string; offsetMs: number } | null
  topMechanic: { ability: string; players: number } | null
  /** Casts de magias interrompíveis que passaram */
  missedInterrupts: number
}

export interface PlayerPerformance {
  guid: string
  name: string
  /** Dano causado em inimigos (pets e guardiões contam para o dono) */
  damage: number
  /** Cura efetiva (sem overheal) + escudos absorvidos */
  healing: number
  overhealing: number
  damageTaken: number
}

/** Estatísticas acumuladas de um trecho de combate (pull de chefe ou run inteira). */
export interface StatsBlock {
  deaths: PullDeath[]
  mechanics: MechanicStat[]
  debuffs: DebuffStat[]
  casts: EnemyCastStat[]
  players: { guid: string; name: string }[]
  /** Ausente em pulls salvos por versões antigas do app */
  performance?: PlayerPerformance[]
}

/** Jogador no início do pull (COMBATANT_INFO). */
export interface Combatant {
  guid: string
  name: string
  specId: number
  /** Item level médio do equipamento (16 slots, arma de duas mãos conta 2x) */
  ilvl: number | null
  /** Talentos diferentes do pull anterior do mesmo jogador */
  talentsChanged: boolean
  /** Auras ativas no pull: [spellId, nome (null se o log ainda não mostrou)] */
  auras: [number, string | null][]
}

export interface TimelineMark {
  kind: 'lust' | 'raidcd' | 'bres'
  /** ms desde o início do pull */
  offsetMs: number
  name: string
  ability: string
  target?: string
}

export interface PullTimeline {
  /** Amostras da vida do chefe: [ms desde o início, % de vida] */
  bossHp: [number, number][]
  marks: TimelineMark[]
}

export interface PullReport extends PullSummary, StatsBlock {
  /** Ausentes em pulls salvos antes da 0.0.3 */
  combatants?: Combatant[]
  timeline?: PullTimeline
}

// ---------- Run de dungeon ----------

export type RunResult = 'inProgress' | 'finished' | 'completed' | 'failed'

export type RunKind = 'dungeon' | 'raid'

export interface RunSummary {
  id: string
  /** Ausente em runs salvas antes do modo raide: tratar como 'dungeon' */
  kind?: RunKind
  instanceId: number
  name: string
  difficultyId: number
  /** Nível da key (Mítica+), ou null */
  keyLevel: number | null
  startedAt: number
  durationMs: number
  result: RunResult
  bossesKilled: number
  bossPulls: number
  deathCount: number
  trashPulls: number
  /** Tempo somado em combate (segmentos com dano envolvendo o grupo) */
  combatMs: number
  /** Run em andamento, mas o grupo saiu da instância (pode voltar em até 15 min) */
  outside: boolean
}

export interface RunBoss {
  pullId: string
  name: string
  attempt: number
  result: PullSummary['result']
  durationMs: number
  /** Campos abaixo ausentes em runs salvas por versões antigas */
  encounterId?: number
  startedAt?: number
  bossHpPct?: number | null
  deathCount?: number
}

export interface RunReport extends RunSummary, StatsBlock {
  bosses: RunBoss[]
}

// ---------- Visão por jogador ----------

export interface PlayerAggregate {
  guid: string
  name: string
  /** Em quantos pulls/runs o jogador participou */
  pulls: number
  deaths: number
  firstDeaths: number
  deathsNoDefensive: number
  interrupts: number
  /** Acertos em mecânicas evitáveis (sem melee e sem dano na raide toda) */
  avoidableHits: number
  avoidableDamage: number
  topMechanics: { ability: string; hits: number }[]
}

export interface PlayerBreakdown {
  blocks: number
  players: PlayerAggregate[]
  /** Mecânicas descartadas como inevitáveis (acertam ≥80% do grupo em média) */
  raidWide: { ability: string; coveragePct: number }[]
}

export interface LogStatus {
  logsDir: string
  file: string | null
  lastLineAt: number | null
  error: string | null
  /** Atraso entre o timestamp da última linha e o momento em que ela foi lida (ms) */
  lagMs: number | null
  /** Última vez que o arquivo cresceu (epoch ms) — detecta /combatlog desligado */
  fileUpdatedAt: number | null
  /** 0–1 enquanto relê o histórico do log ao abrir; null quando já está ao vivo */
  replayProgress: number | null
}

export interface OverlayApi {
  getConfig(): Promise<AppConfig>
  updateConfig(patch: ConfigPatch): Promise<AppConfig>
  getState(): Promise<AppState>
  chooseWowFolder(): Promise<string | null>
  validateWowPath(path: string): Promise<WowValidation>
  startOverlay(path: string): Promise<WowValidation>
  installAddon(path: string): Promise<AddonInstallResult>
  listPulls(): Promise<PullSummary[]>
  getPull(id: string): Promise<PullReport | null>
  openReport(): Promise<void>
  onPullsChanged(cb: (pulls: PullSummary[]) => void): () => void
  /** Notas do raid leader por pull (id → texto), só neste PC */
  getNotes(): Promise<Record<string, string>>
  /** Grava a nota do pull (texto vazio apaga); devolve todas */
  setNote(pullId: string, text: string): Promise<Record<string, string>>
  onNotesChanged(cb: (notes: Record<string, string>) => void): () => void
  getBossBreakdown(encounterId: number, difficultyId: number): Promise<PlayerBreakdown>
  listRuns(): Promise<RunSummary[]>
  getRun(id: string): Promise<RunReport | null>
  onRunsChanged(cb: (runs: RunSummary[]) => void): () => void
  toggleEditMode(): Promise<void>
  onSnapshot(cb: (snapshot: CombatSnapshot) => void): () => void
  onLogStatus(cb: (status: LogStatus) => void): () => void
  onEditMode(cb: (enabled: boolean) => void): () => void
  onConfigChanged(cb: (config: AppConfig) => void): () => void
  getUpdateStatus(): Promise<UpdateStatus>
  checkForUpdates(): Promise<void>
  installUpdate(): Promise<void>
  onUpdateStatus(cb: (status: UpdateStatus) => void): () => void
  getLogsInfo(days: number): Promise<LogsInfo | null>
  cleanupLogs(days: number): Promise<LogsCleanupResult | null>
  getLaunchAtLogin(): Promise<LaunchAtLogin>
  setLaunchAtLogin(enabled: boolean): Promise<LaunchAtLogin>
  copyText(text: string): Promise<void>
  /** Gera a imagem do cartão e copia para a área de transferência ou salva em PNG */
  shareImage(target: ShareTarget, action: 'copy' | 'save'): Promise<ShareImageResult>
  /** Usado pela página do cartão: avisa que terminou de desenhar */
  cardReady(size: { width: number; height: number }): void
  /** Cor da área dos botões minimizar/maximizar/fechar (barra de título própria) */
  setTitleBarColors(colors: { color: string; symbolColor: string }): void
  /** Abre a seção do WoWverlay Pro no site */
  openPro(): Promise<void>
  /** Termos de uso ou Política de privacidade no site, no idioma do app */
  openLegal(page: 'terms' | 'privacy'): Promise<void>
  /** Exporta o pull/run como CSV ou JSON (Pro); erro 'cancelled' quando a pessoa fecha a janela de salvar */
  exportReport(target: ShareTarget, format: 'csv' | 'json'): Promise<ApiResult<{ path: string }>>
  /** Abre (ou traz para a frente) a janela de Configurações */
  openSettings(): Promise<void>
  /** Envia uma sugestão ou relato de bug (com ou sem conta) */
  sendFeedback(input: FeedbackInput): Promise<ApiResult>
  getAccount(): Promise<AccountState>
  signIn(): Promise<AccountState>
  cancelSignIn(): Promise<void>
  signOut(): Promise<AccountState>
  deleteAccount(): Promise<AccountState>
  onAccountChanged(cb: (state: AccountState) => void): () => void
  refreshAccount(): Promise<AccountState>
  openBilling(kind: 'checkout' | 'portal', plan?: 'pro' | 'guild', interval?: 'month' | 'year'): Promise<ApiResult>
  getDiscordWebhook(): Promise<ApiResult<DiscordWebhookInfo>>
  setDiscordWebhook(url: string): Promise<ApiResult<DiscordWebhookInfo>>
  removeDiscordWebhook(): Promise<ApiResult>
  testDiscord(): Promise<ApiResult>
  getDiscordStatus(): Promise<DiscordPostStatus | null>
  onDiscordStatus(cb: (status: DiscordPostStatus) => void): () => void
  shareToDiscord(target: ShareTarget): Promise<ApiResult>
}
