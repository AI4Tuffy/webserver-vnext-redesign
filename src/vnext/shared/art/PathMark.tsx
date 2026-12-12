import { ink } from './printmaking'

/** 翻到书签、在终端试写、山头间交换旗语。三个入口共用笔触，各有一个可动部件。 */
function Reader() {
  return (
    <g transform="rotate(-7 34 32)">
      <path d="M4 19Q17 13 32 21Q45 13 62 18V52Q48 48 32 56 17 49 4 53Z" fill={ink.water} />
      <path d="M6 17Q19 12 32 20Q43 12 60 16V49Q45 45 32 53 20 46 6 50Z" fill={ink.white} stroke={ink.black} />
      <path d="M8 13Q22 11 32 19Q42 11 58 13V45Q43 44 32 52 20 44 8 46Z" fill={ink.white} stroke={ink.black} />
      <path d="M32 19V51M13 21q8 0 14 4m-14 3q8 0 14 4m-14 3q6 0 10 2m15-5q7-4 15-4m-15 10q6-3 11-3" stroke={ink.black} strokeWidth="1.8" />
      <path d="M41 14l9-2v14l-5-3-4 5Z" stroke="none" fill={ink.red} />
      <path data-mark="leaf" d="M32 50Q29 42 17 39L21 8Q30 11 32 19Z" fill={ink.paper} stroke={ink.black} />
    </g>
  )
}

function Terminal() {
  return (
    <g transform="rotate(6 32 32)">
      <path d="M9 12L57 10 62 15 61 51 13 55 7 49Z" fill={ink.gold} />
      <path d="M5 13L57 10 56 46 7 50Z" fill={ink.white} stroke={ink.black} />
      <path d="M5 22L57 19" stroke={ink.black} />
      <path d="M11 17.5h.3m5-.5h.3m5-.2h.3" stroke={ink.black} strokeWidth="2.7" />
      <path d="M14 28l8 6-7 7" stroke={ink.black} strokeWidth="3.2" />
      <path d="M26 40l11-.6" stroke={ink.black} strokeWidth="3.4" />
      <path data-mark="cursor" d="M40 27l7-.5.5 13-7 .3Z" stroke="none" fill={ink.blue} />
    </g>
  )
}

function Partners() {
  return (
    <g>
      <path d="M3 55l13-17 7 4 17-19 21 31" />
      <path d="M15 55l11-9 14-23 9 12 12 19Z" fill={ink.sage} stroke="none" />
      <path d="M16 38L13 18M40 24l2-20m-2 20L19 51m21-27 20 29m-31-8 4-5m0 8 4-6m0 8 5-8" />
      <path d="M41 6c7-5 11 4 20 2-6 7-11 3-21 9Z" fill={ink.red} stroke={ink.black} />
      <path data-mark="pennant" d="M13 20c7 3 10-6 20-4-7 3-9 12-18 14Z" fill={ink.gold} stroke={ink.black} />
    </g>
  )
}

const marks = { read: Reader, practice: Terminal, collaborate: Partners }

export function PathMark({ kind, className }: { kind: keyof typeof marks; className?: string }) {
  const Mark = marks[kind]
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 66 62"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <Mark />
    </svg>
  )
}
