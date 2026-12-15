import useSWR from 'swr'
import { ImageStatus, ImageType, OSType } from '@Api'
import { imageTemplateAdminApi } from '../api'

export interface AdminImageFilters {
  search?: string
  imageType?: ImageType
  osType?: OSType
}

const API_PAGE_SIZE = 100

async function fetchAllImages(filters: AdminImageFilters) {
  const first = await imageTemplateAdminApi.list({ ...filters, page: 1, pageSize: API_PAGE_SIZE })
  const items = [...first.items]
  const pages = Math.ceil(first.total / API_PAGE_SIZE)

  for (let page = 2; page <= pages; page += 1) {
    const response = await imageTemplateAdminApi.list({ ...filters, page, pageSize: API_PAGE_SIZE })
    items.push(...response.items)
  }
  return items
}

export function useAdminImages(filters: AdminImageFilters, enabled = true) {
  const result = useSWR(
    enabled ? ['vnext:admin:images', filters.search ?? '', filters.imageType ?? 'all', filters.osType ?? 'all'] : null,
    () => fetchAllImages(filters),
    {
      revalidateOnFocus: false,
      refreshInterval: (data) =>
        data?.some((template) => template.status === ImageStatus.Importing || template.status === ImageStatus.Deleting)
          ? 5_000
          : 0,
    }
  )

  return {
    images: result.data,
    error: result.error,
    isLoading: enabled && !result.data && !result.error,
    isRefreshing: result.isValidating,
    mutate: result.mutate,
  }
}

export function useDockerRegistry() {
  const result = useSWR('vnext:admin:docker-registry', () => imageTemplateAdminApi.registry(), {
    revalidateOnFocus: false,
    refreshInterval: 60_000,
  })
  return {
    registry: result.data,
    error: result.error,
    isLoading: !result.data && !result.error,
    mutate: result.mutate,
  }
}

export function formatBytes(value: number) {
  if (!value) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

export function formatAdminTime(value: number | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(value)
}
