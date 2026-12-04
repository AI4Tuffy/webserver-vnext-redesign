import { useArtId } from './artIds'
import { Bytes, Circuit } from './schematicElectronics'
import { PlateTextures } from './schematicPrint'
import { Timeline, Topology } from './schematicSignals'
import { Residues, Requests } from './schematicSubjects'
import { Bracket, Scorecurve } from './schematicSystems'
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

export function SchematicPlate({ kind, seed = 0 }: { kind: SchematicKind; seed?: number }) {
  const id = useArtId('schematic')
  const Diagram = plates[kind]
  return (
    <svg
      aria-hidden="true"
      className={styles.plate}
      data-schematic-plate={kind}
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 400 320"
    >
      <PlateTextures id={id} />
      <Diagram id={id} seed={seed} />
    </svg>
  )
}
