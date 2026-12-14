import { ChevronRight, Plus, Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GameType } from '@Api'
import {
  ActionButton, DataState, DataTable, FilterBar, PageShell, PaginationBar, SearchInput,
  PopoverSelect, StatusBadge, ToolbarGroup, type DataColumn,
} from '../../../shared'
import { errorMessage } from '../../../shared/errors'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import { AdminPageHeader } from '../shared/AdminWorkbench'
import { formatAdminDate } from '../shared/adminFormat'
import { useAdminLocalPage, useAdminQueryState } from '../shared/useAdminQueryState'
import { GameCreateDialog } from './GameCreateDialog'
import { GameImportDialog } from './GameImportDialog'
import { gameLifecycleMeta, gameTypeLabel, gameTypeOptions } from './gamePresentation'
import { useAdminGames } from './useAdminGames'
import styles from './AdminGamesPage.module.css'

const PAGE_SIZE = 30
type GameRow = NonNullable<ReturnType<typeof useAdminGames>['games']>[number]

const columns: DataColumn<GameRow>[] = [
  {
    id: 'game',
    header: '比赛',
    cellClassName: styles.gameColumn,
    render: game => (
      <div className={styles.gameIdentity}>
        <strong className={styles.name} title={game.title}>{game.title}</strong>
        <span className={styles.meta}>
          #{game.id} · {game.hidden ? '隐藏' : '公开'}
          <span className={styles.mobileType}> · {gameTypeLabel(game.gameType)}</span>
        </span>
      </div>
    ),
  },
  {
    id: 'type',
    header: '赛制',
    visibility: 'tablet',
    render: game => gameTypeLabel(game.gameType),
  },
  {
    id: 'time',
    header: '比赛时间',
    visibility: 'desktop',
    render: game => (
      <div className={styles.timeCell}>
        <time>{formatAdminDate(game.start, false)}</time>
        <span className={styles.meta}>至 {formatAdminDate(game.end, false)}</span>
      </div>
    ),
  },
  {
    id: 'status',
    header: '状态',
    width: 'compact',
    render: game => {
      const meta = gameLifecycleMeta(game.status)
      return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
    },
  },
  {
    id: 'open',
    header: null,
    width: 'compact',
    render: () => <ChevronRight aria-hidden className={styles.arrow} size={16} />,
  },
]

export function AdminGamesPage() {
  const navigate = useNavigate()
  const queryState = useAdminQueryState(PAGE_SIZE)
  const { params, update, setPage, getSearch } = queryState
  const [dialog, setDialog] = useState<'create' | 'import' | null>(null)
  const { games, error, isLoading, mutate } = useAdminGames()
  const query = params.get('q') ?? ''
  const type = params.get('type')
  const status = params.get('status')
  const visibility = params.get('visibility')
  const keyword = query.trim().toLocaleLowerCase('zh-CN')
  const matches = games?.filter(game =>
    (!type || (game.gameType ?? GameType.Jeopardy) === type)
    && (!status || game.status === status)
    && (!visibility || (game.hidden ? 'hidden' : 'public') === visibility)
    && (!keyword || `${game.title} ${game.summary ?? ''} #${game.id}`.toLocaleLowerCase('zh-CN').includes(keyword))
  )
  const { page, pageCount, rows } = useAdminLocalPage(matches, queryState, PAGE_SIZE)

  useVNextPageTitle('赛事管理')

  const openGame = (id: number) => navigate(`/admin/games/${id}/overview`, { state: { gameSearch: getSearch() } })
  const openNewGame = (id: number) => {
    setDialog(null)
    void mutate(undefined, { revalidate: false })
    openGame(id)
  }

  return (
    <PageShell className={styles.page}>
      <AdminPageHeader title="赛事管理" actions={
        <ToolbarGroup>
          <ActionButton icon={<Upload aria-hidden size={16} />} onClick={() => setDialog('import')} type="button">导入比赛</ActionButton>
          <ActionButton icon={<Plus aria-hidden size={16} />} onClick={() => setDialog('create')} tone="primary" type="button">创建比赛</ActionButton>
        </ToolbarGroup>
      } />
      <FilterBar layout="search">
        <SearchInput
          shape="rounded"
          label="搜索比赛"
          onValueChange={q => update({ q }, { replace: true })}
          placeholder="搜索名称、摘要或编号"
          value={query}
        />
        <PopoverSelect
          label="筛选赛制" shape="rounded" value={type ?? ''} onChange={type => update({ type })}
          options={[{ value: '', label: '赛制' }, ...gameTypeOptions]}
        />
        <PopoverSelect
          label="筛选比赛状态" shape="rounded" value={status ?? ''} onChange={status => update({ status })}
          options={[
            { value: '', label: '状态' }, { value: 'running', label: '进行中' },
            { value: 'scheduled', label: '未开始' }, { value: 'ended', label: '已结束' },
          ]}
        />
        <PopoverSelect
          label="筛选可见性" shape="rounded" value={visibility ?? ''} onChange={visibility => update({ visibility })}
          options={[{ value: '', label: '可见性' }, { value: 'public', label: '公开' }, { value: 'hidden', label: '隐藏' }]}
        />
      </FilterBar>
      {error ? (
        <DataState
          title="赛事列表加载失败"
          description={errorMessage(error, '请稍后重试。')}
          action={<ActionButton onClick={() => mutate()} type="button">重新加载</ActionButton>}
        />
      ) : isLoading ? (
        <DataState description="正在读取赛事信息。" loading title="赛事列表加载中" />
      ) : matches?.length ? (
        <div>
          <DataTable
            caption="赛事管理列表"
            columns={columns}
            onRowClick={game => openGame(game.id)}
            rowKey={game => game.id}
            rows={rows}
          />
          <PaginationBar onPageChange={setPage} page={page} pageCount={pageCount} total={matches.length} />
        </div>
      ) : games?.length ? (
        <DataState
          title="没有匹配的比赛"
          description="请调整关键词或筛选条件。"
          action={<ActionButton onClick={() => update({ q: null, type: null, status: null, visibility: null })} type="button">清空筛选</ActionButton>}
        />
      ) : (
        <DataState title="暂无比赛" description="可以创建新比赛或导入已有比赛。" />
      )}
      <GameCreateDialog onClose={() => setDialog(null)} onCreated={openNewGame} open={dialog === 'create'} />
      <GameImportDialog onClose={() => setDialog(null)} onImported={openNewGame} open={dialog === 'import'} />
    </PageShell>
  )
}
