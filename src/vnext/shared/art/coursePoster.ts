import type { SchematicKind } from './SchematicPlate'

const subjects = [
  { kind: 'residues', names: /crypto|math|modular|cipher|密码|模运算|同余|数学/i },
  { kind: 'requests', names: /web|http|protocol|网页|网站|前端|协议|会话|请求/i },
  { kind: 'bytes', names: /reverse|pwn|binary|assembly|二进制|逆向|字节|文件头|文件格式|反汇编/i },
  { kind: 'timeline', names: /forensics?|timeline|analytics|\blogs?\b|取证|日志|时间线|数据分析|事件响应/i },
  { kind: 'topology', names: /pentest|osint|network|routing|渗透|组网|子网|路由|网络|情报/i },
  { kind: 'circuit', names: /hardware|signal|\bai\b|machine learning|硬件|信号|电路|人工智能|机器学习/i },
] as const satisfies ReadonlyArray<{ kind: SchematicKind; names: RegExp }>

export function coursePoster(tags: readonly string[] | null | undefined, title: string, seed: number): SchematicKind {
  for (const keyword of [...(tags ?? []), title]) {
    if (/数据素养|数据图表|图表阅读|数据可视化|data visuali[sz]ation/i.test(keyword)) return 'scorecurve'
    const subject = subjects.find(({ names }) => names.test(keyword))
    if (subject) return subject.kind
  }
  return subjects[Math.abs(Math.trunc(seed)) % subjects.length].kind
}
