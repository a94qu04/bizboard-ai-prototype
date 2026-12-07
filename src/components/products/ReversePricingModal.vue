<script setup lang="ts">
import { computed, ref } from 'vue'
import { AlertTriangle, Calculator, Plus, Trash2, X } from 'lucide-vue-next'
import { calculateReversePricing } from '@/core/pricingEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { DynamicCostItem } from '@/types/domain'

const emit = defineEmits<{ close: [] }>()
const store = useBizBoardStore()

const selectedProductId = ref<string>('p-lutein')
const targetNetTwd = ref<number>(100)
const taxRatePercent = ref<number>(5)
const rebatePercent = ref<number>(10)
const backendFeePercent = ref<number>(5)
const returnRatePercent = ref<number>(3)
const extraCosts = ref<DynamicCostItem[]>([
  { id: 'ec-1', label: '檔期廣告分攤', percent: 2 },
])

const selectedProduct = computed(() =>
  store.resolvedProducts.find((p) => p.id === selectedProductId.value)
)

function loadProductPreset() {
  const p = selectedProduct.value
  if (!p) return
  if (p.sku === 'AIR-PRO-01') targetNetTwd.value = 8800
  else if (p.sku === 'LUT-90-02') targetNetTwd.value = 680
  else if (p.sku === 'BOM-CNY-05') targetNetTwd.value = 9800
  else targetNetTwd.value = Math.round(p.listPrice * 0.7)
}

function addExtraCost() {
  extraCosts.value.push({
    id: `ec-${Date.now()}`,
    label: '臨時促銷補貼',
    percent: 3,
  })
}

function removeExtraCost(id: string) {
  extraCosts.value = extraCosts.value.filter((c) => c.id !== id)
}

const result = computed(() =>
  calculateReversePricing({
    targetNetTwd: targetNetTwd.value,
    taxRatePercent: taxRatePercent.value,
    rebatePercent: rebatePercent.value,
    backendFeePercent: backendFeePercent.value,
    returnRatePercent: returnRatePercent.value,
    extraCosts: extraCosts.value,
    // 系統層底線檢核：即使非特權角色不顯示真實底價，系統仍可攔截紅線
    floorPriceTwd:
      store._systemVaultForRuleGuard[selectedProductId.value]?.floorPriceTwd,
  })
)
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
    <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div class="flex items-center gap-2">
          <Calculator class="h-5 w-5 text-indigo-600" />
          <h3 class="text-base font-bold text-slate-900">通路費用逆推計價試算器</h3>
        </div>
        <button type="button" class="rounded-lg p-1 text-slate-400 hover:bg-slate-100" @click="emit('close')">
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="space-y-5 p-6">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-slate-600">關聯商品（供紅線底價檢核）</label>
            <select
              v-model="selectedProductId"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              @change="loadProductPreset"
            >
              <option v-for="p in store.resolvedProducts" :key="p.id" :value="p.id">
                {{ p.sku }} - {{ p.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600">目標實收金額（含稅 NT$）</label>
            <input
              v-model.number="targetNetTwd"
              type="number"
              min="1"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label class="block text-xs font-medium text-slate-600">營業稅 (%)</label>
            <input v-model.number="taxRatePercent" type="number" step="0.5" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600">通路回饋 (%)</label>
            <input v-model.number="rebatePercent" type="number" step="0.5" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600">後扣費用 (%)</label>
            <input v-model.number="backendFeePercent" type="number" step="0.5" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600">預估退貨率 (%)</label>
            <input v-model.number="returnRatePercent" type="number" step="0.5" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
          </div>
        </div>

        <!-- 動態不固定成本 % -->
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-700">動態不固定成本項目 (%)</span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 ring-1 ring-indigo-200 hover:bg-indigo-50"
              @click="addExtraCost"
            >
              <Plus class="h-3.5 w-3.5" />
              新增不固定成本
            </button>
          </div>
          <div class="mt-3 space-y-2">
            <div v-for="item in extraCosts" :key="item.id" class="flex items-center gap-2">
              <input
                v-model="item.label"
                type="text"
                placeholder="項目名稱（如物流補貼、聯名抽成）"
                class="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                v-model.number="item.percent"
                type="number"
                step="0.5"
                min="0"
                class="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <span class="text-xs text-slate-500">%</span>
              <button type="button" class="p-1 text-slate-400 hover:text-rose-600" @click="removeExtraCost(item.id)">
                <Trash2 class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <!-- 試算結果卡片 -->
        <div
          class="rounded-2xl border p-5"
          :class="
            !result.isValid || result.isBelowFloor
              ? 'border-rose-300 bg-rose-50'
              : 'border-indigo-200 bg-indigo-50/70'
          "
        >
          <div v-if="!result.isValid" class="text-sm font-bold text-rose-700">
            ⚠️ {{ result.errorMessage }}
          </div>
          <template v-else>
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div class="text-xs font-semibold text-slate-600">建議最低含稅售價</div>
                <div class="mt-1 text-3xl font-extrabold text-slate-900">
                  NT$ {{ result.suggestedTaxedPrice.toLocaleString() }}
                </div>
              </div>
              <div class="text-right text-xs text-slate-600">
                <div>未稅價：NT$ {{ result.suggestedUntaxedPrice.toLocaleString() }}（稅額 NT$ {{ result.estimatedTaxAmount }}）</div>
                <div>通路總扣點：<strong>{{ result.totalDeductionPercent }}%</strong>（約 NT$ {{ result.estimatedDeductionAmount.toLocaleString() }}）</div>
              </div>
            </div>

            <div
              v-if="result.isBelowFloor"
              class="mt-4 flex items-start gap-2 rounded-xl bg-rose-100 p-3 text-xs font-semibold text-rose-800"
            >
              <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                紅線攔截警告：試算售價低於公司毛利紅線底價！
                <span v-if="store.hasVaultAccess && selectedProduct?.vault">
                  （機密底線 NT$ {{ selectedProduct.vault.floorPriceTwd.toLocaleString() }}，差額 {{ result.floorDiffTwd }} 元）
                </span>
                <span v-else>（底線金額已由 ACL 遮蔽，請調高目標實收或提交主管特批）</span>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
