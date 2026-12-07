<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, Mail, Scissors, X } from 'lucide-vue-next'
import { CHANNEL_IMAGE_SPECS } from '@/config/channels'
import { computeImageSlicePlan } from '@/core/imageSlicerEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const emit = defineEmits<{ close: [] }>()
const store = useBizBoardStore()

const selectedSpecId = ref<string>('momo')
const originalWidth = ref<number>(2000)
const originalHeight = ref<number>(20000)
const selectedProductId = ref<string>('p-air')
const showMailDraft = ref(false)

const currentSpec = computed(
  () => CHANNEL_IMAGE_SPECS.find((s) => s.id === selectedSpecId.value) ?? CHANNEL_IMAGE_SPECS[0]
)

const currentProduct = computed(
  () => store.resolvedProducts.find((p) => p.id === selectedProductId.value) ?? store.resolvedProducts[0]
)

const plan = computed(() =>
  computeImageSlicePlan(
    originalWidth.value,
    originalHeight.value,
    currentSpec.value.width,
    currentSpec.value.height,
    `${currentProduct.value.sku}_${currentSpec.value.id}`
  )
)

const mailSubject = computed(() =>
  currentSpec.value.mailSubjectTemplate
    .replace('{sku}', currentProduct.value.sku)
    .replace('{productName}', currentProduct.value.name)
)

function simulateZipDownload() {
  store.showToast(
    `📦 已打包 ${plan.value.totalSlices} 張 ${currentSpec.value.width}×${currentSpec.value.height} ${currentSpec.value.format} 切片檔案（模擬 ZIP 下載完成）`
  )
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
    <div class="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div class="flex items-center gap-2">
          <Scissors class="h-5 w-5 text-indigo-600" />
          <h3 class="text-base font-bold text-slate-900">
            多通路圖片智慧裁切與長圖連續切片（Slice Mode）
          </h3>
        </div>
        <button type="button" class="rounded-lg p-1 text-slate-400 hover:bg-slate-100" @click="emit('close')">
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="grid grid-cols-1 gap-6 p-6 md:grid-cols-5">
        <!-- 左側參數與切片清單 -->
        <div class="space-y-4 md:col-span-3">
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
              <label class="block text-xs font-semibold text-slate-600">目標通路圖片規格</label>
              <select v-model="selectedSpecId" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                <option v-for="spec in CHANNEL_IMAGE_SPECS" :key="spec.id" :value="spec.id">
                  {{ spec.channelName }}
                </option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <div>
              <label class="font-medium text-slate-600">來源測試長圖寬度 (px)</label>
              <input v-model.number="originalWidth" type="number" step="100" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
            </div>
            <div>
              <label class="font-medium text-slate-600">來源測試長圖高度 (px)</label>
              <input v-model.number="originalHeight" type="number" step="500" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
            </div>
          </div>

          <!-- 縮放與切片運算摘要 -->
          <div class="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-950">
            <div class="font-bold">⚡ Slice Mode 運算結果</div>
            <p class="mt-1 leading-relaxed">
              原圖 <strong>{{ plan.originalWidth }}×{{ plan.originalHeight }}</strong>
              → 先等比例縮放（倍率 <strong>{{ plan.scaleRatio }}x</strong>）至
              <strong>{{ plan.targetWidth }}×{{ plan.scaledTotalHeight }}</strong>
              → 垂直連續切片為 <strong>{{ plan.totalSlices }} 張</strong>（每張 {{ plan.targetWidth }}×{{ plan.targetSliceHeight }} {{ currentSpec.format }}）
              <span v-if="plan.lastSlicePaddingPx > 0" class="font-bold text-amber-700">
                ｜末張自動底部補白 {{ plan.lastSlicePaddingPx }} px
              </span>
              <span v-else class="font-semibold text-emerald-700">｜完美整除無需補白</span>
            </p>
          </div>

          <!-- 切片明細列表 -->
          <div class="max-h-48 overflow-y-auto rounded-xl border border-slate-200">
            <table class="w-full text-left text-xs">
              <thead class="sticky top-0 bg-slate-100 text-slate-600">
                <tr>
                  <th class="px-3 py-2">#</th>
                  <th class="px-3 py-2">輸出檔名</th>
                  <th class="px-3 py-2">縮放後 Y 區間</th>
                  <th class="px-3 py-2">末張補白</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="s in plan.slices" :key="s.index">
                  <td class="px-3 py-1.5 font-mono text-slate-500">{{ s.index }}</td>
                  <td class="px-3 py-1.5 font-mono font-medium text-slate-800">{{ s.fileName }}</td>
                  <td class="px-3 py-1.5 text-slate-600">{{ s.scaledYStart }} ~ {{ s.scaledYEnd }} px</td>
                  <td class="px-3 py-1.5">
                    <span v-if="s.paddingBottom > 0" class="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                      補白 {{ s.paddingBottom }}px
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

          <div v-if="showMailDraft" class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div><strong>收件人：</strong>{{ currentSpec.contactEmail }}</div>
            <div class="mt-1"><strong>主旨：</strong>{{ mailSubject }}</div>
            <div class="mt-2 rounded border border-slate-200 bg-white p-2.5 text-slate-600">
              窗口您好，附件為「{{ currentProduct.name }} ({{ currentProduct.sku }})」依貴司規格（{{ currentSpec.width }}×{{ currentSpec.height }} {{ currentSpec.format }}）裁切完成之 {{ plan.totalSlices }} 張長圖切片，煩請協助審核上架，謝謝！
            </div>
          </div>
        </div>

        <!-- 右側：2000×20000 測試長圖比例畫布與虛線切割預覽 -->
        <div class="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100 p-4 md:col-span-2">
          <div class="mb-2 text-xs font-bold text-slate-700">長圖連續切片虛線預覽</div>
          <div class="max-h-[420px] w-44 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-inner">
            <div
              v-for="s in plan.slices"
              :key="s.index"
              class="relative flex flex-col justify-between border-b-2 border-dashed border-rose-500 p-2 text-[10px]"
              :style="{
                height: '68px',
                background:
                  s.index % 2 === 0
                    ? 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)'
                    : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
              }"
            >
              <div class="flex items-center justify-between font-bold text-indigo-900">
                <span>切片 #{{ String(s.index).padStart(2, '0') }}</span>
                <span class="rounded bg-white/80 px-1 text-[9px] text-rose-600">
                  {{ plan.targetWidth }}×{{ plan.targetSliceHeight }}
                </span>
              </div>
              <div class="text-[9px] text-slate-600">
                原圖 Y: {{ s.sourceYStart }}-{{ s.sourceYEnd }}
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
