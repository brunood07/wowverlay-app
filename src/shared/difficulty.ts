const DIFFICULTY: Record<number, string> = {
  1: 'Normal',
  2: 'Heroico',
  8: 'Mítica+',
  14: 'Normal',
  15: 'Heroico',
  16: 'Mítico',
  17: 'LFR',
  23: 'Mítico',
  24: 'Timewalking',
  33: 'Timewalking'
}

export function difficultyName(id: number): string {
  return DIFFICULTY[id] ?? `Dificuldade ${id}`
}
