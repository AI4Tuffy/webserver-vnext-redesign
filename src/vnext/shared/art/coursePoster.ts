import { linePosterIcon, type LineSpotName, type SpotPalette } from './spot'

const subjects: ReadonlyArray<[RegExp, LineSpotName, SpotPalette]> = [
  [/web|网页|前端|网站/i, 'web', 'sage'],
  [/crypto|密码/i, 'crypto', 'peach'],
  [/reverse|逆向|反汇编/i, 'reverse', 'lavender'],
  [/forensic|取证/i, 'forensics', 'sky'],
  [/pwn|二进制利用/i, 'pwn', 'sand'],
  [/misc|杂项|综合/i, 'misc', 'sand'],
]
const minerals: readonly SpotPalette[] = ['sage', 'peach', 'sky', 'lavender', 'sand']

export function coursePoster(tags: readonly string[] | null | undefined, seed: number) {
  for (const tag of tags ?? []) {
    const subject = subjects.find(([pattern]) => pattern.test(tag))
    if (subject) return { icon: subject[1], palette: subject[2] }
  }
  return { icon: linePosterIcon('course', seed), palette: minerals[Math.abs(Math.trunc(seed)) % minerals.length] }
}
