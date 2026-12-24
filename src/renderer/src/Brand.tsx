import icon from '../../../resources/icons/icon.svg'

/** Ícone + nome do app (cabeçalho das janelas). */
export function Brand({ subtitle }: { subtitle?: string }) {
  return (
    <div className="brand">
      <img src={icon} alt="" width={32} height={32} />
      <div>
        <div className="brand-name">WoWverlay</div>
        {subtitle && <div className="brand-sub">{subtitle}</div>}
      </div>
    </div>
  )
}
