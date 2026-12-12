import { MeasureJacket } from './MeasureJacket'
import { ArchiveJacket } from './ArchiveJacket'
import { PixelJacket } from './PixelJacket'
import { ClockJacket } from './ClockJacket'
import { Relay, Finish } from './RacePrint'
import { Observatory } from './Observatory'
import { PrintScreens } from './printmaking'
import { useArtId } from './artIds'
import { Bytes, Circuit, Sampling } from './schematicElectronics'
import { BookSpine, PlateTextures, press } from './schematicPrint'
import { Timeline, Topology } from './schematicSignals'
import { Residues, Requests } from './schematicSubjects'
import { Bracket, Scorecurve } from './schematicSystems'
import styles from './SchematicPlate.module.css'

const jackets = {
  requests: { Diagram: Requests, spine: press.prussian },
  bytes: { Diagram: Bytes, spine: press.forest },
  residues: { Diagram: Residues, spine: press.amber },
  timeline: { Diagram: Timeline, spine: press.slate },
  topology: { Diagram: Topology, spine: press.prussian },
  circuit: { Diagram: Circuit, spine: press.prussian },
  sampling: { Diagram: Sampling, spine: press.clay },
}

export type SchematicKind = keyof typeof jackets | 'bracket' | 'scorecurve'

const editions = {
  measure: { Diagram: MeasureJacket, spine: press.prussian },
  archive: { Diagram: ArchiveJacket, spine: press.slate },
  pixel: { Diagram: PixelJacket, spine: press.clay },
  clock: { Diagram: ClockJacket, spine: press.prussian },
}

function courseEdition(kind: keyof typeof jackets, subject: string, serial: number) {
  if (kind === 'circuit' && /chart|data visuali[sz]ation|图表|读图|数据素养|数据可视化/i.test(subject)) return 'measure'
  if (kind === 'timeline' && (/档案|时区|时间线|timestamp|timeline/i.test(subject) || serial % 3 === 2)) return 'archive'
  if (kind === 'bytes' && (/pixel|bitmap|color|色卡|像素|图像|文件头/i.test(subject) || serial % 3 === 1)) return 'pixel'
  if (kind === 'residues' && (/modular|模运算|同余|余数/i.test(subject) || serial % 3 === 2)) return 'clock'
  return null
}

export function SchematicPlate({ kind, seed = 0, subject = '' }: { kind: SchematicKind; seed?: number; subject?: string }) {
  const id = useArtId('schematic')
  const serial = Math.abs(Math.trunc(seed))
  const print = kind === 'scorecurve' && serial % 4 !== 0 ? 'finish'
    : kind === 'bracket' ? ([null, 'observatory', 'relay'] as const)[serial % 3] : null
  if (print) {
    const Drawing = { observatory: Observatory, relay: Relay, finish: Finish }[print]
    return (
      <svg aria-hidden="true" className={styles.plate} data-schematic-plate={kind} data-print={print} focusable="false" viewBox="0 0 820 456" preserveAspectRatio="xMidYMid slice">
        <PrintScreens id={id} />
        <Drawing id={id} seed={serial} />
      </svg>
    )
  }
  if (kind === 'bracket' || kind === 'scorecurve') {
    return (
      <svg aria-hidden="true" className={styles.plate} data-schematic-plate={kind} focusable="false" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice">
        <PlateTextures id={id} />
        {kind === 'bracket' ? <Bracket id={id} seed={seed} /> : <Scorecurve id={id} />}
      </svg>
    )
  }
  const edition = courseEdition(kind, subject, serial)
  const { Diagram, spine } = edition ? editions[edition] : jackets[kind]
  return (
    <svg aria-hidden="true" className={styles.plate} data-schematic-plate={kind} data-jacket={edition ?? undefined} focusable="false">
      <PlateTextures id={id} />
      <svg width="100%" height="100%" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
        <Diagram id={id} />
      </svg>
      <BookSpine id={id} color={spine} />
    </svg>
  )
}
