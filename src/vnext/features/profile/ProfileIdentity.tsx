import { CalendarDays, Edit3, GraduationCap, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import {
  ActionLink, EditorialPlate, HairlineItem, HairlineList, PageHeader, SectionHeader, StatusBadge,
} from '../../shared'
import { roleLabel } from '../account/useCurrentAccount'
import { ProfileJournalArt } from './ProfileJournalArt'
import styles from './UserProfilePage.module.css'
import type { PublicUserProfile, UserPrivateOverview, UserProfileMetrics } from './api/userProfileApi'

function formatJoinDate(value: number) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long' }).format(value)
}

export function ProfileIdentity({ profile, isOwnProfile }: { profile: PublicUserProfile; isOwnProfile: boolean }) {
  const [failed, setFailed] = useState<string>()
  const initials = Array.from(profile.userName.trim()).slice(0, 2).join('').toUpperCase()
  return (
    <div className={styles.identity}>
      <EditorialPlate className={styles.plate} aspect="auto" framed={false} slot="profile-journal">
        <ProfileJournalArt name={profile.userName} />
        <span className={styles.face}>
          {profile.avatar && profile.avatar !== failed ? (
            <img alt="" className={styles.photo} src={profile.avatar} onError={() => setFailed(profile.avatar ?? undefined)} />
          ) : initials}
        </span>
      </EditorialPlate>
      <PageHeader
        border={false}
        title={profile.userName}
        description={profile.bio || undefined}
        titleAccessory={<StatusBadge>{roleLabel(profile.role)}</StatusBadge>}
      />
      <div className={styles.links}>
        <span className={styles.joinDate}>
          <CalendarDays aria-hidden size={16} />{formatJoinDate(profile.registeredAt)}加入平台
        </span>
        {profile.publicTeam && (
          <Link className={styles.teamLink} to={`/teams?team=${profile.publicTeam.id}`}>
            <Users aria-hidden size={16} />{profile.publicTeam.name}
          </Link>
        )}
        {isOwnProfile && <ActionLink icon={<Edit3 aria-hidden size={15} />} to="/settings/profile">编辑资料</ActionLink>}
      </div>
    </div>
  )
}

function Numbers({ items }: { items: [string, number][] }) {
  return (
    <dl className={styles.numbers}>
      {items.map(([label, value]) => (
        <div className={styles.number} key={label}>
          <dt>{label}</dt>
          <dd className={styles.figure}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ProfileFacts({
  profile, metrics, overviewFailed, privateOverview, isOwnProfile,
}: {
  profile: PublicUserProfile
  metrics?: UserProfileMetrics
  overviewFailed: boolean
  privateOverview?: UserPrivateOverview
  isOwnProfile: boolean
}) {
  return (
    <div className={styles.factsRail}>
      <section className={styles.subsection}>
        <SectionHeader title={isOwnProfile ? '我的学习摘要' : '学习摘要'} />
        {metrics ? (
          <Numbers items={[['累计解题', metrics.solved], ['参赛场次', metrics.gameCount], ['课程', metrics.courseCount]]} />
        ) : (
          <p className={styles.panelStatus} role="status">
            {overviewFailed ? '学习摘要暂时无法读取。' : '正在读取学习摘要…'}
          </p>
        )}
        {isOwnProfile && privateOverview && (
          <>
            <p className={styles.privateNote}>仅自己可见</p>
            <Numbers items={[
              ['学习中', privateOverview.learningCourses], ['已完成', privateOverview.completedCourses],
              ['理论交卷', privateOverview.submittedTheoryAssignments],
            ]} />
          </>
        )}
      </section>
      {profile.taughtCourses.length > 0 && (
        <section className={styles.subsection}>
          <SectionHeader title="授课课程" />
          <HairlineList aria-label="授课课程">
            {profile.taughtCourses.map((course) => (
              <HairlineItem
                key={course.id}
                leading={<GraduationCap size={16} />}
                title={course.title}
                to={`/training/courses/${course.id}`}
              />
            ))}
          </HairlineList>
        </section>
      )}
    </div>
  )
}
