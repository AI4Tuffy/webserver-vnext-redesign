import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { ImageType, OSType } from '@Api'
import { TextField } from '../../../shared/FormControls'
import { ActionButton, InlineFeedback, VNextDialog } from '../../../shared/Interaction'
import { errorMessage } from '../../../shared/errors'
import { imageTemplateAdminApi, type ImageTemplateSummary } from '../api'
import styles from './AdminImagesPage.module.css'

export function ImageRemoteAccessDialog({
  template,
  onClose,
}: {
  template: ImageTemplateSummary | null
  onClose: () => void
}) {
  const request = useSWR(template ? ['image-remote-access', template.id] : null, () =>
    imageTemplateAdminApi.remoteAccess(template!.id)
  )
  const [enabled, setEnabled] = useState(false)
  const [username, setUsername] = useState('')
  const [credential, setCredential] = useState('')
  const [clearCredential, setClearCredential] = useState(false)
  const [port, setPort] = useState(22)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<unknown>(null)

  useEffect(() => {
    if (!request.data) return
    setEnabled(request.data.enabled)
    setUsername(request.data.username ?? '')
    setCredential('')
    setClearCredential(false)
    setPort(
      template?.osType === OSType.Windows && !request.data.enabled && !request.data.hasCredential
        ? 3389
        : request.data.port
    )
  }, [request.data, template?.osType])

  const protocol =
    template?.imageType === ImageType.Docker ? 'containerTerminal' : template?.osType === OSType.Windows ? 'rdp' : 'ssh'
  const validPort = Number.isInteger(port) && port >= 1 && port <= 65535
  const needsCredential = enabled && protocol !== 'containerTerminal'
  const missingCredential = needsCredential && !request.data?.hasCredential && !credential.trim()
  const canSave =
    !saving &&
    !request.isLoading &&
    (protocol === 'containerTerminal' || !enabled || validPort) &&
    (!needsCredential || Boolean(username.trim())) &&
    !missingCredential

  const save = async () => {
    if (!template || !canSave) return
    setSaving(true)
    setFailure(null)
    try {
      await imageTemplateAdminApi.updateRemoteAccess(template.id, {
        enabled,
        protocol,
        port: protocol === 'containerTerminal' ? 1 : port,
        username: protocol === 'containerTerminal' ? null : username,
        credential: credential || null,
        clearCredential,
      })
      onClose()
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <VNextDialog
      eyebrow="REMOTE OPERATIONS"
      footer={
        <>
          <ActionButton disabled={saving} onClick={onClose} type="button">
            取消
          </ActionButton>
          <ActionButton
            disabled={!canSave}
            onClick={() => save()}
            tone="primary"
            type="button"
          >
            保存
          </ActionButton>
        </>
      }
      onClose={onClose}
      open={template !== null}
      title={template ? `配置 ${template.name} 的远程访问` : '配置远程访问'}
    >
      <div className={styles.remoteAccessForm}>
        {request.error ? (
          <InlineFeedback tone="danger">{errorMessage(request.error, '无法读取运维配置。')}</InlineFeedback>
        ) : null}
        {template?.imageType !== ImageType.Docker ? <InlineFeedback>设置会用于模板的新连接，已有环境也可能受影响。虚拟机内的账号和密码需单独修改。</InlineFeedback> : null}
        <label>
          <input checked={enabled} onChange={(event) => setEnabled(event.target.checked)} type="checkbox" />{' '}
          启用远程访问
        </label>
        {enabled && protocol !== 'containerTerminal' ? (
          <>
            <TextField label="端口" max={65535} min={1} onValueChange={(value) => setPort(Number(value))} type="number" value={port} />
            <TextField label="用户名" onValueChange={setUsername} value={username} />
            <TextField
              label={protocol === 'rdp' ? '密码' : '密码或私钥'}
              onValueChange={setCredential}
              placeholder={request.data?.hasCredential ? '留空保持现有凭据' : '首次启用必须填写'}
              type="password"
              value={credential}
            />
            {request.data?.hasCredential ? <label><input checked={clearCredential} onChange={(event) => setClearCredential(event.target.checked)} type="checkbox" /> 清除已保存凭据</label> : null}
          </>
        ) : null}
        {enabled && protocol === 'containerTerminal' ? <p>容器使用平台网页终端，不需要保存镜像账号。</p> : null}
        {failure ? <InlineFeedback tone="danger">{errorMessage(failure, '保存失败。')}</InlineFeedback> : null}
      </div>
    </VNextDialog>
  )
}
