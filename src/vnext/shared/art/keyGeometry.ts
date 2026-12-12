import { mm } from './printmaking'

/** 同一行的五个数据位既决定纸带孔位，也决定钥匙齿的高低。 */
const bits = [1, 0, 1, 1, 0]
export const teeth = 'M315 12V46' + bits.map((high) => 'v' + (high ? 34 : 13) + 'h13V46h7').join('') + 'V12Z'

function pixelShadow() {
  const angle = 42 * Math.PI / 180
  let pixels = ''
  for (let y = 64; y < 576; y += 16) {
    for (let x = 64; x < 576; x += 16) {
      const left = x - 210
      const top = y - 208
      const u = left * Math.cos(angle) + top * Math.sin(angle)
      const v = top * Math.cos(angle) - left * Math.sin(angle)
      const distance = Math.hypot(u, v)
      const bit = bits[Math.floor((u - 315) / 20)]
      const bow = distance > 51 && distance < 96
      const stem = u >= 80 && u < 426 && Math.abs(v) < (u < 137 ? 32 : 20)
      if (bow || stem || (bit !== undefined && v >= 0 && v < (bit ? 80 : 55))) {
        pixels += 'M' + x + ' ' + y + 'h16v16h-16Z'
      }
    }
  }
  return pixels
}

function point(y: number) {
  const phase = (y - 172) / 91
  const amplitude = 86 + (y - 172) / 4
  const x = 185 - amplitude * Math.sin(phase)
  const dx = -Math.sin(phase) / 4 - amplitude / 91 * Math.cos(phase)
  const speed = Math.hypot(1, dx)
  const normal = (offset: number) => mm(x + offset / speed) + ' ' + mm(y - dx * offset / speed)
  return { speed, normal }
}

/** 按弧长打孔，两侧沿纸带法线等距展开。小孔是进纸孔，五列大孔依次表示数据位。 */
function cutTape() {
  const left = []
  const right = []
  const holes = []
  let row = 0
  let length = 0
  for (let y = -70; y <= 694; y++) {
    const { speed, normal } = point(y)
    length += speed
    if (y % 4 === 0) {
      left.push(normal(-40))
      right.push(normal(40))
    }
    if (length < 15) continue
    length -= 15
    const sequence = [bits, [0,1,0,1,0], [1,1,0,0,1], [1,0,0,1,0], [0,0,1,0,1]][row++ % 5]
    holes.push('M' + normal(6) + 'm-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0')
    sequence.forEach((punched, i) => {
      if (punched) holes.push('M' + normal([-30, -18, -6, 18, 30][i]) + 'm-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0')
    })
  }
  return 'M' + left.join('L') + 'L' + right.reverse().join('L') + 'Z' + holes.join('')
}

export const tape = cutTape()
export const shadow = pixelShadow()
export const reeding = Array.from({ length: 126 }, (_, i) => {
  const t = i * Math.PI / 63
  const line = (r: number) => mm(Math.cos(t) * r) + ' ' + mm(Math.sin(t) * r)
  return 'M' + line(65) + 'L' + line(i % 3 === 0 ? 84 : 78)
}).join('')
