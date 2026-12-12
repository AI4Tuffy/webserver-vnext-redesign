import { ImagePlus, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ActionButton } from '../../shared/Interaction'
import styles from './SettingsPage.module.css'

interface ProfileAvatarProps {
  avatar?: string | null
  avatarFile: File | null
  disabled: boolean
  loading: boolean
  onSelect: (file: File) => void
  onUpload: () => Promise<void>
}

export function ProfileAvatar({ avatar, avatarFile, disabled, loading, onSelect, onUpload }: ProfileAvatarProps) {
  const imageInput = useRef<HTMLInputElement>(null)
  const avatarHintId = useId()
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null)
      return undefined
    }
    const url = URL.createObjectURL(avatarFile)
    setAvatarPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [avatarFile])

  return (
    <section className={styles.avatarSection} aria-label="头像">
      <div className={styles.avatarPreview}>
        {avatarPreview || avatar ? (
          <img className={styles.avatarImage} alt="头像预览" src={avatarPreview || avatar || ''} />
        ) : (
          <UserRound size={28} />
        )}
      </div>
      <div className={styles.avatarControls}>
        <p className={styles.avatarHint} id={avatarHintId}>
          支持常见图片格式，文件不超过 3MB。
        </p>
        <div className={styles.avatarActions}>
          <input
            accept="image/*"
            aria-label="选择头像图片"
            hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              if (file) onSelect(file)
              event.currentTarget.value = ''
            }}
            ref={imageInput}
            type="file"
          />
          <ActionButton
            aria-describedby={avatarHintId}
            disabled={disabled}
            icon={<ImagePlus size={16} />}
            onClick={() => imageInput.current?.click()}
            type="button"
          >
            选择图片
          </ActionButton>
          <ActionButton disabled={!avatarFile || disabled} loading={loading} onClick={onUpload} type="button">
            上传头像
          </ActionButton>
        </div>
        {avatarFile && (
          <span className={styles.selectedImage} role="status">
            {avatarFile.name}
          </span>
        )}
      </div>
    </section>
  )
}
