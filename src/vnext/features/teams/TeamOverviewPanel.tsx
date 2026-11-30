import { ArrowRight, Clipboard, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { TeamInfoModel } from '@Api'
import {
  ActionButton,
  HairlineList,
  InlineFeedback,
  SectionHeader,
  SurfaceCard,
  VNextConfirmDialog,
} from '../../shared'
import { MemberAvatar } from './TeamAvatar'
import styles from './TeamOverviewPanel.module.css'

interface TeamOverviewPanelProps {
  team: TeamInfoModel
  isCaptain: boolean
  inviteCode?: string
  inviteError?: unknown
  submitting: boolean
  onRefreshInviteCode: () => Promise<boolean>
  onRetryInvite: () => void
  onShowMembers: () => void
}

export function TeamOverviewPanel({
  team,
  isCaptain,
  inviteCode,
  inviteError,
  submitting,
  onRefreshInviteCode,
  onRetryInvite,
  onShowMembers,
}: TeamOverviewPanelProps) {
  const [refreshOpen, setRefreshOpen] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'copied' | 'failed' | null>(null)
  const members = team.members ?? []
  async function copyInvite() {
    if (!inviteCode) return
    try {
      await navigator.clipboard.writeText(inviteCode)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  return (
    <div className={styles.overview} data-invite={isCaptain || undefined}>
      <SurfaceCard>
        <SectionHeader
          title="成员名册"
          actions={
            <ActionButton icon={<ArrowRight size={15} />} onClick={onShowMembers} size="sm" tone="ghost">
              查看全部
            </ActionButton>
          }
        />
        {members.length ? (
          <HairlineList aria-label="成员预览">
            {members.slice(0, 6).map((member) => {
              const name = member.userName || '未命名用户'
              const contents = (
                <>
                  <MemberAvatar name={name} src={member.avatar} />
                  <span className={styles.memberName}>{name}</span>
                  <span className={styles.memberRole}>{member.captain ? '队长' : '成员'}</span>
                </>
              )
              return (
                <li className={styles.member} key={member.id ?? member.userName}>
                  {member.id ? (
                    <Link className={styles.memberRow} to={`/users/${member.id}`}>
                      {contents}
                    </Link>
                  ) : (
                    <span className={styles.memberRow}>{contents}</span>
                  )}
                </li>
              )
            })}
          </HairlineList>
        ) : (
          <p className={styles.note}>暂无成员资料。</p>
        )}
      </SurfaceCard>
      {isCaptain && (
        <SurfaceCard tone="stone">
          <SectionHeader title="邀请成员" description="将邀请码发给要加入战队的人。" />
          <div className={styles.invite}>
            {inviteError ? (
              <>
                <InlineFeedback tone="danger">邀请码读取失败。</InlineFeedback>
                <ActionButton onClick={onRetryInvite} tone="ghost">
                  重试
                </ActionButton>
              </>
            ) : inviteCode ? (
              <>
                <input
                  aria-label="邀请码"
                  className={styles.inviteCode}
                  onFocus={(event) => event.currentTarget.select()}
                  readOnly
                  type="text"
                  value={inviteCode}
                />
                <div className={styles.actions}>
                  <ActionButton
                    disabled={submitting}
                    icon={<Clipboard size={15} />}
                    onClick={copyInvite}
                    shape="pill"
                    size="sm"
                  >
                    复制
                  </ActionButton>
                  <ActionButton
                    disabled={submitting}
                    icon={<RefreshCw size={15} />}
                    onClick={() => setRefreshOpen(true)}
                    shape="pill"
                    size="sm"
                    tone="ghost"
                  >
                    刷新邀请码
                  </ActionButton>
                </div>
                {copyStatus && (
                  <InlineFeedback tone={copyStatus === 'copied' ? 'success' : 'danger'}>
                    {copyStatus === 'copied' ? '已复制邀请码。' : '复制失败，可手动选择并复制邀请码。'}
                  </InlineFeedback>
                )}
              </>
            ) : (
              <p className={styles.note} role="status">
                正在读取邀请码…
              </p>
            )}
          </div>
          <VNextConfirmDialog
            open={refreshOpen}
            title="刷新邀请码？"
            confirmLabel="确认刷新"
            tone="primary"
            message="刷新后，之前分享的邀请码会立即失效。"
            onClose={() => setRefreshOpen(false)}
            onConfirm={async () => {
              setCopyStatus(null)
              const refreshed = await onRefreshInviteCode()
              setRefreshOpen(false)
              return refreshed
            }}
          />
        </SurfaceCard>
      )}
    </div>
  )
}
