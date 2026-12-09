<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-vue-next'
import { diffPastedPriceTable } from '@/core/excelDiffEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const emit = defineEmits<{ close: [] }>()
const store = useBizBoardStore()

const samplePaste = [
  'SKU\t品名\t建議售價\tMomo價\t大華價',
  'AIR-PRO-01\t極淨空氣清淨機 Pro\t14900\t12900\t12500',
  'LUT-90-02\t高濃度葉黃素膠囊 (60粒/盒)\t1280\t950\t920',
  'AIR-PRO-01\t極淨空氣清淨機 Pro\t14900\t8200\t12500',
  'NEW-FAN-08\tDC 靜音循環扇 Pro\t3680\t3190\t2990',
].join('\n')

const rawText = ref<string>(samplePaste)

const diffRows = computed(() =>
  diffPastedPriceTable(
    rawText.value,
    store.publicProducts,
    store._systemVaultForRuleGuard
  )
)

const applicableCount = computed(
  () => diffRows.value.filter((r) => r.status === 'new' || r.status === 'modified').length
)

function handleApply() {
  store.applyExcelDiffRows(diffRows.value)
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <div class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div class="flex items-center gap-2">
          <FileSpreadsheet class="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-50">Excel 智慧比對與剪貼簿貼上模擬器</h3>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>請直接從 Excel 複製並貼上（欄位順序：SKU / 品名 / 建議售價 / Momo價 / 大華價，以 Tab 或逗號分隔）</span>
          <button
            type="button"
            class="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200"
            @click="rawText = samplePaste"
          >
            載入內建測試範例
          </button>
        </div>

        <textarea
          v-model="rawText"
          rows="5"
          class="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
        />

        <!-- 即時比對結果 -->
        <div class="overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-100 text-slate-600">
              <tr>
                <th class="px-3 py-2">狀態</th>
                <th class="px-3 py-2">SKU</th>
                <th class="px-3 py-2">品名</th>
                <th class="px-3 py-2 text-right">建議售價</th>
                <th class="px-3 py-2 text-right">Momo 價</th>
                <th class="px-3 py-2 text-right">大華價</th>
                <th class="px-3 py-2">判定說明</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="(row, idx) in diffRows"
                :key="idx"
                :class="{
                  'bg-rose-50/70': row.status === 'violation',
                  'bg-emerald-50/50': row.status === 'new',
                  'bg-amber-50/50': row.status === 'modified',
                }"
              >
                <td class="whitespace-nowrap px-3 py-2 font-bold">
                  <span v-if="row.status === 'new'" class="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">🆕 新增</span>
                  <span v-else-if="row.status === 'modified'" class="rounded bg-amber-100 px-2 py-0.5 text-amber-800">✏️ 修改</span>
                  <span v-else-if="row.status === 'unchanged'" class="rounded bg-slate-100 px-2 py-0.5 text-slate-600">⚪ 無異動</span>
                  <span v-else class="rounded bg-rose-100 px-2 py-0.5 text-rose-800">⚠️ 違規攔截</span>
                </td>
                <td class="px-3 py-2 font-mono font-semibold">{{ row.sku }}</td>
                <td class="px-3 py-2">{{ row.name }}</td>
                <td class="px-3 py-2 text-right font-mono">{{ row.listPrice.toLocaleString() }}</td>
                <td class="px-3 py-2 text-right font-mono">{{ row.momoPrice.toLocaleString() }}</td>
                <td class="px-3 py-2 text-right font-mono">{{ row.dahuaPrice.toLocaleString() }}</td>
                <td class="px-3 py-2 text-slate-600">{{ row.reason }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between border-t border-slate-100 pt-4">
          <span class="text-xs text-slate-500">
            違規攔截項目將自動略過；共 {{ applicableCount }} 筆合法異動可套用
          </span>
          <div class="flex items-center gap-2">
            <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700" @click="emit('close')">
              取消
            </button>
            <button
              type="button"
              :disabled="applicableCount === 0"
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              @click="handleApply"
            >
              <CheckCircle2 v-if="applicableCount > 0" class="h-4 w-4" />
              <Upload v-else class="h-4 w-4" />
              確認套用 {{ applicableCount }} 筆異動
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
