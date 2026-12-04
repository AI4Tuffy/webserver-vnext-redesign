import { useArtId } from './artIds'
import { Residues, Requests, Bytes, Timeline } from './schematicSubjects'
import { Topology, Circuit, Bracket, Scorecurve } from './schematicSystems'
import styles from './SchematicPlate.module.css'

const plates = {
  residues: Residues,
  requests: Requests,
  bytes: Bytes,
  timeline: Timeline,
  topology: Topology,
  circuit: Circuit,
  bracket: Bracket,
  scorecurve: Scorecurve,
}

export type SchematicKind = keyof typeof plates

/** 共享稿纸画到底边；图芯按可用宽高校准，狭长票根也能看到完整原理图。 */
export function SchematicPlate({ kind, seed = 0 }: { kind: SchematicKind; seed?: number }) {
  const grid = useArtId('schematic-grid')
  const Diagram = plates[kind]
  return (
    <svg aria-hidden="true" className={styles.plate} data-schematic-plate={kind} focusable="false">
      <defs>
        <pattern id={grid} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.15" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${grid})`} />
      <svg viewBox="0 0 280 180" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <g className={styles.ink}>
          <Diagram seed={seed} />
        </g>
      </svg>
    </svg>
  )
}
