<script setup lang="ts">
import { computed, ref } from 'vue'
import { Settings2, X } from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { ProductResolvedView } from '@/types/domain'

const props = defineProps<{
  product: ProductResolvedView
}>()
const emit = defineEmits<{ close: [] }>()

const store = useBizBoardStore()
const showFieldSettings = ref(false)

const builtInFields = [
  { key: 'manufacturerModel', label: '原廠型號' },
  { key: 'internalModel', label: '公司內型號' },
  { key: 'productImageUrl', label: '基本產品圖片' },
  { key: 'ean', label: 'EAN 國際條碼' },
  { key: 'unitsPerCarton', label: '箱入數' },
  { key: 'cartonDimensions', label: '外箱尺寸' },
  { key: 'productDimensions', label: '商品尺寸' },
  { key: 'description', label: '商品介紹' },
  { key: 'marketingLongImageUrl', label: '商品行銷長圖' },
] as const

const dynamicCustomFields = computed(() =>
  store.visibleCustomFields.filter((f) => f.targetEntity === 'product')
)

function isVisible(key: string): boolean {
  return store.productDetailVisibleFields.includes(key)
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <!-- 固定頂部標題列 -->
      <div class="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200">
              {{ props.product.sku }}
            </span>
            <h3 class="truncate text-base font-bold text-slate-900 dark:text-slate-50">{{ props.product.name }}</h3>
          </div>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
            {{ props.product.category }} ｜ 最後更新：{{ props.product.updatedAt }}（{{ props.product.updatedBy }}）
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="
              showFieldSettings
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600'
            "
            @click="showFieldSettings = !showFieldSettings"
          >
            <Settings2 class="h-3.5 w-3.5" />
            設定顯示欄位
          </button>
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>
      </div>

      <div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
        <!-- ⚙️ 設定顯示欄位勾選面板（持久化保存） -->
        <div
          v-if="showFieldSettings"
          class="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs"
        >
          <div class="font-bold text-indigo-950">勾選欲顯示於商品主檔彈窗的欄位（設定自動儲存）：</div>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label
              v-for="f in builtInFields"
              :key="f.key"
              class="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200"
            >
              <input
                type="checkbox"
                :checked="isVisible(f.key)"
                class="h-3.5 w-3.5 rounded text-indigo-600"
                @change="store.toggleProductDetailField(f.key)"
              />
              <span class="font-medium text-slate-700">{{ f.label }}</span>
            </label>

            <label
              v-for="cf in dynamicCustomFields"
              :key="cf.id"
              class="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1"
              :class="cf.isSecret ? 'ring-amber-300' : 'ring-indigo-200'"
            >
              <input
                type="checkbox"
                :checked="isVisible(`custom:${cf.key}`)"
                class="h-3.5 w-3.5 rounded text-indigo-600"
                @change="store.toggleProductDetailField(`custom:${cf.key}`)"
              />
              <span class="font-medium" :class="cf.isSecret ? 'text-amber-900' : 'text-indigo-800'">
                {{ cf.isSecret ? '🔒 ' : '✨ ' }}{{ cf.label }}
              </span>
            </label>
          </div>
        </div>

        <!-- 基本產品圖片與基本型號區 -->
        <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div v-if="isVisible('productImageUrl')" class="md:col-span-1">
            <div class="text-xs font-semibold text-slate-500">基本產品圖片</div>
            <img
              v-if="props.product.productImageUrl"
              :src="props.product.productImageUrl"
              :alt="props.product.name"
              class="mt-1.5 w-full rounded-xl border border-slate-200 object-cover"
            />
          </div>

          <div
            class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2"
            :class="isVisible('productImageUrl') ? 'md:col-span-2' : 'md:col-span-3'"
          >
            <div v-if="isVisible('manufacturerModel')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">原廠型號</div>
              <div class="mt-1 font-mono font-bold text-slate-900">
                {{ props.product.manufacturerModel ?? '—' }}
              </div>
            </div>
            <div v-if="isVisible('internalModel')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">公司內型號</div>
              <div class="mt-1 font-mono font-bold text-slate-900">
                {{ props.product.internalModel ?? '—' }}
              </div>
            </div>
            <div v-if="isVisible('ean')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">EAN 國際條碼</div>
              <div class="mt-1 font-mono font-bold text-slate-900">{{ props.product.ean }}</div>
            </div>
            <div v-if="isVisible('unitsPerCarton')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">箱入數</div>
              <div class="mt-1 font-bold text-slate-900">
                {{ props.product.unitsPerCarton ?? '—' }} {{ props.product.unit }} / 箱
              </div>
            </div>
            <div v-if="isVisible('cartonDimensions')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">外箱尺寸</div>
              <div class="mt-1 font-semibold text-slate-900">
                {{ props.product.cartonDimensions ?? '—' }}
              </div>
            </div>
            <div v-if="isVisible('productDimensions')" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-slate-500">商品尺寸</div>
              <div class="mt-1 font-semibold text-slate-900">
                {{ props.product.productDimensions ?? '—' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 商品介紹 -->
        <div v-if="isVisible('description')" class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <div class="font-semibold text-slate-500">商品介紹</div>
          <p class="mt-1.5 leading-relaxed text-slate-800">
            {{ props.product.description || props.product.specSummary }}
          </p>
        </div>

        <!-- 商品行銷長圖 -->
        <div v-if="isVisible('marketingLongImageUrl')" class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <div class="font-semibold text-slate-500">商品行銷長圖</div>
          <img
            v-if="props.product.marketingLongImageUrl"
            :src="props.product.marketingLongImageUrl"
            alt="行銷長圖預覽"
            class="mt-2 h-36 w-full rounded-lg border border-slate-200 object-cover"
          />
        </div>

        <!-- 管理員動態自訂欄位區（依勾選與 ACL 權限顯示） -->
        <div
          v-if="dynamicCustomFields.some((cf) => isVisible(`custom:${cf.key}`))"
          class="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-xs"
        >
          <div class="font-bold text-indigo-900">✨ 動態自訂欄位</div>
          <div class="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <template v-for="cf in dynamicCustomFields" :key="cf.id">
              <div
                v-if="isVisible(`custom:${cf.key}`)"
                class="rounded-lg bg-white p-3 ring-1"
                :class="cf.isSecret ? 'ring-amber-300' : 'ring-slate-200'"
              >
                <div class="font-semibold" :class="cf.isSecret ? 'text-amber-800' : 'text-slate-500'">
                  {{ cf.isSecret ? '🔒 ' : '' }}{{ cf.label }}
                </div>
                <div class="mt-1 font-bold text-slate-900">
                  {{ props.product.computedCustomValues[cf.key] ?? '—' }}
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
