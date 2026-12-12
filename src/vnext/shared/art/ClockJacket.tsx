import { ink, mm } from './printmaking'
import { texture } from './schematicPrint'
import styles from './CourseJackets.module.css'

const turn = (Math.PI * 2) / 7
const position = (step: number, radius: number) => ({
  x: mm(Math.sin(step * turn) * radius),
  y: mm(-Math.cos(step * turn) * radius),
})

const from = position(6, 66)
const to = position(3, 66)
// 单一路径直接刻出底壳阴影，避免嵌套 SVG 在部分渲染器中缩放旋转平铺纹理时出现黑块。
const fluting = Array.from({ length: 100 }, (_, i) => {
  const { x, y } = position((i * 7) / 100, 106)
  return `M${x} ${y}l9 7`
}).join('')

/** 自 6 出发，经 0、1、2 到 3。弧线与指针使用同一个七等分刻度。 */
export function ClockJacket({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="250" fill={ink.rose} />
      <path d="M-5 210 265 -5h145v261H0Z" fill={ink.paper} />
      <path d="M-5 210 265 -5h145v261H0Z" fill={texture(id, 'dots')} />
      <g transform="translate(154 125)">
        <ellipse cx="9" cy="7" rx="107" ry="106" fill={ink.navy} />
        <path d={fluting} fill="none" stroke={ink.ice} strokeWidth="1.7" />
        <circle r="108" fill={ink.navy} />
        <circle r="102" fill="none" stroke={ink.ice} strokeWidth=".9" />
        <circle r="70" fill={ink.white} stroke={ink.gold} strokeWidth="2" />
        {Array.from({ length: 35 }, (_, i) => (
          <path key={i} transform={`rotate(${(i * 360) / 35})`}
            d={i % 5 ? 'M0-99v4' : 'M0-102v8'} stroke={ink.paper} strokeWidth={i % 5 ? 1 : 2} />
        ))}
        <g fill={ink.white} textAnchor="middle" fontSize="17">
          {Array.from({ length: 7 }, (_, n) => {
            const p = position(n, 83)
            return (
              <g key={n}>
                <text x={p.x} y={p.y + 6} fill={n === 3 || n === 6 ? ink.gold : undefined}>{n}</text>
                <path transform={`rotate(${(n * 360) / 7})`} d="M0-62V-53" stroke={ink.navy} strokeWidth="1.3" />
              </g>
            )
          })}
        </g>
        <g className={styles.arc}>
          <path d={`M${from.x} ${from.y} A66 66 0 1 1 ${to.x} ${to.y}`} stroke={ink.red}
            strokeWidth="5" fill="none" pathLength="1" className={styles.trace} />
          {[6, 0, 1, 2, 3].map((step) => {
            const { x, y } = position(step, 66)
            return <circle key={step} cx={x} cy={y} r={step === 6 || step === 3 ? 5 : 3} fill={ink.red} />
          })}
        </g>
        <circle r="33" fill={texture(id, 'dots')} stroke={ink.navy} strokeWidth=".6" strokeDasharray="2 3" />
        <path d="M0 0V-60" transform="rotate(-51.43)" stroke={ink.navy} strokeWidth="2.4" strokeDasharray="4 3" />
        <g className={styles.hand}>
          <path d="M-5 22 -3-47 -9-42 0-62 9-42 3-47 6 22Z" fill={ink.red} />
          <path d="M0-3V-60L8-43 3-47 5 4Z" fill={ink.black} opacity=".3" />
        </g>
        <circle r="8" fill={ink.gold} stroke={ink.black} strokeWidth="1.5" />
        <circle r="3" fill={ink.black} />
      </g>
      <g transform="translate(255 75) rotate(6)">
        <path d="M2 7H123V101H2Z" fill={ink.black} />
        <path d="M0 0H120l-1 19 2 20-2 28 1 29H0Z" fill={ink.gold} stroke={ink.black} />
        <path d="M2 10H120M3 85H120" fill="none" stroke={ink.black} strokeDasharray="2 3" />
        <g textAnchor="middle" fill={ink.black}>
          <text x="60" y="42" fontSize="17" fontWeight="600">6 + 4 ≡ 3</text>
          <text x="60" y="68" fontSize="15">(mod 7)</text>
        </g>
        <path className={styles.answer} d="M101 23c-13 0-13 27 1 26 14-1 14-26 0-28-4 0-8 1-10 5"
          fill="none" stroke={ink.red} strokeWidth="2.5" strokeLinecap="round" pathLength="1" />
      </g>
    </>
  )
}
