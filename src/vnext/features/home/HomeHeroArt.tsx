import { memo } from 'react'
import { useArtId } from '../../shared/art/artIds'
import { ink, plateInk, PrintScreens } from '../../shared/art/printmaking'
import { mainRange, nearRange, tones } from './relief'
import styles from './HomeHeroArt.module.css'

const paperEdge = 'M0 0H135l8 7 12 1 4 10 13 6 1 9 18 8 9 17 13 9 11 16 10 2 7 13 21 13 4 10 19 13 7 13 24 11 8 18 13 4 19 26 11 2 17 26L420 292H0Z'
const wave = 'M-4 164C53 164 51 98 107 98S169 186 225 186S294 115 340 115S397 171 447 171'
const samples = [[55, 130], [107, 98], [166, 142], [225, 186], [283, 153], [340, 115], [393, 142]]
const climb = 'M-6 411L94 352L177 366L260 306L331 310L363 256L424 239L393 212L476 193L488 166L529 123'

function Mountains({ range }: { range: typeof mainRange }) {
  return (
    <g>
      <path d={range.edge + 'V488H-50Z'} fill={ink.blue} />
      {range.floors.map((d, index) => <path d={d} fill={tones[index]} key={index} />)}
      <path d={range.dark} fill={ink.blue} />
      <path d={range.light} fill={ink.ice} opacity=".85" />
      <path d={range.edge} fill="none" stroke={ink.navy} strokeWidth="1.35" />
    </g>
  )
}

// 山体刀痕和纸纹留在底图，重播时只替换前景中的动态笔画。
const Relief = memo(function Relief({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className={styles.relief} focusable="false" viewBox="0 0 820 456" preserveAspectRatio="xMidYMid slice">
      <PrintScreens id={id} />
      <rect width="820" height="456" fill={ink.paper} />
      <circle cx="361" cy="173" r="138" fill={ink.gold} />
      <circle cx="363" cy="171" r="138" fill={plateInk(id, 'screen')} opacity=".26" />
      <path d={paperEdge} fill={ink.white} transform="translate(4)" />
      <path d={paperEdge} fill={ink.ice} />
      <path d={paperEdge} fill={plateInk(id, 'ruled')} />
      <path d="M350 291L537 205 586 156 606 163 643 138 655 150 673 146 699 165 726 159 773 181 797 168 830 177V300Z" fill={ink.ice} />
      <path d="M570 188L641 143 616 174 658 154 711 217M670 178L718 159 743 175 723 181 706 174" fill={ink.white} />
      <Mountains range={mainRange} />
      <Mountains range={nearRange} />
      <path d="M-30 456L87 414 142 422 193 398 218 409 286 394 326 416 360 398 445 378 481 397 513 381 552 397 604 396 638 372 669 382 697 368 737 375 755 353 792 334 821 326V468H-30Z" fill={ink.navy} />
      <path d="M529 124V47" stroke={ink.black} strokeWidth="3.5" strokeLinecap="round" />
      <rect width="820" height="456" fill={plateInk(id, 'fibres')} opacity=".53" />
    </svg>
  )
})

/** 方格纸上取出的采样点在山脊上重新连成一条通往旗帜的路线。 */
export const HomeHeroArt = memo(function HomeHeroArt({ edition = 0 }: { edition?: number }) {
  const id = useArtId('signal')
  return (
    <>
      <Relief id={id} />
      <svg
        aria-label="信号采样与夺旗。方格纸上的波形被标出采样点，点与点在山脊上连成一条路，终点是一面红旗。"
        className={styles.landscape}
        focusable="false"
        role="img"
        viewBox="0 0 820 456"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <clipPath id={id + '-sky'}>
            <path d={mainRange.edge + 'V-10H-10Z'} />
          </clipPath>
        </defs>
        <g clipPath={'url(#' + id + '-sky)'} stroke={ink.black} fill="none">
          <path key={edition} d={wave} className={styles.wave} pathLength="1" strokeWidth="3.5" />
          <g className={styles.samples} key={'samples' + edition}>
            {samples.map(([x,y]) => (
              <g key={x}>
                <path d={'M' + x + ' ' + y + 'V280'} opacity=".6" strokeWidth="1.4" strokeDasharray="3 6" />
                <circle cx={x} cy={y} r="5.5" fill={ink.black} />
              </g>
            ))}
          </g>
        </g>
        <g className={styles.track} key={'track' + edition}>
          <path d={climb} fill="none" stroke={ink.navy} strokeWidth="7" strokeLinejoin="round" />
          <path d={climb} fill="none" stroke={ink.white} strokeWidth="3" strokeLinejoin="round" />
          {[[94,352],[177,366],[260,306],[331,310],[363,256],[424,239],[393,212],[476,193],[488,166]].map(([x,y]) => (
            <circle key={x} cx={x} cy={y} r="5.8" stroke={ink.navy} strokeWidth="2" fill={ink.white} />
          ))}
        </g>
        <g className={styles.flag} key={'flag' + edition}>
          <g className={styles.breeze}>
            <path d="M531 48C569 39 595 76 643 67 596 97 573 66 531 92Z" fill={ink.red} />
            <path d="M531 53C558 45 592 80 634 68 604 84 562 56 531 63Z" fill={ink.black} opacity=".14" />
            <path d="M531 72Q548 63 564 69L545 83 531 92Z" fill={plateInk(id, 'screen')} opacity=".45" />
          </g>
        </g>
        <circle cx="529" cy="46" r="4.5" fill={ink.black} />
        <circle cx="529" cy="123" r="6.8" fill={ink.red} stroke={ink.white} strokeWidth="2.7" />
      </svg>
    </>
  )
})
