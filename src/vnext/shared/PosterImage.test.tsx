import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataState, PosterImage } from './Primitives'
import { SchematicPlate, type SchematicKind } from './art/SchematicPlate'
import { coursePoster } from './art/coursePoster'

describe('editorial placeholders', () => {
  it('renders the units and reference marks of all eight original schematics on separate grids', () => {
    const diagrams: Array<[SchematicKind, string[]]> = [
      ['residues', ['mod 7', '0 → 3 → 6']],
      ['requests', ['GET /index', '200 OK', '401']],
      ['bytes', ['0x00', '89', 'PNG signature · 8 B']],
      ['timeline', ['UTC', 'UTC+8']],
      ['topology', ['subnet A', '3 hops']],
      ['circuit', ['A', 'B', 'Q']],
      ['bracket', ['R1', 'R2', 'final']],
      ['scorecurve', ['pts', '200', '6 h']],
    ]
    const { container } = render(<>{diagrams.map(([kind]) => <SchematicPlate kind={kind} key={kind} />)}</>)
    const grids = new Set<string>()
    for (const [kind, marks] of diagrams) {
      const plate = container.querySelector(`[data-schematic-plate="${kind}"]`)
      const grid = plate?.querySelector('pattern')
      expect(grid).toHaveAttribute('width', '10')
      expect(grid).toHaveAttribute('height', '10')
      grids.add(grid!.id)
      for (const mark of marks) expect(plate).toHaveTextContent(mark)
    }
    expect(grids.size).toBe(8)
  })

  it('uses the first recognised tag, then the course title, then a stable rotation', () => {
    expect(coursePoster(['基础', '二进制逆向'], 'Web', 0)).toBe('bytes')
    expect(coursePoster(['密码学'], '逆向', 7)).toBe('residues')
    expect(coursePoster(['专题'], 'HTTP 协议观察', 7)).toBe('requests')
    expect(coursePoster(null, '日志取证', 11)).toBe('timeline')
    expect(coursePoster([], 'OSINT 入门', 0)).toBe('topology')
    expect(coursePoster([], 'AI 初步', 1)).toBe('circuit')
    expect(coursePoster(['数据素养', '图表阅读'], '数据图表的阅读方法', 2)).toBe('scorecurve')
    const variants = Array.from({ length: 6 }, (_, seed) => coursePoster(null, '', seed))
    expect(new Set(variants).size).toBe(6)
    expect(coursePoster([], '选修课', 7)).toBe(variants[1])
  })

  it('retains uploaded art, falls back on error and retries a different URL', () => {
    const { container, rerender } = render(<PosterImage alt="课程封面" src="/one" tags={['取证']} />)
    fireEvent.error(screen.getByAltText('课程封面'))
    expect(container.querySelector('[data-schematic-plate="timeline"]')).not.toBeNull()
    rerender(<PosterImage alt="课程封面" src="/two" />)
    expect(screen.getByAltText('课程封面')).toHaveAttribute('src', '/two')
  })

  it('keeps state art decorative and shows loading separately', () => {
    const { container, rerender } = render(<DataState spot="unlock-key" title="登录后查看" />)
    expect(container.querySelector('[data-crafted-spot="unlock-key"]')).toHaveAttribute('aria-hidden', 'true')
    rerender(<DataState loading />)
    expect(container.querySelector('[data-crafted-spot]')).toBeNull()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
