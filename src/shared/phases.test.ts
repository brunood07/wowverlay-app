import { describe, expect, it } from 'vitest'
import { detectIntermissions, phaseOf, phaseRange, phaseThresholds, summarizePhases } from './phases'

/** Curva de 1 em 1 s: cai `rate` por s, com paradas [início, fim] (s) */
function curve(totalS: number, rate: number, stops: [number, number][], gaps: [number, number][] = []): [number, number][] {
  const out: [number, number][] = []
  let hp = 100
  for (let s = 0; s <= totalS; s++) {
    const stopped = stops.some(([a, b]) => s > a && s <= b)
    if (s > 0 && !stopped) hp = Math.max(0, hp - rate)
    if (gaps.some(([a, b]) => s > a && s < b)) continue // sem eventos do chefe (fora de alcance)
    out.push([s * 1000, Math.round(hp * 10) / 10])
  }
  return out
}

describe('intermissões', () => {
  it('acha trechos em que a vida para (e ignora pausas curtas)', () => {
    // cai 0,5/s; para dos 70 aos 90 s (65%) e dos 160 aos 175 s (30%); pausa de 4 s aos 40 s
    const c = curve(240, 0.5, [[70, 90], [160, 175], [40, 44]])
    const ims = detectIntermissions(c, 240_000)
    // a parada começa ~1 s antes (a última queda de 0,5 ponto já entra na tolerância)
    expect(ims.map((i) => [i.startMs, i.endMs, i.hp])).toEqual([
      [69_000, 91_000, 67.5],
      [159_000, 176_000, 32.5]
    ])
  })

  it('luta normal e lenta (0,15%/s) não vira intermissão', () => {
    expect(detectIntermissions(curve(600, 0.15, []), 600_000)).toEqual([])
  })

  it('chefe fora de alcance (sem eventos) também é intermissão', () => {
    const c = curve(200, 0.5, [[60, 80]], [[60, 80]])
    expect(detectIntermissions(c, 200_000)).toHaveLength(1)
  })

  it('não conta o começo nem o fim da luta', () => {
    const c = curve(100, 0.5, [[0, 6], [88, 100]])
    expect(detectIntermissions(c, 100_000)).toEqual([])
  })
})

describe('fase do wipe', () => {
  const th = [65, 30]
  it('divisas pela tentativa que foi mais longe', () => {
    const kill = curve(260, 0.5, [[70, 90], [140, 160]])
    expect(phaseThresholds(kill, 260_000)).toEqual([65.5, 40.5])
  })

  it('classifica pela vida final, inclusive morrendo na intermissão', () => {
    expect(phaseOf(80, th)).toEqual({ phase: 1, inIntermission: false })
    expect(phaseOf(50, th)).toEqual({ phase: 2, inIntermission: false })
    expect(phaseOf(65.4, th)).toEqual({ phase: 1, inIntermission: true })
    expect(phaseOf(12, th)).toEqual({ phase: 3, inIntermission: false })
  })

  it('resume onde os wipes acontecem', () => {
    const s = summarizePhases([50, 48, 40, 80, 12, 55], th)!
    expect(s).toMatchObject({ phases: 3, wipes: [1, 4, 1], worst: 2, totalWipes: 6 })
    expect(summarizePhases([50], [])).toBeNull()
    expect(phaseRange(2, th)).toEqual([65, 30])
    expect(phaseRange(1, th)).toEqual([100, 65])
    expect(phaseRange(3, th)).toEqual([30, 0])
  })
})
