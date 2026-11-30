import { Save, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ActionButton, EditorSection, SurfaceCard, TextAreaField, TextField } from '../../shared'
import type { TeamConfirmation } from './TeamConfirmationDialog'
import styles from './TeamPanels.module.css'

interface TeamSettingsPanelProps {
  editName: string
  editBio: string
  avatarFile: File | null
  submitting: boolean
  onEditName: (value: string) => void
  onEditBio: (value: string) => void
  onAvatarFile: (file: File | null) => void
  onSave: () => Promise<void>
  onUploadAvatar: () => Promise<void>
  onConfirm: (confirmation: TeamConfirmation) => void
}

export function TeamSettingsPanel({
  editName,
  editBio,
  avatarFile,
  submitting,
  onEditName,
  onEditBio,
  onAvatarFile,
  onSave,
  onUploadAvatar,
  onConfirm,
}: TeamSettingsPanelProps) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!avatarFile && input.current) input.current.value = ''
  }, [avatarFile])
  return (
    <SurfaceCard className={styles.panel}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (editName.trim() && !submitting) void onSave()
        }}
      >
        <EditorSection title="战队资料">
          <TextField label="战队名称" maxLength={20} required value={editName} onValueChange={onEditName} />
          <TextAreaField label="战队简介" maxLength={72} rows={3} value={editBio} onValueChange={onEditBio} />
          <div className={styles.actions}>
            <ActionButton
              icon={<Save size={15} />}
              disabled={submitting || !editName.trim()}
              shape="pill"
              tone="primary"
              type="submit"
            >
              保存资料
            </ActionButton>
          </div>
        </EditorSection>
      </form>
      <EditorSection title="战队头像">
        <div className={styles.actions}>
          <label className={styles.fileButton}>
            选择图片
            <input
              accept="image/*"
              className={styles.fileInput}
              disabled={submitting}
              onChange={(event) => onAvatarFile(event.currentTarget.files?.[0] ?? null)}
              ref={input}
              type="file"
            />
          </label>
          {avatarFile && <span className={styles.note}>{avatarFile.name}</span>}
          <ActionButton
            disabled={!avatarFile || submitting}
            icon={<Upload size={15} />}
            onClick={onUploadAvatar}
            shape="pill"
          >
            上传
          </ActionButton>
        </div>
      </EditorSection>
      <EditorSection title="删除战队" description="删除后，战队和成员关系将无法恢复。">
        <div className={styles.actions}>
          <ActionButton
            disabled={submitting}
            icon={<Trash2 size={15} />}
            onClick={() => onConfirm({ kind: 'delete' })}
            shape="pill"
            tone="danger"
          >
            删除战队
          </ActionButton>
        </div>
      </EditorSection>
    </SurfaceCard>
  )
}
