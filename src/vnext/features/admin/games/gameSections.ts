import type { GameType } from '@Api'
import { BookOpenCheck, Flag, Layers3, Network } from 'lucide-react'
import { gameModulesFor } from '../../games/gameModules'

const contentSections = [
  { id: 'challenges', label: 'CTF 题目', route: 'challenges', icon: Flag },
  { id: 'theory', label: '理论试卷', route: 'theory-paper', icon: BookOpenCheck },
  { id: 'awdp', label: 'AWDP 管理', route: 'awdp-services', icon: Layers3 },
  { id: 'pentest', label: '比赛环境', route: 'teamlab', icon: Network },
] as const

export function gameSections(type?: GameType) {
  const modules = gameModulesFor(type)
  return contentSections.filter(section => modules.some(module => module.id === section.id))
}

export function hasGameSection(type: GameType | undefined, id: typeof contentSections[number]['id']) {
  return gameSections(type).some(section => section.id === id)
}

export const settingsSections = [
  { label: '基本信息', route: 'info' },
  { label: '比赛阶段', route: 'phases' },
  { label: '赛区管理', route: 'divisions' },
]
