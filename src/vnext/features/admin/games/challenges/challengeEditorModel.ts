import {
  ChallengeCategory,
  ChallengeEditDetailModel,
  ChallengeType,
  ChallengeUpdateModel,
  EnvironmentType,
  NetworkMode,
} from '@Api'
import { fromLocalDateTimeInput, isContainerChallenge, toLocalDateTimeInput } from '../gamePresentation'

export interface EditorFeedback {
  tone: 'success' | 'danger' | 'neutral'
  message: string
}

export type ChallengeEditorFeedback = (tone: EditorFeedback['tone'], message: string) => void

export interface ChallengeEditorDraft {
  title: string
  content: string
  category: ChallengeCategory
  hintsText: string
  flagTemplate: string
  isEnabled: boolean
  fileName: string
  deadline: string
  submissionLimit: string
  containerImage: string
  memoryLimit: string
  cpuCount: string
  storageLimit: string
  exposePort: string
  networkMode: NetworkMode
  enableTrafficCapture: boolean
  disableBloodBonus: boolean
  originalScore: string
  minScoreRate: string
  difficulty: string
  environment: EnvironmentType
  imageTemplateId: number | null
}

export function challengeEditorDraft(challenge: ChallengeEditDetailModel): ChallengeEditorDraft {
  return {
    title: challenge.title,
    content: challenge.content ?? '',
    category: challenge.category,
    hintsText: (challenge.hints ?? []).join('\n'),
    flagTemplate: challenge.flagTemplate ?? '',
    isEnabled: challenge.isEnabled,
    fileName: challenge.fileName ?? '',
    deadline: challenge.deadlineUtc ? toLocalDateTimeInput(challenge.deadlineUtc) : '',
    submissionLimit: challenge.submissionLimit ? String(challenge.submissionLimit) : '',
    containerImage: challenge.containerImage ?? '',
    memoryLimit: String(challenge.memoryLimit ?? 128),
    cpuCount: String(challenge.cpuCount ?? 1),
    storageLimit: String(challenge.storageLimit ?? 256),
    exposePort: String(challenge.exposePort ?? 80),
    networkMode: challenge.networkMode ?? NetworkMode.Open,
    enableTrafficCapture: challenge.enableTrafficCapture ?? false,
    disableBloodBonus: challenge.disableBloodBonus ?? false,
    originalScore: String(challenge.originalScore ?? 1000),
    minScoreRate: String(challenge.minScoreRate ?? 0.25),
    difficulty: String(challenge.difficulty ?? 5),
    environment: challenge.environment ?? (isContainerChallenge(challenge.type) ? EnvironmentType.Docker : EnvironmentType.None),
    imageTemplateId: challenge.imageTemplateId ?? null,
  }
}

export const challengeSections = [
  { id: 'basic', label: '基本信息' },
  { id: 'statement', label: '题面与提示' },
  { id: 'scoring', label: '计分与限制' },
  { id: 'resources', label: '附件与 Flag' },
  { id: 'environment', label: '运行环境' },
] as const

export type ChallengeSection = typeof challengeSections[number]['id']

function integerInRange(value: string, min: number, max = 2147483647) {
  return /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max
}

export function validChallengePort(value: string) {
  return integerInRange(value, 1, 65535)
}

export function validateChallengeEditorDraft(draft: ChallengeEditorDraft, type: ChallengeType):
  { section: ChallengeSection; message: string } | null {
  if (!draft.title.trim()) return { section: 'basic', message: '请输入题目名称。' }
  if (!integerInRange(draft.originalScore, 1))
    return { section: 'scoring', message: '初始分值必须为正整数。' }
  const rate = Number(draft.minScoreRate)
  if (!draft.minScoreRate || !Number.isFinite(rate) || rate < 0 || rate > 1)
    return { section: 'scoring', message: '最低得分率必须在 0 到 1 之间。' }
  if (!Number.isFinite(Number(draft.difficulty)) || Number(draft.difficulty) <= 0)
    return { section: 'scoring', message: '难度系数必须大于 0。' }
  if (draft.submissionLimit && !integerInRange(draft.submissionLimit, 0))
    return { section: 'scoring', message: '提交次数限制必须为非负整数。' }
  if (!isContainerChallenge(type)) return null
  if (draft.environment === EnvironmentType.Docker) {
    if (!draft.containerImage.trim()) return { section: 'environment', message: '请选择 Docker 模板或填写完整镜像引用。' }
    if (!integerInRange(draft.memoryLimit, 32) || !integerInRange(draft.cpuCount, 1) || !integerInRange(draft.storageLimit, 0))
      return { section: 'environment', message: '请填写有效的资源上限。内存至少 32 MB，CPU 配额至少 1，存储不能为负数。' }
    if (!validChallengePort(draft.exposePort))
      return { section: 'environment', message: '暴露端口必须在 1 到 65535 之间。' }
  } else if (draft.environment === EnvironmentType.WindowsVM && !draft.imageTemplateId) {
    return { section: 'environment', message: '请选择已就绪的 Windows 镜像模板。' }
  } else if (draft.environment === EnvironmentType.None) {
    return { section: 'environment', message: '容器题必须配置运行环境。' }
  }
  if (type === ChallengeType.DynamicContainer && !draft.flagTemplate.trim())
    return { section: 'environment', message: '动态容器题必须配置 Flag 模板。' }
  return null
}

export function challengeUpdatePayload(draft: ChallengeEditorDraft, type: ChallengeType): ChallengeUpdateModel {
  const container = isContainerChallenge(type)
  const environment = container ? draft.environment : EnvironmentType.None
  return {
    title: draft.title.trim(),
    content: draft.content,
    category: draft.category,
    hints: draft.hintsText.split('\n').map((hint) => hint.trim()).filter(Boolean),
    flagTemplate: type === ChallengeType.DynamicContainer ? draft.flagTemplate.trim() || null : null,
    isEnabled: draft.isEnabled,
    fileName: type === ChallengeType.DynamicAttachment ? draft.fileName.trim() || null : null,
    deadlineUtc: draft.deadline ? fromLocalDateTimeInput(draft.deadline) : null,
    submissionLimit: Number(draft.submissionLimit),
    containerImage: environment === EnvironmentType.Docker ? draft.containerImage.trim() : null,
    memoryLimit: container ? Number(draft.memoryLimit) : null,
    cpuCount: container ? Number(draft.cpuCount) : null,
    storageLimit: container ? Number(draft.storageLimit) : null,
    exposePort: environment === EnvironmentType.Docker ? Number(draft.exposePort) : null,
    networkMode: container ? draft.networkMode : null,
    enableTrafficCapture: container ? draft.enableTrafficCapture : false,
    disableBloodBonus: draft.disableBloodBonus,
    originalScore: Number(draft.originalScore),
    minScoreRate: Number(draft.minScoreRate),
    difficulty: Number(draft.difficulty),
    environment,
    imageTemplateId: environment === EnvironmentType.WindowsVM ? draft.imageTemplateId : null,
  }
}
