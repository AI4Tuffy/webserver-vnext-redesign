import { Plug } from 'lucide-react'
import { useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import useSWR, { useSWRConfig } from 'swr'
import { ActionButton, DataState, InlineFeedback, PageHeader, PageShell } from '../../shared'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { useCurrentAccount } from '../account/useCurrentAccount'
import { NetlabConnectionDialog } from './NetlabConnectionDialog'
import { NetlabWorkspace } from './NetlabWorkspace'
import styles from './NetlabWorkspace.module.css'
import { netlabApi, type WorkspaceTarget } from './api/netlabApi'

export function TeamLabPage() {
  const { isAdmin } = useCurrentAccount()
  const connection = useSWR(isAdmin ? 'netlab:connection' : null, netlabApi.connection, { revalidateOnFocus: false })
  const [connecting, setConnecting] = useState(false)
  const trigger = useRef<HTMLSpanElement>(null)
  const { mutate } = useSWRConfig()
  const route = useParams()['*'] || ''
  const [search] = useSearchParams()
  const section: WorkspaceTarget['section'] =
    route === 'templates' ? 'templates' : route.startsWith('resources') ? 'resources' : 'environments'
  const environmentId = search.get('environment') || undefined
  const runtimeId = search.get('runtime') || undefined
  const needsSetup = isAdmin && connection.data?.configured === false
  useVNextPageTitle('组网环境')

  const settings = isAdmin ? (
    <span ref={trigger}>
      <ActionButton
        aria-haspopup="dialog"
        disabled={connection.isLoading}
        icon={<Plug aria-hidden size={16} />}
        onClick={() => setConnecting(true)}
        tone={needsSetup ? 'primary' : 'secondary'}
        type="button"
      >
        {needsSetup ? '连接底座' : '底座连接'}
      </ActionButton>
    </span>
  ) : null

  return (
    <PageShell variant="studio" className={styles.page}>
      <PageHeader actions={needsSetup ? null : settings} border={false} density="compact" title="组网环境" />
      {isAdmin && connection.error ? (
        <InlineFeedback tone="danger">无法读取底座连接配置，请稍后刷新重试。</InlineFeedback>
      ) : null}
      {needsSetup ? (
        <div className={styles.setup}>
          <DataState
            action={settings}
            title="尚未配置组网底座"
            description="请准备好底座地址、项目名称和访问令牌。配置后即可管理组网环境。"
          />
        </div>
      ) : (
        <NetlabWorkspace
          target={{ section: environmentId || runtimeId ? 'workbench' : section, environmentId, runtimeId }}
        />
      )}
      {isAdmin && connecting && (
        <NetlabConnectionDialog
          connection={connection.data}
          onClose={() => {
            setConnecting(false)
            // 首次保存后操作从空状态移到页头，等待挂载再将焦点还给当前按钮。
            window.requestAnimationFrame(() => trigger.current?.querySelector('button')?.focus())
          }}
          onSaved={async () => {
            await connection.mutate()
            await mutate((key) => Array.isArray(key) && key[0] === 'netlab:workspace')
          }}
        />
      )}
    </PageShell>
  )
}
