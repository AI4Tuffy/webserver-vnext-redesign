import { Save } from 'lucide-react'
import { ChangeEvent, FormEvent, useState } from 'react'
import { ProfileUpdateModel } from '@Api'
import { DataState, SectionHeader, TextAreaField, TextField } from '../../shared'
import { ActionButton, InlineFeedback } from '../../shared/Interaction'
import { errorMessage } from '../../shared/errors'
import { useCurrentAccount } from '../account/useCurrentAccount'
import { ProfileAvatar } from './ProfileAvatar'
import styles from './SettingsPage.module.css'
import { settingsApi } from './settingsApi'

type ProfileSection = 'avatar' | 'profile' | 'email'

export function ProfileSettings() {
  const account = useCurrentAccount()
  const [draft, setDraft] = useState<ProfileUpdateModel>({})
  const [emailDraft, setEmail] = useState<string>()
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [saving, setSaving] = useState<ProfileSection | null>(null)
  const [feedback, setFeedback] = useState<{
    target: ProfileSection
    tone: 'success' | 'danger'
    message: string
  } | null>(null)

  if (!account.user && !account.error) return <DataState loading title="资料加载中" />
  if (!account.user) return <DataState description="请先登录后再修改账户资料。" title="需要登录" />

  // 上传头像也会刷新账户信息，已输入的资料和邮箱草稿应继续保留。
  const model: ProfileUpdateModel = {
    userName: account.user.userName,
    bio: account.user.bio,
    phone: account.user.phone,
    realName: account.user.realName,
    stdNumber: account.user.stdNumber,
    ...draft,
  }
  const email = emailDraft ?? account.user.email ?? ''
  const updateField =
    (field: keyof ProfileUpdateModel) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.currentTarget.value
      setDraft((current) => ({ ...current, [field]: value }))
    }

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving('profile')
    setFeedback(null)
    try {
      await settingsApi.updateProfile(model)
      await account.mutate()
      setDraft((current) => (current === draft ? {} : current))
      setFeedback({ target: 'profile', tone: 'success', message: '个人资料已保存。' })
    } catch (error) {
      setFeedback({ target: 'profile', tone: 'danger', message: errorMessage(error, '个人资料保存失败。') })
    } finally {
      setSaving(null)
    }
  }

  const uploadAvatar = async () => {
    if (!avatarFile) return
    setSaving('avatar')
    setFeedback(null)
    try {
      await settingsApi.uploadAvatar(avatarFile)
      await account.mutate()
      setAvatarFile(null)
      setFeedback({ target: 'avatar', tone: 'success', message: '头像已更新。' })
    } catch (error) {
      setFeedback({ target: 'avatar', tone: 'danger', message: errorMessage(error, '头像上传失败。') })
    } finally {
      setSaving(null)
    }
  }

  const changeEmail = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !email.trim() || email.trim() === account.user?.email) return
    setSaving('email')
    setFeedback(null)
    try {
      const confirmationSent = await settingsApi.changeEmail(email.trim())
      setFeedback({
        target: 'email',
        tone: 'success',
        message: confirmationSent ? '确认邮件已发送，请完成邮箱验证。' : '邮箱变更请求已提交。',
      })
    } catch (error) {
      setFeedback({ target: 'email', tone: 'danger', message: errorMessage(error, '邮箱变更请求失败。') })
    } finally {
      setSaving(null)
    }
  }

  const feedbackFor = (target: ProfileSection) =>
    feedback?.target === target ? <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback> : null

  return (
    <div className={styles.settingsContent}>
      <SectionHeader title="公开资料" description="头像、用户名和个人简介会在平台内展示。" />
      <ProfileAvatar
        avatar={account.user.avatar}
        avatarFile={avatarFile}
        disabled={Boolean(saving)}
        loading={saving === 'avatar'}
        onSelect={setAvatarFile}
        onUpload={uploadAvatar}
      />
      {feedbackFor('avatar')}
      <form className={styles.form} onSubmit={(event) => void saveProfile(event)}>
        <TextField
          autoComplete="username"
          label="用户名"
          maxLength={15}
          minLength={3}
          onChange={updateField('userName')}
          required
          value={model.userName ?? ''}
        />
        <TextAreaField
          label="个人简介"
          maxLength={128}
          onChange={updateField('bio')}
          rows={4}
          value={model.bio ?? ''}
        />
        <fieldset className={styles.privateFields}>
          <legend className={styles.legend}>内部资料</legend>
          <div className={styles.formGrid}>
            <TextField
              autoComplete="name"
              label="真实姓名"
              maxLength={128}
              onChange={updateField('realName')}
              value={model.realName ?? ''}
            />
            <TextField label="学号" maxLength={64} onChange={updateField('stdNumber')} value={model.stdNumber ?? ''} />
            <TextField
              autoComplete="tel"
              label="手机号"
              onChange={updateField('phone')}
              type="tel"
              value={model.phone ?? ''}
            />
          </div>
        </fieldset>
        {feedbackFor('profile')}
        <div className={styles.formActions}>
          <ActionButton
            loading={saving === 'profile'}
            disabled={Boolean(saving)}
            icon={<Save size={16} />}
            tone="primary"
            type="submit"
          >
            保存资料
          </ActionButton>
        </div>
      </form>
      <form className={styles.emailSection} onSubmit={(event) => void changeEmail(event)}>
        <div className={styles.emailControl}>
          <TextField autoComplete="email" label="登录邮箱" onValueChange={setEmail} type="email" value={email} />
          <ActionButton
            disabled={Boolean(saving) || !email.trim() || email.trim() === account.user.email}
            loading={saving === 'email'}
            type="submit"
          >
            申请变更
          </ActionButton>
        </div>
        <p className={styles.avatarHint}>修改后需要通过新邮箱完成确认。</p>
        {feedbackFor('email')}
      </form>
    </div>
  )
}
