import { PosterImage } from '../../shared/Primitives'
import type { GameListStatus } from './gameCatalog'

/** 优先采用赛事海报。缺图时按赛程和赛事编号选择晋级或复盘插画。 */
export function GamePosterArt({
  seed,
  src,
  status,
  title,
}: {
  seed: number
  src?: string | null
  status: GameListStatus
  title?: string | null
}) {
  return (
    <PosterImage
      alt={`${title || '赛事'}海报`}
      plate={status === 'ended' ? 'scorecurve' : 'bracket'}
      seed={seed}
      src={src}
    />
  )
}

export { GamePosterArt as GamePoster }
