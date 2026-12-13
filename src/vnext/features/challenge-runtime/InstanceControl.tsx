import { Clock3, Monitor, Play, RefreshCw, RotateCcw, Server, Trash2 } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { ContainerEntryStatus } from '@Api'
import { ActionButton, InlineFeedback, VNextConfirmDialog } from '../../shared/Interaction'
import { SectionHeader, StatusBadge } from '../../shared/Primitives'
import { InstanceConnection } from './InstanceConnection'
import styles from './InstanceControl.module.css'
import type { RuntimeInstanceController, RuntimeInstancePhase } from './types'

export const phaseLabels: Record<RuntimeInstancePhase, string> = {
  idle: '未创建',
  queued: '调度排队',
  provisioning: '正在准备',
  running: '运行中',
  extending: '正在延期',
  stopping: '正在销毁',
  failed: '状态异常',
}

export function RemainingTime({ target, ticking }: { target: number | null; ticking: boolean }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!target || !ticking) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [target, ticking])
  if (!target) return <>--:--:--</>
  const seconds = Math.max(0, Math.floor((target - now) / 1000))
  return (
    <>
      {[Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':')}
    </>
  )
}

export function InstanceControl({
  controller,
  presentation = 'default',
}: {
  controller: RuntimeInstanceController
  presentation?: 'default' | 'workbench' | 'lab'
}) {
  const titleId = useId()
  const [confirmReset, setConfirmReset] = useState(false)
  const { kind, phase, busy, vmStatus } = controller
  if (kind === 'none') return null

  const running = phase === 'running' || phase === 'extending'
  const waiting = phase === 'queued' || phase === 'provisioning'
  const idle = phase === 'idle' || phase === 'failed'
  const queue = vmStatus?.queue
  const stage = vmStatus?.stageMessage
  const failedEntry = controller.entryStatus === ContainerEntryStatus.Error && controller.closeTime !== null

  return (
    <section aria-labelledby={titleId} className={styles.section} data-presentation={presentation}>
      <SectionHeader
        title={<span id={titleId}>{kind === 'windows' ? 'Windows 靶机' : 'Docker 实例'}</span>}
        actions={
          <StatusBadge tone={running ? 'success' : phase === 'failed' ? 'warning' : 'neutral'}>
            {phaseLabels[phase]}
          </StatusBadge>
        }
      />
      {controller.error && <InlineFeedback tone="danger">{controller.error}</InlineFeedback>}
      {phase === 'stopping' && <InlineFeedback>正在销毁实例，完成后访问入口会关闭。</InlineFeedback>}

      {idle || waiting ? (
        <div className={styles.stagePanel}>
          <div className={styles.stageSummary} role={waiting ? 'status' : undefined}>
            <span aria-hidden="true" className={styles.stageMark}>
              {waiting ? (
                <span className={styles.queueSignal}>
                  <i className={styles.queueBar} />
                  <i className={styles.queueBar} />
                  <i className={styles.queueBar} />
                </span>
              ) : kind === 'windows' ? (
                <Monitor size={19} />
              ) : (
                <Server size={19} />
              )}
            </span>
            <div className={styles.stageCopy}>
              <strong className={styles.stageTitle}>
                {waiting
                  ? stage || (phase === 'queued' ? '等待调度资源' : '正在准备运行环境')
                  : phase === 'failed'
                    ? '实例未能就绪'
                    : '当前没有运行实例'}
              </strong>
              {waiting && (queue?.queuePosition || queue?.targetNodeName) ? (
                <span className={styles.queueMeta}>
                  {queue.queuePosition ? <span>队列位置 {queue.queuePosition}</span> : null}
                  {queue.targetNodeName && <span>目标节点 {queue.targetNodeName}</span>}
                </span>
              ) : null}
            </div>
          </div>
          <div className={styles.actions}>
            {waiting || failedEntry ? (
              <ActionButton icon={<RefreshCw size={15} />} onClick={() => controller.refresh()} shape="pill" type="button">
                刷新状态
              </ActionButton>
            ) : (
              <ActionButton
                disabled={busy}
                icon={<Play size={15} />}
                onClick={() => controller.create()}
                shape="pill"
                tone={presentation === 'workbench' ? 'secondary' : 'primary'}
                type="button"
              >
                {phase === 'failed' ? '重新创建' : '创建实例'}
              </ActionButton>
            )}
            {idle && failedEntry && (
              <ActionButton
                disabled={busy}
                icon={<Trash2 size={15} />}
                onClick={() => controller.destroy()}
                shape="pill"
                tone="danger"
                type="button"
              >
                销毁实例
              </ActionButton>
            )}
          </div>
        </div>
      ) : (
        <>
          <dl className={styles.metrics}>
            <div className={styles.metric}>
              <dt className={styles.metricLabel}>剩余时间</dt>
              <dd className={styles.metricValue}>
                {kind === 'docker' ? <RemainingTime target={controller.closeTime} ticking={running} /> : '由平台管理'}
              </dd>
            </div>
            {stage && (
              <div className={styles.metric}>
                <dt className={styles.metricLabel}>部署阶段</dt>
                <dd className={styles.stageTitle}>{stage}</dd>
              </div>
            )}
          </dl>
          <InstanceConnection controller={controller} showCopyAddress={presentation === 'workbench'} />
          <div className={styles.actions}>
            {kind === 'docker' && (
              <ActionButton
                disabled={phase !== 'running' || busy}
                loading={phase === 'extending'}
                loadingLabel="正在延期"
                icon={<Clock3 size={15} />}
                onClick={() => controller.extend()}
                shape="pill"
                type="button"
              >
                {presentation === 'workbench' ? '续期' : '延长时间'}
              </ActionButton>
            )}
            {controller.reset && (
              <ActionButton disabled={busy || !running} icon={<RotateCcw size={15} />} onClick={() => setConfirmReset(true)}
                shape="pill" type="button">
                重置
              </ActionButton>
            )}
            <ActionButton
              disabled={busy}
              loading={phase === 'stopping'}
              loadingLabel="正在销毁"
              icon={<Trash2 size={15} />}
              onClick={() => controller.destroy()}
              shape="pill"
              tone="danger"
              type="button"
            >
              销毁实例
            </ActionButton>
          </div>
        </>
      )}
      {confirmReset && controller.reset && (
        <VNextConfirmDialog
          confirmLabel="确认重置"
          message="将销毁本队当前实例并重新创建。当前实例中的文件与操作记录会丢失。"
          onClose={() => setConfirmReset(false)}
          onConfirm={controller.reset}
          open
          title="重置实例"
        />
      )}
    </section>
  )
}
