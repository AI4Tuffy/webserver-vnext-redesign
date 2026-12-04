// 图版使用印刷油墨。界面状态和控件配色仍由各自的主题令牌负责。
export const press = {
  ink: 'var(--yn-art-ink)',
  paper: 'var(--yn-art-schematic-paper)',
  amber: 'var(--yn-art-plate-amber)',
  forest: 'var(--yn-art-plate-forest)',
  stone: 'var(--yn-art-plate-stone)',
  kraft: 'var(--yn-art-plate-kraft)',
  blue: 'var(--yn-art-plate-blue)',
  mint: 'var(--yn-art-plate-mint)',
  slate: 'var(--yn-art-plate-slate)',
  prussian: 'var(--yn-art-plate-prussian)',
  clay: 'var(--yn-art-plate-clay)',
  apricot: 'var(--yn-art-plate-apricot)',
} as const

export function PlateTextures({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-dots`} patternUnits="userSpaceOnUse" width="6" height="6">
        <circle cx="1.5" cy="1.5" r="0.55" fill={press.ink} opacity=".38" />
      </pattern>
      <pattern id={`${id}-grid`} patternUnits="userSpaceOnUse" width="20" height="20" fill="none" stroke={press.ink}>
        <path d="M0 5H20M0 10H20M0 15H20M5 0V20M10 0V20M15 0V20" strokeWidth=".38" opacity=".21" />
        <path d="M20 0H0V20" strokeWidth=".85" opacity=".36" />
      </pattern>
      <pattern id={`${id}-hatch`} patternUnits="userSpaceOnUse" patternTransform="rotate(32)" width="4" height="4">
        <path d="M0 0V4" stroke={press.ink} strokeWidth=".85" />
      </pattern>
    </defs>
  )
}

export function texture(id: string, kind: 'dots' | 'grid' | 'hatch') {
  return `url(#${id}-${kind})`
}

/** 从正上方顺时针量角，圆盘和磁道共用同一方位。 */
export function polar(radius: number, degrees: number) {
  const angle = (degrees - 90) * Math.PI / 180
  return [Number((radius * Math.cos(angle)).toFixed(2)), Number((radius * Math.sin(angle)).toFixed(2))].join(',')
}

export function arc(radius: number, start: number, end: number) {
  return `M${polar(radius, start)}A${radius},${radius} 0 ${end - start > 180 ? 1 : 0} 1 ${polar(radius, end)}`
}
