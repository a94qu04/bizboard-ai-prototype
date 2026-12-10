import type {
  Announcement,
  AnnouncementLevel,
  AnnouncementTargetTab,
} from '@/types/domain'

export interface AnnouncementLevelMeta {
  value: AnnouncementLevel
  label: string
  badgeClass: string
  cardBorderClass: string
}

export const ANNOUNCEMENT_LEVELS: Record<AnnouncementLevel, AnnouncementLevelMeta> = {
  urgent: {
    value: 'urgent',
    label: '🔴 緊急重要',
    badgeClass:
      'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-500/25 dark:text-rose-200 dark:border-rose-500/40',
    cardBorderClass:
      'border-rose-200/90 dark:border-rose-500/45',
  },
  warning: {
    value: 'warning',
    label: '🟡 營運提醒',
    badgeClass:
      'bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-500/25 dark:text-amber-200 dark:border-amber-500/40',
    cardBorderClass:
      'border-amber-200/90 dark:border-amber-500/45',
  },
  info: {
    value: 'info',
    label: '🔵 一般公告',
    badgeClass:
      'bg-sky-100 text-sky-800 border border-sky-200 dark:bg-sky-500/25 dark:text-sky-200 dark:border-sky-500/40',
    cardBorderClass:
      'border-slate-200 dark:border-slate-600',
  },
}

export const ANNOUNCEMENT_LEVEL_LIST: AnnouncementLevelMeta[] = [
  ANNOUNCEMENT_LEVELS.urgent,
  ANNOUNCEMENT_LEVELS.warning,
  ANNOUNCEMENT_LEVELS.info,
]

export const ANNOUNCEMENT_TARGET_TABS: {
  value: '' | AnnouncementTargetTab
  label: string
  shortLabel: string
}[] = [
  { value: '', label: '無關聯跳轉', shortLabel: '' },
  { value: 'products', label: '跳轉至【中台】', shortLabel: '前往【中台】' },
  { value: 'tasks', label: '跳轉至【任務】', shortLabel: '前往【任務】' },
  { value: 'crm', label: '跳轉至【客戶】', shortLabel: '前往【客戶】' },
]

/**
 * 取得今日 YYYY-MM-DD 格式字串（依本地時區）
 */
export function getTodayYmd(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * 依重要等級取得標準標籤文字
 */
export function getAnnouncementLevelLabel(level: AnnouncementLevel): string {
  return ANNOUNCEMENT_LEVELS[level]?.label ?? ANNOUNCEMENT_LEVELS.info.label
}

/**
 * 取得關聯工作區的按鈕文案
 */
export function getTargetTabActionLabel(targetTab?: AnnouncementTargetTab): string {
  if (!targetTab) return ''
  return ANNOUNCEMENT_TARGET_TABS.find((t) => t.value === targetTab)?.shortLabel ?? ''
}

/**
 * 向下相容正規化：確保舊版 LocalStorage 資料補齊 level / updatedAt / readByUserIds
 */
export function normalizeAnnouncement(
  raw: Partial<Announcement> & Pick<Announcement, 'id' | 'title' | 'content' | 'pinned' | 'author' | 'publishedAt'>
): Announcement {
  const inferredLevel: AnnouncementLevel =
    raw.level === 'urgent' || raw.level === 'warning' || raw.level === 'info'
      ? raw.level
      : raw.tag?.includes('重要') || raw.tag?.includes('緊急') || raw.tag?.includes('必讀')
        ? 'urgent'
        : raw.tag?.includes('提醒') || raw.tag?.includes('檔期')
          ? 'warning'
          : 'info'

  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,
    level: inferredLevel,
    pinned: Boolean(raw.pinned),
    author: raw.author,
    publishedAt: raw.publishedAt,
    updatedAt: raw.updatedAt || raw.publishedAt,
    expiresAt: raw.expiresAt?.trim() ? raw.expiresAt.trim() : undefined,
    targetTab:
      raw.targetTab === 'products' || raw.targetTab === 'tasks' || raw.targetTab === 'crm'
        ? raw.targetTab
        : undefined,
    readByUserIds: Array.isArray(raw.readByUserIds) ? [...raw.readByUserIds] : [],
    tag: getAnnouncementLevelLabel(inferredLevel),
  }
}

/**
 * 判斷公告是否已超過自動下架日期（超過當日即視為過期隱藏）
 */
export function isAnnouncementExpired(
  announcement: Pick<Announcement, 'expiresAt'>,
  todayYmd: string = getTodayYmd()
): boolean {
  if (!announcement.expiresAt) return false
  const exp = announcement.expiresAt.trim()
  if (!exp) return false
  return todayYmd > exp
}

/**
 * 過濾尚未過期的有效公告，並依「置頂優先 ➔ 最後更新時間由新到舊」排序
 */
export function getVisibleSortedAnnouncements(
  announcements: Announcement[],
  todayYmd: string = getTodayYmd()
): Announcement[] {
  return announcements
    .filter((ann) => !isAnnouncementExpired(ann, todayYmd))
    .slice()
    .sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1
      }
      const timeA = a.updatedAt || a.publishedAt || ''
      const timeB = b.updatedAt || b.publishedAt || ''
      return timeB.localeCompare(timeA)
    })
}

/**
 * 判斷指定使用者是否已將該公告標記為已讀
 */
export function isAnnouncementReadByUser(
  announcement: Pick<Announcement, 'readByUserIds'>,
  userId: string
): boolean {
  return Array.isArray(announcement.readByUserIds)
    ? announcement.readByUserIds.includes(userId)
    : false
}
