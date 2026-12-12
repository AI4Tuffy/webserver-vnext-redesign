/** 不透明的套印色板，不从页面背景或交互状态取色。 */
export const ink = {
  paper: 'var(--yn-print-sheet)',
  white: 'var(--yn-print-snow)',
  ice: 'var(--yn-print-ice)',
  water: 'var(--yn-print-water)',
  blue: 'var(--yn-print-cobalt)',
  navy: 'var(--yn-print-abyss)',
  black: 'var(--yn-print-black)',
  red: 'var(--yn-print-orange)',
  gold: 'var(--yn-print-sun)',
  sage: 'var(--yn-print-pistachio)',
  iris: 'var(--yn-print-iris)',
  rose: 'var(--yn-print-rose)',
}

/** 固定种子使重绘、切换主题与动效重播都不改变版纹。 */
export function randomStream(seed: number) {
  let n = seed
  return () => {
    n = (n * 48271) % 2147483647
    return n / 2147483647
  }
}

export const mm = (n: number) => Math.round(n * 10) / 10

function fibrePath(count: number) {
  const roll = randomStream(173)
  return Array.from({ length: count }, () =>
    'M' + mm(roll() * 107) + ' ' + mm(roll() * 91) + 'l' + mm(roll() * 1.4) + ' ' + mm(roll() - 0.4)
  ).join('')
}

const specks = fibrePath(420)

export function PrintScreens({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id + '-fibres'} patternUnits="userSpaceOnUse" width="107" height="91">
        <path d={specks} stroke={ink.black} fill="none" strokeWidth=".8" strokeLinecap="round" opacity=".48" />
        <path d={specks} transform="rotate(180 53.5 45.5)" stroke={ink.white} fill="none" strokeWidth="1.2" strokeLinecap="round" opacity=".62" />
      </pattern>
      <pattern id={id + '-screen'} width="4" height="4" patternTransform="rotate(18)" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.15" fill={ink.black} />
      </pattern>
      <pattern id={id + '-ruled'} width="24" height="24" patternUnits="userSpaceOnUse" fill="none" stroke={ink.blue}>
        <path d="M0 12H24M12 0V24" strokeWidth=".45" opacity=".6" />
        <path d="M0 24V0H24" strokeWidth="1.5" />
      </pattern>
      <pattern id={id + '-cut'} width="4" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(29)">
        <path d="M2 0v6" stroke={ink.navy} strokeWidth="1.4" />
      </pattern>
    </defs>
  )
}

export function plateInk(id: string, kind: 'fibres' | 'screen' | 'ruled' | 'cut') {
  return 'url(#' + id + '-' + kind + ')'
}
