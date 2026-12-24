import { describe, expect, it } from 'vitest'
import type { AppConfig, PullReport } from '../shared/types'
import type { AccountClient } from './accountClient'
import { pull } from '../shared/fixtures/samplePull'
import { clampContent, createDiscordPoster, shouldAutoPostPull } from './discordPost'

const auto = (over: Partial<AppConfig['discordAuto']> = {}): AppConfig['discordAuto'] => ({ enabled: true, pulls: 'all', runs: true, ...over })

describe('envio automático ao Discord', () => {
  it('regras de quando enviar um pull', () => {
    expect(shouldAutoPostPull(auto(), { result: 'wipe' })).toBe(true)
    expect(shouldAutoPostPull(auto({ pulls: 'kills' }), { result: 'wipe' })).toBe(false)
    expect(shouldAutoPostPull(auto({ pulls: 'kills' }), { result: 'kill' })).toBe(true)
    expect(shouldAutoPostPull(auto({ pulls: 'none' }), { result: 'kill' })).toBe(false)
    expect(shouldAutoPostPull(auto({ enabled: false }), { result: 'kill' })).toBe(false)
  })

  it('corta o texto no limite do Discord', () => {
    expect(clampContent('a'.repeat(2500))).toHaveLength(2000)
    expect(clampContent('curto')).toBe('curto')
  })

  function setup(paid: boolean, discordAuto = auto()) {
    const posts: { content: string; png?: Buffer }[] = []
    let release: () => void = () => {}
    const gate = new Promise<void>((r) => (release = r))
    const client = {
      isPaid: () => paid,
      postDiscord: async (content: string, png?: Buffer) => {
        await gate
        posts.push({ content, png })
        return { ok: true as const, value: null }
      }
    } as unknown as AccountClient
    const report = pull({ result: 'kill', encounterName: 'Chefe' }) as PullReport
    const statuses: string[] = []
    const poster = createDiscordPoster({
      source: { getPull: () => report, listPulls: () => [], getRun: () => null },
      client: () => client,
      config: () => ({ discordAuto, share: { hideNames: false, includePrep: true } }) as AppConfig,
      renderImage: async () => Buffer.from('png'),
      onStatus: (s) => statuses.push(`${s.label}:${s.ok}`)
    })
    return { poster, posts, release, report, statuses }
  }

  it('plano grátis não envia nada (nem manual)', async () => {
    const { poster, posts, release, report } = setup(false)
    release()
    poster.onPullComplete(report)
    expect(await poster.send({ kind: 'pull', id: 'p1' }, 'Chefe')).toEqual({ ok: false, error: 'pro_required' })
    expect(posts).toHaveLength(0)
  })

  it('Pro: envia em fila, um por vez, com texto e imagem', async () => {
    const { poster, posts, release, report, statuses } = setup(true)
    poster.onPullComplete(report)
    const second = poster.send({ kind: 'pull', id: 'p1' }, 'Chefe')
    await new Promise((r) => setTimeout(r, 10))
    expect(posts).toHaveLength(0) // o primeiro ainda está enviando
    release()
    expect(await second).toEqual({ ok: true, value: null })
    expect(posts).toHaveLength(2)
    expect(posts[0]!.png?.toString()).toBe('png')
    expect(posts[0]!.content.length).toBeGreaterThan(0)
    expect(statuses).toEqual(['Chefe:true', 'Chefe:true'])
    expect(poster.lastStatus()?.ok).toBe(true)
  })
})
