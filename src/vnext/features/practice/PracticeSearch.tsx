import { ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { SearchInput } from '../../shared'
import { publicTags, type PracticeCatalog } from './usePracticeCatalog'
import styles from './PracticeSearch.module.css'

export function PracticeSearch({ catalog }: { catalog: PracticeCatalog }) {
  const { query, tags, choices, tagRows } = catalog
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const keyword = query.trim().toLowerCase()
  const matches = choices.filter((name) => name.toLowerCase().includes(keyword))
  const expanded = open && !tags.length && (!query || matches.length > 0)
  const tagLabel = publicTags(tags).join('、') || '知识点'
  const focusSearch = () => root.current?.querySelector('input')?.focus()

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <div
      className={styles.lookup}
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
          focusSearch()
        }
        if (tags.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
        event.preventDefault()
        setOpen(true)
        const items = Array.from(panel.current?.querySelectorAll('button') ?? [])
        const current = items.indexOf(event.target as HTMLButtonElement)
        if (current === 0 && event.key === 'ArrowUp') focusSearch()
        else if (current < 0) {
          const index = event.key === 'ArrowUp' ? -1 : 0
          requestAnimationFrame(() => Array.from(panel.current?.querySelectorAll('button') ?? []).at(index)?.focus())
        } else items[current + (event.key === 'ArrowUp' ? -1 : 1)]?.focus()
      }}
    >
      <SearchInput
        className={styles.search}
        label="搜索题目"
        placeholder={tags.length ? '在结果中搜索' : '搜索题名或知识点'}
        value={query}
        onValueChange={(value) => {
          setOpen(Boolean(value.trim()) && !tags.length)
          catalog.search(value)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) setOpen(false)
        }}
      />
      <button
        className={styles.trigger}
        type="button"
        aria-label={tags.length ? '移除筛选 · ' + tagLabel : '知识点'}
        aria-controls={tags.length ? undefined : id}
        aria-expanded={tags.length ? undefined : expanded}
        title={tagLabel}
        onClick={() => {
          if (tags.length) catalog.clearTags()
          setOpen(!tags.length && !expanded)
          focusSearch()
        }}
      >
        <span className={styles.caption}>{tagLabel}</span>
        {tags.length ? <X size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
      </button>
      <div className={styles.panel} id={id} hidden={!expanded}>
        <div className={styles.heading}>知识点索引 · {matches.length}</div>
        <div className={styles.options} ref={panel}>
          {expanded && matches.map((name) => {
            const row = tagRows.get(name)
            return (
              <button
                className={styles.option}
                key={name}
                onClick={() => {
                  setOpen(false)
                  focusSearch()
                  catalog.selectTag(name)
                }}
                type="button"
              >
                {name}
                {row && <span className={styles.meta}>{[...row.categories].join('、')}　{row.count} 题</span>}
              </button>
            )
          })}
          {!matches.length && <span className={styles.heading}>{catalog.isValidating ? '正在读取…' : '没有可选的知识点'}</span>}
        </div>
      </div>
    </div>
  )
}
