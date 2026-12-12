import { ink, mm, randomStream } from '../../shared/art/printmaking'

/*
 * 雕版地形。从手绘的峰、鞍、沟槽向下运刀。每条脊线指定山顶坐标、山脚横坐标和右坡的受光程度，
 * 邻近两条脊线之间插出碎石和雪沟。所有山体一次排版，动画仅驱动上方信号，不重新生成刀痕。
 */
type Ridge = [x: number, y: number, foot: number, tone: number]
const tones = [ink.white, ink.ice, ink.water, ink.blue, ink.navy]

function carve(ridges: Ridge[], seed: number) {
  const roll = randomStream(seed)
  const floors = tones.map(() => '')
  const light: string[] = []
  const dark: string[] = []
  const profile: string[] = []
  const base = 484
  for (let i = 0; i < ridges.length - 1; i++) {
    const [x0, y0, foot0, shade] = ridges[i]
    const [x1, y1, foot1] = ridges[i + 1]
    const count = Math.ceil((x1 - x0) / 2.1)
    const edge: string[] = []
    let crag = 0
    for (let j = 0; j < count; j++) {
      const t = j / count
      const x = x0 + (x1 - x0) * t
      crag = crag * 0.74 + (roll() - 0.5) * 5
      const y = y0 + (y1 - y0) * t + crag * Math.sin(t * Math.PI)
      edge.push(mm(x) + ' ' + mm(y))
      const foot = foot0 + (foot1 - foot0) * t
      const incline = (foot - x) / (base - y)
      const slope = (deep: number) => x + incline * deep + Math.sin(deep / 16) * 3 + (roll() - 0.5) * 5
      const point = (depth: number, left = slope(depth)) => mm(left) + ' ' + mm(y + depth)
      // 向阳面留白，背光面以反白刀痕勾出岩层。
      const lightSide = shade > 2
      const sparse = shade === 0 || shade === 4
      const trace = lightSide ? light : dark
      const grain = 0.45 + roll() * (sparse ? 1 : 2.4)
      let start = roll() * (sparse ? 28 : 15)
      while (start < base - y) {
        const length = 14 + roll() ** 2 * 84
        const tooth = start + length * 0.55
        const elbow = slope(tooth)
        trace.push('M' + [point(start), point(tooth, elbow), point(start + length), point(tooth, elbow + grain)].join('L') + 'Z')
        start += length + (sparse ? 36 : 12) * roll()
      }
    }
    const ridge = edge.join('L')
    floors[shade] += 'M' + ridge + 'L' + x1 + ' ' + y1 + 'L' + foot1 + ' ' + base + 'H' + foot0 + 'Z'
    profile.push(ridge)
  }
  return { floors, light: light.join(''), dark: dark.join(''), edge: 'M' + profile.join('L') }
}

export const mainRange = carve([
  [-10, 324, -26, 1], [52, 281, -10, 3], [78, 292, 7, 2], [133, 251, 26, 3],
  [168, 272, 69, 0], [196, 249, 88, 2], [211, 257, 155, 1], [272, 223, 159, 3],
  [305, 232, 167, 0], [347, 204, 214, 1], [364, 198, 264, 3], [381, 205, 297, 0],
  [403, 175, 301, 2], [428, 183, 319, 1], [454, 164, 326, 4], [466, 168, 346, 2],
  [488, 146, 373, 0], [508, 143, 397, 1], [529, 123, 424, 4], [536, 125, 490, 3],
  [559, 152, 539, 4], [584, 172, 586, 2], [601, 174, 619, 4], [632, 214, 678, 3],
  [665, 232, 724, 1], [707, 196, 738, 2], [732, 205, 779, 0], [758, 187, 803, 3],
  [804, 231, 831, 4], [840, 215, 859, 1],
], 43)

export const nearRange = carve([
  [-5, 353, -22, 4], [34, 342, 32, 1], [97, 301, 46, 3], [112, 307, 95, 0],
  [132, 292, 105, 4], [155, 320, 132, 3], [178, 327, 171, 4], [210, 369, 221, 2],
  [238, 375, 236, 3], [288, 397, 261, 4], [340, 380, 307, 2], [367, 365, 348, 0],
  [428, 351, 369, 2], [469, 323, 417, 4], [487, 329, 470, 0], [514, 305, 477, 1],
  [538, 294, 507, 4], [567, 318, 558, 3], [608, 314, 597, 0], [669, 277, 633, 4],
  [683, 282, 704, 2], [713, 272, 724, 0], [771, 232, 755, 3], [790, 254, 817, 4], [837, 276, 865, 4],
], 113)

export { tones }
