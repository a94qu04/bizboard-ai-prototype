import { describe, expect, it } from 'vitest'
import { computeImageSlicePlan } from '@/core/imageSlicerEngine'

describe('imageSlicerEngine 長圖連續切片引擎', () => {
  it('將 2000×20000 長圖等比例縮放至 Momo 1000×1000 並連續切成 10 張', () => {
    const plan = computeImageSlicePlan(2000, 20000, 1000, 1000, 'AIR-PRO-01_momo')
    expect(plan.scaleRatio).toBe(0.5)
    expect(plan.scaledTotalHeight).toBe(10000)
    expect(plan.totalSlices).toBe(10)
    expect(plan.lastSlicePaddingPx).toBe(0)
    expect(plan.slices[0].fileName).toBe('AIR-PRO-01_momo_01.jpg')
    expect(plan.slices[9].fileName).toBe('AIR-PRO-01_momo_10.jpg')
  })

  it('當縮放後總高度非切片高度整倍數時，末張自動計算補白像素', () => {
    // 2000×5000 縮放至寬度 1000 -> 1000×2500，每張高 1000 -> 3 張，最後一張內容高 500、補白 500
    const plan = computeImageSlicePlan(2000, 5000, 1000, 1000, 'test')
    expect(plan.totalSlices).toBe(3)
    expect(plan.slices[2].contentHeight).toBe(500)
    expect(plan.slices[2].paddingBottom).toBe(500)
    expect(plan.lastSlicePaddingPx).toBe(500)
  })
})
