import type { ChallengeInfo } from '@Api'
import styles from './ChallengeTracks.module.css'

export const trackTheme = styles.theme
export type ChallengeStatus = 'all' | 'unsolved' | 'solved'

export interface ChallengeGroup {
  category: string
  challenges: ChallengeInfo[]
}

const directions = [
  ['Web', 'sage', '网页与协议'], ['Crypto', 'amber', '密码与编码'],
  ['Pwn', 'clay', '底层程序与内存'], ['Reverse', 'violet', '程序结构与逆向分析'],
  ['Forensics', 'sky', '数字证据分析'], ['OSINT', 'sky', '公开资料研判'], ['IR', 'sky', '事件分析与响应'],
  ['Misc', 'oat', '综合分析'], ['Hardware', 'oat', '硬件与信号'], ['PPC', 'oat', '程序设计'],
  ['AI', 'oat', '人工智能'], ['Blockchain', 'oat', '区块链'], ['Mobile', 'oat', '移动应用'],
  ['Pentest', 'oat', '网络与系统'],
] as const

function direction(category?: string | null) {
  return directions.find(([name]) => name.toLowerCase() === category?.toLowerCase())
}

export function trackTone(category?: string | null) {
  return category ? direction(category)?.[1] ?? 'oat' : 'all'
}

export function trackCode(category: string) {
  return direction(category)?.[0] ?? category
}

export function trackDescription(category: string) {
  return direction(category)?.[2] ?? category
}

export function trackOrder(category: string) {
  const index = directions.findIndex(([name]) => name.toLowerCase() === category.toLowerCase())
  return index < 0 ? directions.length : index
}
