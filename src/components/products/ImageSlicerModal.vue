<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Download, ImagePlus, Mail, Scissors, X } from 'lucide-vue-next'
import { computeImageSlicePlan } from '@/core/imageSlicerEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const emit = defineEmits<{ close: [] }>()
const store = useBizBoardStore()

const selectedSpecId = ref<string>(store.dynamicChannelImageSpecs[0]?.id ?? 'momo')
const useCustomDimensions = ref<boolean>(false)
const customWidth = ref<number>(1000)
const customHeight = ref<number>(1000)
const padLastSlice = ref<boolean>(false)

const originalWidth = ref<number>(2000)
const originalHeight = ref<number>(20000)
const uploadedFileName = ref<string>('內建測試長圖 (2000×20000 比例畫布)')
const selectedProductId = ref<string>('p-air')
const showMailDraft = ref(false)

const currentSpec = computed(
  () =>
    store.dynamicChannelImageSpecs.find((s) => s.id === selectedSpecId.value) ??
    store.dynamicChannelImageSpecs[0]
)

watch(currentSpec, (spec) => {
  if (spec && !useCustomDimensions.value) {
    customWidth.value = spec.width
    customHeight.value = spec.height
  }
})

const effectiveTargetWidth = computed(() =>
  useCustomDimensions.value ? Math.max(100, customWidth.value) : currentSpec.value?.width ?? 1000
)

const effectiveTargetHeight = computed(() =>
  useCustomDimensions.value ? Math.max(100, customHeight.value) : currentSpec.value?.height ?? 1000
)

const currentProduct = computed(
  () => store.resolvedProducts.find((p) => p.id === selectedProductId.value) ?? store.resolvedProducts[0]
)

const plan = computed(() =>
  computeImageSlicePlan(
    originalWidth.value,
    originalHeight.value,
    effectiveTargetWidth.value,
    effectiveTargetHeight.value,
    `${currentProduct.value.sku}_${useCustomDimensions.value ? 'custom' : currentSpec.value.id}`,
    padLastSlice.value
  )
)

const mailSubject = computed(() =>
  (currentSpec.value?.mailSubjectTemplate ?? '[商品切片素材] {sku} {productName}')
    .replace('{sku}', currentProduct.value.sku)
    .replace('{productName}', currentProduct.value.name)
)

function handleImageUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    originalWidth.value = img.naturalWidth
    originalHeight.value = img.naturalHeight
    uploadedFileName.value = file.name
    URL.revokeObjectURL(url)
    store.showToast(`🖼️ 已載入圖片：${file.name}（原始尺寸 ${img.naturalWidth}×${img.naturalHeight} px）`)
  }
  img.src = url
}

function loadUnevenDemo() {
  originalWidth.value = 2000
  originalHeight.value = 5500
  uploadedFileName.value = '非整除測試長圖 (2000×5500)'
}

function simulateZipDownload() {
  store.showToast(
    `📦 已打包 ${plan.value.totalSlices} 張切片（末張補白：${padLastSlice.value ? '已啟用' : '維持原剩餘高度'}）`
  )
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <div class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div class="flex items-center gap-2">
          <Scissors class="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-50">
            多通路圖片智慧裁切與長圖連續切片（Slice Mode）
          </h3>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-5">
        <!-- 左側參數與切片清單 -->
        <div class="space-y-4 md:col-span-3">
          <!-- 來源圖片資訊與上傳 -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-bold text-slate-800">來源圖片原始實際尺寸：</div>
                <div class="mt-0.5 font-mono text-sm font-extrabold text-indigo-700">
                  {{ originalWidth }} × {{ originalHeight }} px
                </div>
                <div class="text-[11px] text-slate-500">{{ uploadedFileName }}</div>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <label class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50">
                  <ImagePlus class="h-3.5 w-3.5" />
                  上傳本機圖片
                  <input type="file" accept="image/*" class="hidden" @change="handleImageUpload" />
                </label>
                <button
                  type="button"
                  class="rounded-lg bg-white px-2.5 py-1.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  @click="loadUnevenDemo"
                >
                  測試非整除長圖
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-semibold text-slate-600">套用商品</label>
              <select v-model="selectedProductId" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                <option v-for="p in store.resolvedProducts" :key="p.id" :value="p.id">
                  {{ p.sku }} - {{ p.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600">預設通路圖片規格</label>
              <select
                v-model="selectedSpecId"
                :disabled="useCustomDimensions"
                class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100"
              >
                <option v-for="spec in store.dynamicChannelImageSpecs" :key="spec.id" :value="spec.id">
                  {{ spec.channelName }}
                </option>
              </select>
            </div>
          </div>

          <!-- 自訂裁切尺寸輸入與末張補白勾選 -->
          <div class="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 text-xs">
            <label class="flex cursor-pointer items-center gap-2 font-bold text-indigo-950">
              <input v-model="useCustomDimensions" type="checkbox" class="h-4 w-4 rounded text-indigo-600" />
              手動自訂裁切寬度 (px) × 高度 (px)
            </label>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="text-slate-600">自訂裁切寬度 (px)</label>
                <input
                  v-model.number="customWidth"
                  :disabled="!useCustomDimensions"
                  type="number"
                  min="100"
                  step="50"
                  class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-100"
                />
              </div>
              <div>
                <label class="text-slate-600">自訂裁切高度 (px)</label>
                <input
                  v-model.number="customHeight"
                  :disabled="!useCustomDimensions"
                  type="number"
                  min="100"
                  step="50"
                  class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-100"
                />
              </div>
            </div>

            <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-900">
              <input v-model="padLastSlice" type="checkbox" class="h-4 w-4 rounded text-amber-600" />
              ☑️ 末張不足高度自動補白（Padding）
              <span class="font-normal text-amber-700">（未勾選則維持原裁切剩餘高度輸出）</span>
            </label>
          </div>

          <!-- 運算摘要 -->
          <div class="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
            <div class="font-bold">⚡ Slice Mode 運算結果</div>
            <p class="mt-1 leading-relaxed">
              原圖 <strong>{{ plan.originalWidth }}×{{ plan.originalHeight }}</strong>
              → 等比例縮放（<strong>{{ plan.scaleRatio }}x</strong>）至
              <strong>{{ plan.targetWidth }}×{{ plan.scaledTotalHeight }}</strong>
              → 連續切片 <strong>{{ plan.totalSlices }} 張</strong>
              <span v-if="plan.hasRemainderHeight && padLastSlice" class="font-bold text-amber-700">
                ｜末張已勾選補白 +{{ plan.lastSlicePaddingPx }}px（輸出 {{ plan.targetWidth }}×{{ plan.targetSliceHeight }}）
              </span>
              <span v-else-if="plan.hasRemainderHeight" class="font-semibold text-indigo-700">
                ｜末張未補白，維持剩餘高度 {{ plan.slices[plan.slices.length - 1]?.outputHeight }}px 輸出
              </span>
              <span v-else class="font-semibold text-emerald-700">｜完美整除</span>
            </p>
          </div>

          <!-- 切片明細列表 -->
          <div class="max-h-40 overflow-y-auto rounded-xl border border-slate-200">
            <table class="w-full text-left text-xs">
              <thead class="sticky top-0 bg-slate-100 text-slate-600">
                <tr>
                  <th class="px-3 py-2">#</th>
                  <th class="px-3 py-2">輸出檔名</th>
                  <th class="px-3 py-2">輸出尺寸</th>
                  <th class="px-3 py-2">末張補白</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="s in plan.slices" :key="s.index">
                  <td class="px-3 py-1.5 font-mono text-slate-500">{{ s.index }}</td>
                  <td class="px-3 py-1.5 font-mono font-medium text-slate-800">{{ s.fileName }}</td>
                  <td class="px-3 py-1.5 font-mono text-slate-600">{{ plan.targetWidth }}×{{ s.outputHeight }}</td>
                  <td class="px-3 py-1.5">
                    <span v-if="s.paddingBottom > 0" class="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                      +{{ s.paddingBottom }}px
                    </span>
                    <span v-else class="text-slate-400">0px</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              @click="simulateZipDownload"
            >
              <Download class="h-4 w-4" />
              一鍵打包 ZIP 下載 ({{ plan.totalSlices }} 張)
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              @click="showMailDraft = !showMailDraft"
            >
              <Mail class="h-4 w-4" />
              {{ showMailDraft ? '隱藏窗口寄信草稿' : '套用通路窗口信箱草稿' }}
            </button>
          </div>

          <div v-if="showMailDraft && currentSpec" class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div><strong>收件人：</strong>{{ currentSpec.contactEmail }}</div>
            <div class="mt-1"><strong>主旨：</strong>{{ mailSubject }}</div>
          </div>
        </div>

        <!-- 右側：虛線切割預覽 -->
        <div class="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100 p-4 md:col-span-2">
          <div class="mb-2 text-xs font-bold text-slate-700">長圖連續切片虛線預覽</div>
          <div class="max-h-[440px] w-44 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-inner">
            <div
              v-for="s in plan.slices"
              :key="s.index"
              class="relative flex flex-col justify-between border-b-2 border-dashed border-rose-500 p-2 text-[10px]"
              :style="{
                height: s.outputHeight < plan.targetSliceHeight ? '44px' : '68px',
                background:
                  s.index % 2 === 0
                    ? 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)'
                    : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
              }"
            >
              <div class="flex items-center justify-between font-bold text-indigo-900">
                <span>切片 #{{ String(s.index).padStart(2, '0') }}</span>
                <span class="rounded bg-white/80 px-1 text-[9px] text-rose-600">
                  {{ plan.targetWidth }}×{{ s.outputHeight }}
                </span>
              </div>
              <div
                v-if="s.paddingBottom > 0"
                class="rounded bg-white/90 px-1 py-0.5 text-center text-[9px] font-semibold text-amber-700 ring-1 ring-amber-300"
              >
                + 末張補白 {{ s.paddingBottom }}px
              </div>
            </div>
          </div>
          <p class="mt-2 text-center text-[11px] text-slate-500">
            紅色虛線代表垂直自動切割線（共 {{ plan.totalSlices }} 張）
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
