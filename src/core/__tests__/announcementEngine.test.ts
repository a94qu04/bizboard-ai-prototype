import { describe, expect, it } from 'vitest'
import {
  getAnnouncementLevelLabel,
  getTargetTabActionLabel,
  getVisibleSortedAnnouncements,
  isAnnouncementExpired,
  isAnnouncementReadByUser,
  normalizeAnnouncement,
} from '@/core/announcementEngine'
import type { Announcement } from '@/types/domain'

const SAMPLE_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-normal-new',
    title: '一般最新公告',
    content: '內容 A',
    level: 'info',
    pinned: false,
    author: '林建宏 · 總經理 (GM)',
    publishedAt: '2026-12-10 15:00',
    updatedAt: '2026-12-10 15:00',
    tag: '🔵 一般公告',
    readByUserIds: ['u-sales-1'],
  },
  {
    id: 'ann-pinned-old',
    title: '較早置頂公告',
    content: '內容 B',
    level: 'warning',
    pinned: true,
    author: '林佳穎 · 產品經理 (PM)',
    publishedAt: '2026-12-08 09:00',
    updatedAt: '2026-12-08 09:00',
    expiresAt: '2026-12-10',
    tag: '🟡 營運提醒',
    readByUserIds: [],
  },
  {
    id: 'ann-pinned-new',
    title: '最新置頂公告',
    content: '內容 C',
    level: 'urgent',
    pinned: true,
    author: '黃淑芬 · 業務經理 (Sales Manager)',
    publishedAt: '2026-12-09 10:00',
    updatedAt: '2026-12-10 12:00',
    expiresAt: '2026-12-31',
    targetTab: 'tasks',
    tag: '🔴 緊急重要',
    readByUserIds: [],
  },
  {
    id: 'ann-expired',
    title: '已過期公告',
    content: '應自動隱藏',
    level: 'urgent',
    pinned: true,
    author: '林建宏 · 總經理 (GM)',
    publishedAt: '2026-12-01 08:00',
    updatedAt: '2026-12-01 08:00',
    expiresAt: '2026-12-09',
    tag: '🔴 緊急重要',
    readByUserIds: [],
  },
]

describe('announcementEngine 公司公告核心引擎', () => {
  it('應過濾已超過自動下架日期之公告，且當日尚未過期仍顯示', () => {
    expect(isAnnouncementExpired({ expiresAt: undefined }, '2026-12-10')).toBe(false)
    expect(isAnnouncementExpired({ expiresAt: '2026-12-10' }, '2026-12-10')).toBe(false)
    expect(isAnnouncementExpired({ expiresAt: '2026-12-11' }, '2026-12-10')).toBe(false)
    expect(isAnnouncementExpired({ expiresAt: '2026-12-09' }, '2026-12-10')).toBe(true)
  })

  it('應自動排除過期公告並依「置頂優先 ➔ 最後更新時間新到舊」排序', () => {
    const result = getVisibleSortedAnnouncements(SAMPLE_ANNOUNCEMENTS, '2026-12-10')
    expect(result.map((a) => a.id)).toEqual([
      'ann-pinned-new',
      'ann-pinned-old',
      'ann-normal-new',
    ])
  })

  it('應正確向下相容正規化舊版公告資料', () => {
    const legacy = normalizeAnnouncement({
      id: 'legacy-1',
      title: '舊版公告',
      content: '測試內容',
      pinned: true,
      author: '林建宏 (GM)',
      publishedAt: '2026-12-01 09:00',
      tag: '檔期必讀',
    })
    expect(legacy.level).toBe('urgent')
    expect(legacy.tag).toBe('🔴 緊急重要')
    expect(legacy.updatedAt).toBe('2026-12-01 09:00')
    expect(legacy.readByUserIds).toEqual([])
  })

  it('應正確判斷使用者已讀狀態與標籤文案', () => {
    expect(isAnnouncementReadByUser(SAMPLE_ANNOUNCEMENTS[0], 'u-sales-1')).toBe(true)
    expect(isAnnouncementReadByUser(SAMPLE_ANNOUNCEMENTS[0], 'u-sales-2')).toBe(false)

    expect(getAnnouncementLevelLabel('urgent')).toBe('🔴 緊急重要')
    expect(getAnnouncementLevelLabel('warning')).toBe('🟡 營運提醒')
    expect(getAnnouncementLevelLabel('info')).toBe('🔵 一般公告')

    expect(getTargetTabActionLabel('products')).toBe('前往【中台】')
    expect(getTargetTabActionLabel('tasks')).toBe('前往【任務】')
    expect(getTargetTabActionLabel('crm')).toBe('前往【客戶】')
    expect(getTargetTabActionLabel(undefined)).toBe('')
  })
})
