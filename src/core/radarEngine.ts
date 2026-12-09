import type { RadarAlert } from '@/types/domain'

const LEVEL_PRIORITY: Record<RadarAlert['level'], number> = {
  red: 0,
  amber: 1,
  green: 2,
}

/**
 * 依「紅燈 ➔ 黃燈 ➔ 綠燈」優先順序穩定排序待辦雷達清單
 */
export function sortRadarAlertsByPriority(alerts: RadarAlert[]): RadarAlert[] {
  return [...alerts].sort((a, b) => LEVEL_PRIORITY[a.level] - LEVEL_PRIORITY[b.level])
}

/**
 * 計算待辦雷達待處理總件數與各燈號分布
 */
export function summarizeRadarAlerts(alerts: RadarAlert[]): {
  total: number
  red: number
  amber: number
  green: number
} {
  let red = 0
  let amber = 0
  let green = 0
  for (const alert of alerts) {
    if (alert.level === 'red') red += 1
    else if (alert.level === 'amber') amber += 1
    else if (alert.level === 'green') green += 1
  }
  return {
    total: alerts.length,
    red,
    amber,
    green,
  }
}

/**
 * 取得燈號對應的繁體中文標籤（供待辦雷達列表標示）
 */
export function getRadarLevelLabel(level: RadarAlert['level']): string {
  if (level === 'red') return '紅燈'
  if (level === 'amber') return '黃燈'
  return '綠燈'
}
