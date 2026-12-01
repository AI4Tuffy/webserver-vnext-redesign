import { useState } from 'react'
import { linePosterIcon, SpotPalette, LineSpotTile } from '../../shared/art/spot'
import styles from './GamePosterArt.module.css'
import type { GameListStatus } from './gameCatalog'

const STATUS_PALETTE: Record<GameListStatus, SpotPalette> = {
  ongoing: 'peach',
  upcoming: 'sky',
  ended: 'sand',
}

/** 赛事占位图：手绘图标卡，色调按状态区分（进行中桃色、即将开始天蓝、已结束沙色），图标按编号轮换。纯装饰。 */
export function GamePosterArt({ seed, status }: { seed: number; status: GameListStatus }) {
  return <LineSpotTile icon={linePosterIcon('game', seed)} palette={STATUS_PALETTE[status]} />
}

/** 赛事海报；没有海报或加载失败时显示占位海报。 */
export function GamePoster({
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
  const [failedSrc, setFailedSrc] = useState<string>()
  if (src && src !== failedSrc) {
    return (
      <img
        alt={`${title || '赛事'}海报`}
        className={styles.image}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        src={src}
      />
    )
  }
  return <GamePosterArt seed={seed} status={status} />
}
