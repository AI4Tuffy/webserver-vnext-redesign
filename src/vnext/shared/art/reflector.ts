import { mm, randomStream } from './printmaking'

/**
 * 用抛物面画天线。圆环正投影成椭圆，半径越小，环心按半径平方下沉。
 * 肋条从盘缘沿同一个方位角落到顶点。背面的斜撑连接相邻肋条。
 */
const rx = 222
const ry = 74
const depth = 134
const divisions = 48
const angle = (i: number) => i * 2 * Math.PI / divisions

function rim(i: number, r = 1, offset = 0) {
  const x = mm(rx * r * Math.cos(angle(i)))
  const y = mm(depth * (1 - r * r) + ry * r * Math.sin(angle(i)) + offset)
  return x + ' ' + y
}

function ring(i: number, offset = 0) {
  const r = i / 24
  return 'M' + rim(0, r, offset) + 'a' + mm(rx * r) + ' ' + mm(ry * r) + ' 0 1 0 ' + mm(-2 * rx * r) + ' 0a' +
    mm(rx * r) + ' ' + mm(ry * r) + ' 0 1 0 ' + mm(2 * rx * r) + ' 0'
}

function rib(i: number, offset = 0) {
  return 'M' + rim(i, 1, offset) + 'Q' + mm(rx * Math.cos(angle(i)) / 2) + ' ' +
    mm(depth + offset + ry * Math.sin(angle(i)) / 2) + ' 0 ' + (depth + offset)
}

function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

export const dish = {
  mesh: repeat(24, (i) => ring(i + 1)) + repeat(96, (i) => rib(i / 2)),
  panels: repeat(6, (i) => ring(i * 4 + 4)) + repeat(24, (i) => rib(i * 2)),
  skirt: repeat(24, (i) => 'M' + rim(i) + 'L' + rim(i + 0.5, 1, 13) + 'L' + rim(i + 1)),
  ribs: repeat(25, (i) => rib(i, 12)),
  crossbars: repeat(24, (i) => repeat(4, (j) => {
    const r = 1 - j * .125
    return 'M' + rim(i, r, 12) + 'L' + rim(i + 1, r - .125, 12)
  })),
  bands: repeat(4, (i) => ring(12 + 3 * i, 12)),
  bolts: repeat(144, (i) => 'M' + rim(i / 3, 1, 2) + 'h.6'),
  frame: ring(24),
}

const roll = randomStream(311)
export const sky = {
  dust: repeat(590, () => 'M' + mm(roll() * 820) + ' ' + mm(roll() * 456) + 'h' + mm(.1 + roll() * .7)),
  stars: repeat(98, () => 'M' + mm(roll() * 820) + ' ' + mm(roll() * 456) + 'h.4'),
  glints: [[44, 179], [305, 43], [507, 368], [754, 315], [407, 176], [582, 60], [122, 361]],
}
