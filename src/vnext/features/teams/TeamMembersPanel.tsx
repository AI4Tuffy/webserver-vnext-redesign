import { Crown, UserMinus } from 'lucide-react'
import { Link } from 'react-router'
import type { TeamInfoModel } from '@Api'
import { ActionMenu, DataTable, SectionHeader, SurfaceCard, StatusBadge, type DataColumn } from '../../shared'
import { MemberAvatar } from './TeamAvatar'
import type { TeamConfirmation } from './TeamConfirmationDialog'
import styles from './TeamPanels.module.css'

type Member = NonNullable<TeamInfoModel['members']>[number]

export function TeamMembersPanel({
  team,
  isCaptain,
  onConfirm,
}: {
  team: TeamInfoModel
  isCaptain: boolean
  onConfirm: (confirmation: TeamConfirmation) => void
}) {
  const columns: DataColumn<Member>[] = [
    {
      id: 'member',
      header: '成员',
      render: (member) => (
        <div className={styles.person}>
          <MemberAvatar name={member.userName} src={member.avatar} />
          <span className={styles.personCopy}>
            {member.id ? (
              <Link className={styles.personLink} to={`/users/${member.id}`}>
                {member.userName || '未命名用户'}
              </Link>
            ) : (
              member.userName || '未命名用户'
            )}
            {member.bio && <small className={styles.note}>{member.bio}</small>}
          </span>
        </div>
      ),
    },
    {
      id: 'role',
      header: '角色',
      align: 'right',
      render: (member) => <StatusBadge>{member.captain ? '队长' : '成员'}</StatusBadge>,
    },
  ]
  if (isCaptain)
    columns.push({
      id: 'actions',
      header: '操作',
      align: 'right',
      render(member) {
        const userId = member.id
        if (!userId || member.captain) return null
        const memberName = member.userName || '该成员'
        return (
          <ActionMenu
            label={`${memberName}的成员操作`}
            items={[
              {
                label: '转让队长',
                icon: <Crown size={15} />,
                onSelect: () => onConfirm({ kind: 'transfer', userId, memberName }),
              },
              {
                label: '移除成员',
                icon: <UserMinus size={15} />,
                danger: true,
                onSelect: () => onConfirm({ kind: 'kick', userId, memberName }),
              },
            ]}
          />
        )
      },
    })
  return (
    <SurfaceCard className={styles.panel}>
      <SectionHeader title="成员名册" />
      <DataTable
        caption="成员名册"
        rows={team.members ?? []}
        rowKey={(member) => member.id ?? member.userName ?? ''}
        columns={columns}
        emptyTitle="暂无成员资料"
      />
    </SurfaceCard>
  )
}
