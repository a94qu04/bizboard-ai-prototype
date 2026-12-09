import { describe, expect, it } from 'vitest'
import {
  getRadarLevelLabel,
  sortRadarAlertsByPriority,
  summarizeRadarAlerts,
} from '@/core/radarEngine'
import type { RadarAlert } from '@/types/domain'

const SAMPLE_ALERTS: RadarAlert[] = [
  {
    id: 'a-green',
    level: 'green',
    category: '返利達標',
    title: 'Momo 購物網達成 88%',
    detail: '進度良好',
    actionLabel: '查看返利',
    targetTab: 'crm',
    timestamp: '今日',
  },
  {
    id: 'a-red-1',
    level: 'red',
    category: '主管異常',
    title: '低於底線調價申請',
    detail: '需主管即時核准',
    actionLabel: '前往簽核',
    targetTab: 'tasks',
    timestamp: '剛剛',
  },
  {
    id: 'a-amber',
    level: 'amber',
    category: '效期出清',
    title: '濾網批號剩餘 120 天',
    detail: '建議提前促銷',
    actionLabel: '查看中台',
    targetTab: 'products',
    timestamp: '2 小時前',
  },
  {
    id: 'a-red-2',
    level: 'red',
    category: '檔期恢復原價',
    title: '雙 12 檔期將於 2 小時後上線',
    detail: '請確認價格同步',
    actionLabel: '查看任務',
    targetTab: 'tasks',
    timestamp: '10 分鐘前',
  },
]

describe('radarEngine', () => {
  it('應依紅燈 ➔ 黃燈 ➔ 綠燈順序穩定排序待辦雷達項目', () => {
    const sorted = sortRadarAlertsByPriority(SAMPLE_ALERTS)
    expect(sorted.map((a) => a.id)).toEqual(['a-red-1', 'a-red-2', 'a-amber', 'a-green'])
  })

  it('應正確統計待處理總件數與各燈號件數', () => {
    const summary = summarizeRadarAlerts(SAMPLE_ALERTS)
    expect(summary).toEqual({
      total: 4,
      red: 2,
      amber: 1,
      green: 1,
    })
  })

  it('應回傳正確的燈號繁體中文標籤', () => {
    expect(getRadarLevelLabel('red')).toBe('紅燈')
    expect(getRadarLevelLabel('amber')).toBe('黃燈')
    expect(getRadarLevelLabel('green')).toBe('綠燈')
  })
})
