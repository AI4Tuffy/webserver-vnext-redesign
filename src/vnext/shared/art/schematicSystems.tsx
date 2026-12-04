import styles from './SchematicPlate.module.css'

/** 子网内两条支路并列，中继后的实线给出四个节点、三跳的示例。 */
export function Topology() {
  const stops = [[48, 93], [98, 61], [164, 86], [229, 58]] as const
  return (
    <>
      <path className={styles.construction} d="M31 42h95v102H31zM150 38h99v105h-99z" />
      <path d="M48 93l48 31 68-38 64 33M98 61l-2 63" />
      <path className={styles.accent} d="M48 93l50-32 66 25 65-28" />
      <path className={styles.guide} d="m92 121 4 3 0-5m125-2 7 2-2-6" />
      <text className={styles.micro} x="32" y="33">subnet A</text>
      <text className={styles.micro} x="150" y="30">subnet B</text>
      <text className={styles.label} x="31" y="164">A → B</text>
      <text className={styles.micro} x="249" y="162" textAnchor="end">3 hops</text>
      <circle className={styles.node} cx="96" cy="124" r="4" />
      <circle className={styles.node} cx="228" cy="119" r="4" />
      {stops.map(([x, y], i) => (
        <g key={x}>
          <circle className={i === 2 ? styles.wash : styles.node} cx={x} cy={y} r={i === 2 ? 7 : 4.5} />
          <text className={styles.micro} x={x + 4} y={y - 10}>{i}</text>
        </g>
      ))}
    </>
  )
}

/** AND 门的三个信号轨，输出高电平只在 A 与 B 同为高电平时出现。 */
export function Circuit() {
  return (
    <>
      <text className={styles.label} x="36" y="44">A</text>
      <text className={styles.label} x="36" y="66">B</text>
      <path d="M51 41h48v5h25m-73 17h48v-5h25m0-20h13a14 14 0 0 1 0 28h-13zM151 52h64" />
      <circle className={styles.node} cx="218" cy="52" r="3" />
      <text className={styles.label} x="230" y="55">Q</text>
      <path className={styles.construction} d="M78 84v73m33-73v73m33-73v73m33-73v73m33-73v73" />
      <text className={styles.micro} x="42" y="99">A</text>
      <text className={styles.micro} x="42" y="124">B</text>
      <text className={styles.micro} x="42" y="149">Q</text>
      <path d="M59 98h19V87h66v11h95m-180 25h52v-11h66v11h62" />
      <rect className={styles.wash} x="111" y="133" width="33" height="18" rx="1" />
      <path className={styles.accent} d="M59 148h52v-11h33v11h95" />
    </>
  )
}

/** 同一对阵模板可从四名入围者中选出一条示意晋级路径。 */
export function Bracket({ seed }: { seed: number }) {
  const entrant = Math.abs(Math.trunc(seed)) % 4
  const first = [39, 66, 111, 138][entrant]
  const second = entrant < 2 ? 52 : 125
  return (
    <>
      <text className={styles.micro} x="31" y="22">R1</text>
      <text className={styles.micro} x="109" y="22">R2</text>
      <text className={styles.micro} x="211" y="22">final</text>
      <path className={styles.construction} d="M20 27h235M220 34v121" />
      <path d="M40 39h49v27H40m49-14h65v73H89m-49-14h49v27H40m114-50h65" />
      <g className={styles.accent}>
        <path d={`M40 ${first}H89V${second}h65v${88 - second}h65`} />
        <path className={styles.wash} d="M220 87V59l18 5-18 8" />
      </g>
      {[39, 66, 111, 138].map((y, i) => (
        <g key={y}>
          <circle className={i === entrant ? styles.wash : styles.node} cx="40" cy={y} r="3.8" />
          <text className={styles.micro} x="29" y={y + 2.5} textAnchor="end">{'ABCD'[i]}</text>
        </g>
      ))}
      <circle className={styles.node} cx="89" cy={second} r="3.3" />
      <circle className={styles.node} cx="154" cy="88" r="3.3" />
      <circle className={styles.wash} cx="220" cy="88" r="4" />
      <path className={styles.guide} d="M40 155h177m-177-2v4m49-4v4m65-4v4m66-4v4" />
    </>
  )
}

export function Scorecurve() {
  return (
    <>
      <path className={styles.construction} d="M48 50h192M48 92h192" />
      <path d="M48 34v100h195" />
      <text className={styles.micro} x="48" y="25">pts</text>
      <text className={styles.micro} x="38" y="52" textAnchor="end">200</text>
      <text className={styles.micro} x="38" y="94" textAnchor="end">100</text>
      <text className={styles.micro} x="38" y="136" textAnchor="end">0</text>
      <path className={styles.guide} d="M48 134h26v-13h50v-14h30v-13h66v-7h18" />
      <path d="M48 134h43v-21h47V88h41V63h59" />
      <path className={styles.accent} d="M48 134h36v-16h25V92h50V70h39V42h40" />
      <circle className={styles.wash} cx="238" cy="42" r="3.8" />
      {[48, 111, 174, 237].map((x, i) => (
        <g key={x}>
          <path className={styles.guide} d={`M${x} 134v4`} />
          <text className={styles.micro} x={x} y="151" textAnchor="middle">{i * 2} h</text>
        </g>
      ))}
    </>
  )
}
