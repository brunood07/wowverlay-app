import { t, tMaybe } from './i18n'

export function difficultyName(id: number): string {
  return tMaybe(`difficulty.${id}`) ?? t('difficulty.other', { id })
}
