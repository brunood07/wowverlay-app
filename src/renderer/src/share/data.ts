// Compartilhamento: a lógica fica em shared (o envio automático ao Discord também usa, no processo principal).
import { loadShareData as load } from '../../../shared/export/shareData'
import type { ShareTarget } from '../../../shared/types'

export { applyShareOptions, shareText, type ShareData } from '../../../shared/export/shareData'
export const loadShareData = (target: ShareTarget) => load(target, window.api)
