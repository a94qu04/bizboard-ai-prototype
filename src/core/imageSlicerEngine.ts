export interface SlicePlanItem {
  index: number
  fileName: string
  sourceYStart: number
  sourceYEnd: number
  scaledYStart: number
  scaledYEnd: number
  contentHeight: number
  outputHeight: number
  paddingBottom: number
}

export interface SlicePlanResult {
  originalWidth: number
  originalHeight: number
  targetWidth: number
  targetSliceHeight: number
  scaleRatio: number
  scaledTotalHeight: number
  totalSlices: number
  hasRemainderHeight: boolean
  padLastSlice: boolean
  lastSlicePaddingPx: number
  slices: SlicePlanItem[]
}

/**
 * 多通路長圖連續切片引擎（Slice Mode）
 *
 * 1. 先將原圖等比例縮放至 targetWidth（例如 2000×20000 -> 1000×10000）
 * 2. 再依 targetSliceHeight 垂直連續切片（例如每張 1000×1000，共 10 張）
 * 3. 若最後一張高度不足 targetSliceHeight：
 *    - 當 padLastSlice = true：自動計算末張補白像素（paddingBottom），輸出高度補齊至 targetSliceHeight
 *    - 當 padLastSlice = false：不補白，維持原裁切剩餘高度（contentHeight）輸出
 */
export function computeImageSlicePlan(
  originalWidth: number,
  originalHeight: number,
  targetWidth: number,
  targetSliceHeight: number,
  filePrefix: string = 'slice',
  padLastSlice: boolean = false
): SlicePlanResult {
  if (
    originalWidth <= 0 ||
    originalHeight <= 0 ||
    targetWidth <= 0 ||
    targetSliceHeight <= 0
  ) {
    return {
      originalWidth,
      originalHeight,
      targetWidth,
      targetSliceHeight,
      scaleRatio: 0,
      scaledTotalHeight: 0,
      totalSlices: 0,
      hasRemainderHeight: false,
      padLastSlice,
      lastSlicePaddingPx: 0,
      slices: [],
    }
  }

  const scaleRatio = targetWidth / originalWidth
  const scaledTotalHeight = Math.round(originalHeight * scaleRatio)
  const totalSlices = Math.max(1, Math.ceil(scaledTotalHeight / targetSliceHeight))

  const slices: SlicePlanItem[] = []
  let lastSlicePaddingPx = 0
  let hasRemainderHeight = false

  for (let i = 0; i < totalSlices; i++) {
    const scaledYStart = i * targetSliceHeight
    const scaledYEnd = Math.min(scaledTotalHeight, (i + 1) * targetSliceHeight)
    const contentHeight = scaledYEnd - scaledYStart
    const shortfall = Math.max(0, targetSliceHeight - contentHeight)
    if (shortfall > 0) {
      hasRemainderHeight = true
    }

    const paddingBottom = padLastSlice ? shortfall : 0
    const outputHeight = contentHeight + paddingBottom

    if (i === totalSlices - 1) {
      lastSlicePaddingPx = paddingBottom
    }

    const sourceYStart = Math.round(scaledYStart / scaleRatio)
    const sourceYEnd = Math.min(originalHeight, Math.round(scaledYEnd / scaleRatio))

    slices.push({
      index: i + 1,
      fileName: `${filePrefix}_${String(i + 1).padStart(2, '0')}.jpg`,
      sourceYStart,
      sourceYEnd,
      scaledYStart,
      scaledYEnd,
      contentHeight,
      outputHeight,
      paddingBottom,
    })
  }

  return {
    originalWidth,
    originalHeight,
    targetWidth,
    targetSliceHeight,
    scaleRatio: Math.round(scaleRatio * 10000) / 10000,
    scaledTotalHeight,
    totalSlices,
    hasRemainderHeight,
    padLastSlice,
    lastSlicePaddingPx,
    slices,
  }
}
