import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import {
  ActionButton,
  DataState,
  DataTable,
  FilterBar,
  InlineFeedback,
  PageShell,
  PopoverSelect,
  SearchInput,
  type DataColumn,
} from '../../../shared'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import type { GlobalInstanceItem } from '../api'
import { useAdminNodes } from '../nodes/useAdminNodes'
import { AdminSections } from '../shared/AdminSections'
import styles from '../shared/AdminTable.module.css'
import { AdminListState, AdminPageHeader } from '../shared/AdminWorkbench'
import { NodeResourceEntry } from '../shared/NodeResourceEntry'
import { TableDate, TableText } from '../shared/TableCells'
import { TableIdentity } from '../shared/TableIdentity'
import { useAdminLocalPage, useAdminQueryState } from '../shared/useAdminQueryState'
import { InstanceDetailDrawer, InstanceStatus } from './InstanceDetailDrawer'
import { instanceKindLabel, instanceOwnerLabel, matchesInstance, resourceKey } from './instancePresentation'
import { useAdminInstances } from './useAdminInstances'
import { useInstanceRemoval } from './useInstanceRemoval'

const sections = [
  { id: 'active', label: '运行中' },
  { id: 'history', label: '历史记录' },
] as const
const kinds = ['container', 'vm', 'pentest', 'teamlab']
const typeOptions = [
  { value: '', label: '全部类型' },
  ...kinds.map((value) => ({ value, label: instanceKindLabel(value) })),
]

export function AdminInstancesPage() {
  useVNextPageTitle('运行实例')
  const query = useAdminQueryState()
  const history = query.params.get('status') === 'history'
  const nodeId = query.params.get('node') || undefined
  const type = kinds.find((kind) => kind === query.params.get('type')) ?? ''
  const search = query.params.get('q') ?? ''
  const keyword = search.trim().toLowerCase()
  const nodes = useAdminNodes()
  const request = useAdminInstances(nodes.nodes, nodes.error, { status: history ? 'history' : 'active', nodeId })
  const { inventory } = request
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const items = inventory?.items
  const selected = items?.find((item) => resourceKey(item) === selectedKey)
  const page = useAdminLocalPage(
    items?.filter((item) => matchesInstance(item, keyword, type)),
    query,
    20
  )
  const legacy = inventory?.source === 'legacy-containers'
  const nodeOptions = (nodes.nodes ?? []).map((node) => ({ value: node.id, label: node.name }))
  const missingNode = nodeId && nodes.nodes && !nodes.nodes.some((node) => node.id === nodeId)

  function refresh() {
    return Promise.all([nodes.mutate(), request.mutate()])
  }
  const { isPending, remove } = useInstanceRemoval(history ? undefined : inventory, refresh)

  const columns: DataColumn<GlobalInstanceItem>[] = [
    {
      id: 'name',
      header: '实例',
      cellClassName: styles.name,
      render: (item) => (
        <TableIdentity title={item.name} detail={'#' + item.id + ' · ' + instanceKindLabel(item.kind)} />
      ),
    },
    {
      id: 'owner',
      header: '所有者',
      visibility: 'desktop',
      render: (item) => <TableText value={instanceOwnerLabel(item)} />,
    },
    {
      id: 'node',
      header: '所属节点',
      visibility: 'tablet',
      render: (item) => <TableText value={item.nodeName} />,
    },
    {
      id: 'start',
      header: '开始时间',
      visibility: 'wide',
      render: (item) => <TableDate value={item.startedAt} />,
    },
    {
      id: 'time',
      header: history ? '停止时间' : '到期时间',
      visibility: 'desktop',
      render: (item) => <TableDate value={history ? item.stoppedAt : item.expectedStopAt} />,
    },
    {
      id: 'status',
      header: '状态',
      width: 'compact',
      render: (item) => <InstanceStatus instance={item} pending={!history && isPending(item)} />,
    },
  ]
  if (!history && items?.some((item) => item.entry || item.ip)) {
    columns.push({
      id: 'entry',
      header: '入口',
      width: 'compact',
      visibility: 'wide',
      render: (item) => <NodeResourceEntry resource={item} />,
    })
  }

  return (
    <PageShell>
      <AdminPageHeader
        title="运行实例"
        actions={
          <>
            <AdminSections
              label="实例状态范围"
              sections={sections}
              section={history ? 'history' : 'active'}
              onChange={(status) => query.update({ status: status === 'active' ? null : status })}
            />
            <ActionButton icon={<RefreshCw size={16} />} onClick={refresh}>
              刷新资源
            </ActionButton>
          </>
        }
      />
      <FilterBar layout="search">
        <SearchInput
          shape="rounded"
          label="搜索运行实例"
          placeholder="搜索实例、所有者、节点或入口"
          value={search}
          onValueChange={(q) => query.update({ q }, { replace: true })}
        />
        <PopoverSelect
          label="实例类型"
          shape="rounded"
          value={type}
          options={typeOptions}
          onChange={(type) => query.update({ type })}
        />
        <PopoverSelect
          label="所属节点"
          shape="rounded"
          value={nodeId ?? ''}
          options={[{ value: '', label: history ? '请选择节点' : '全部节点' }, ...nodeOptions]}
          onChange={(node) => query.update({ node })}
        />
      </FilterBar>
      {legacy && <InlineFeedback>节点资源不可用，当前仅显示传统比赛容器，无法按节点区分。</InlineFeedback>}
      {!!inventory?.failures.length && (
        <InlineFeedback tone="danger">
          部分节点读取失败，列表未包含{inventory.failures.map((f) => f.nodeName).join('、')}。
        </InlineFeedback>
      )}
      {history && !nodeId && !nodes.error ? (
        <DataState title="选择节点查看历史" description="在所属节点中选择要查看的节点。" />
      ) : missingNode ? (
        <DataState
          title="所选节点不可用"
          description="请重新选择节点。"
          action={<ActionButton onClick={() => query.update({ node: null })}>清除节点筛选</ActionButton>}
        />
      ) : (
        <AdminListState
          name="运行实例"
          request={{
            data: inventory,
            error: request.error,
            mutate: refresh,
          }}
          pagination={{ page: page.page, pageCount: page.pageCount, onPageChange: query.setPage }}
        >
          <DataTable
            caption="全域运行实例"
            columns={columns}
            rows={page.rows}
            rowKey={resourceKey}
            emptyTitle="没有符合条件的运行实例"
            emptyDescription="调整类型、节点或关键词后重试。"
            onRowClick={(item) => setSelectedKey(resourceKey(item))}
          />
        </AdminListState>
      )}
      {selected && (
        <InstanceDetailDrawer
          key={resourceKey(selected)}
          instance={selected}
          destroyPending={!history && isPending(selected)}
          onClose={() => setSelectedKey(null)}
          onDestroy={history ? undefined : () => remove(selected)}
        />
      )}
    </PageShell>
  )
}
