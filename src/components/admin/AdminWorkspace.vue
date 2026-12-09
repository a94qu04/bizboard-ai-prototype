<script setup lang="ts">
import { ref } from 'vue'
import {
  ArrowRightLeft,
  Building2,
  Lock,
  Pencil,
  Plus,
  Save,
  ScrollText,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-vue-next'
import AddChannelModal from '@/components/common/AddChannelModal.vue'
import { SALES_STAFF_LIST } from '@/config/roles'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { CustomFieldSchema, CustomFieldType } from '@/types/domain'

const store = useBizBoardStore()
const showAddChannelModal = ref(false)

// 新增動態客製欄位表單
const fieldLabel = ref('')
const fieldKey = ref('')
const fieldHint = ref('')
const fieldType = ref<CustomFieldType>('text')
const isSecret = ref(false)
const showWhenType = ref<string>('all')
const lookupSource = ref<'warehouses' | 'customers' | 'suppliers'>('warehouses')
const formulaExpr = ref('momoPrice - baseCostTwd')
const selectOptionsText = ref('A級主力,B級常規,C級出清')

// 編輯動態欄位狀態
const editingFieldId = ref<string | null>(null)
const editForm = ref({
  label: '',
  hint: '',
  isSecret: false,
  lookupSource: 'warehouses' as 'warehouses' | 'customers' | 'suppliers',
  showWhenType: 'all',
  formula: '',
})
const confirmDeleteFieldId = ref<string | null>(null)

// 一鍵交接表單
const handoverFrom = ref('u-sales-1')
const handoverTo = ref('u-sales-2')

function handleAddField() {
  if (!fieldLabel.value.trim()) {
    store.showToast('請輸入欄位顯示名稱')
    return
  }
  const normalizedKey = fieldKey.value.trim() || `cf_${Date.now().toString(36)}`

  store.addCustomFieldSchema({
    key: normalizedKey,
    label: fieldLabel.value.trim(),
    hint: fieldHint.value.trim() || undefined,
    fieldType: fieldType.value,
    isSecret: isSecret.value,
    targetEntity: 'product',
    lookupSource: fieldType.value === 'lookup' ? lookupSource.value : undefined,
    formula: fieldType.value === 'formula' ? formulaExpr.value : undefined,
    selectOptions:
      fieldType.value === 'select'
        ? selectOptionsText.value.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined,
    showWhen:
      showWhenType.value !== 'all'
        ? { field: 'type', equals: showWhenType.value }
        : undefined,
  })

  fieldLabel.value = ''
  fieldKey.value = ''
  fieldHint.value = ''
}

function startEditField(cf: CustomFieldSchema) {
  editingFieldId.value = cf.id
  confirmDeleteFieldId.value = null
  editForm.value = {
    label: cf.label,
    hint: cf.hint ?? '',
    isSecret: cf.isSecret,
    lookupSource: cf.lookupSource ?? 'warehouses',
    showWhenType: cf.showWhen?.equals ?? 'all',
    formula: cf.formula ?? '',
  }
}

function saveEditField(cf: CustomFieldSchema) {
  store.updateCustomFieldSchema(cf.id, {
    label: editForm.value.label.trim() || cf.label,
    hint: editForm.value.hint.trim() || undefined,
    isSecret: editForm.value.isSecret,
    lookupSource: cf.fieldType === 'lookup' ? editForm.value.lookupSource : cf.lookupSource,
    formula: cf.fieldType === 'formula' ? editForm.value.formula : cf.formula,
    showWhen:
      editForm.value.showWhenType !== 'all'
        ? { field: 'type', equals: editForm.value.showWhenType }
        : undefined,
  })
  editingFieldId.value = null
}

function executeDeleteField(id: string) {
  store.deleteCustomFieldSchema(id)
  confirmDeleteFieldId.value = null
}

function handleHandover() {
  const target = SALES_STAFF_LIST.find((s) => s.id === handoverTo.value)
  store.executeHandover(handoverFrom.value, handoverTo.value, target?.label ?? '代理人')
}
</script>

<template>
  <div class="space-y-6">
    <!-- 頂部快捷：動態新增合作通路入口 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 px-5 py-3.5">
      <div class="flex items-center gap-2 text-xs text-indigo-950">
        <Building2 class="h-4 w-4 text-indigo-600" />
        <span>
          <strong>全站合作通路管理：</strong>目前共有 <strong>{{ store.customers.length }}</strong> 個合作通路，新增後自動同步至價格中台、切片規格與逆推計價器。
        </span>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        @click="showAddChannelModal = true"
      >
        <Plus class="h-4 w-4" />
        ＋ 新增合作通路 / 客戶
      </button>
    </div>

    <!-- 區塊 1：動態自定義欄位與公式中心 -->
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="flex items-center gap-2 border-b border-slate-100 pb-4">
        <Settings class="h-5 w-5 text-indigo-600" />
        <div>
          <h2 class="text-base font-bold text-slate-900">
            ⚙️ 動態自定義欄位與公式中心（custom_field_schemas）
          </h2>
          <p class="text-xs text-slate-500">
            支援即時新增、修改與刪除欄位；所有變更立即同步至「商品與通路價格中台」與「商品主檔彈窗」。
          </p>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <!-- 左側新增表單 -->
        <div class="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 lg:col-span-2">
          <div class="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
            <Sparkles class="h-4 w-4" />
            ＋ 新增客製化欄位
          </div>

          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label class="font-medium text-slate-700">欄位名稱 *</label>
              <input v-model="fieldLabel" type="text" placeholder="例如：隱藏返利金額" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5" />
            </div>
            <div>
              <label class="font-medium text-slate-700">欄位代碼 (選填)</label>
              <input v-model="fieldKey" type="text" placeholder="secret_bonus" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono" />
            </div>
          </div>

          <div class="text-xs">
            <label class="font-medium text-slate-700">欄位提示文字 (選填)</label>
            <input v-model="fieldHint" type="text" placeholder="說明此欄位的填寫規範或用途" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5" />
          </div>

          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label class="font-medium text-slate-700">欄位型別</label>
              <select v-model="fieldType" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                <option value="text">文字 (Text)</option>
                <option value="number">數字 (Number)</option>
                <option value="select">單選下拉 (Select)</option>
                <option value="lookup">跨表參照 (Lookup)</option>
                <option value="formula">自動計算公式 (Formula)</option>
              </select>
            </div>
            <div>
              <label class="font-medium text-slate-700">顯示條件 (show_when)</label>
              <select v-model="showWhenType" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                <option value="all">全商品顯示</option>
                <option value="physical">僅實體商品顯示</option>
                <option value="bom_bundle">僅 BOM 組合包顯示</option>
                <option value="software">僅軟體授權顯示</option>
              </select>
            </div>
          </div>

          <div v-if="fieldType === 'lookup'" class="text-xs">
            <label class="font-medium text-slate-700">跨表參照來源</label>
            <select v-model="lookupSource" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
              <option value="warehouses">倉庫主檔 (warehouses)</option>
              <option value="customers">客戶主檔 (customers)</option>
              <option value="suppliers">供應商主檔 (suppliers)</option>
            </select>
          </div>

          <div v-if="fieldType === 'select'" class="text-xs">
            <label class="font-medium text-slate-700">選項清單（以逗號分隔）</label>
            <input v-model="selectOptionsText" type="text" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5" />
          </div>

          <div v-if="fieldType === 'formula'" class="text-xs">
            <label class="font-medium text-slate-700">計算公式（變數：listPrice, momoPrice, dahuaPrice, baseCostTwd）</label>
            <input v-model="formulaExpr" type="text" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono" />
          </div>

          <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
            <input v-model="isSecret" type="checkbox" class="h-4 w-4 rounded text-amber-600" />
            <Lock class="h-3.5 w-3.5 text-amber-700" />
            設為 🔒 機密欄位（寫入 finance_vault）
          </label>

          <button
            type="button"
            class="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            @click="handleAddField"
          >
            <Plus class="h-4 w-4" />
            立即建立並套用至商品試算表
          </button>
        </div>

        <!-- 右側已生效欄位清單（支援修改與二次確認刪除） -->
        <div class="lg:col-span-3">
          <div class="mb-2 text-xs font-bold text-slate-700">
            已生效的動態自定義欄位定義（共 {{ store.customFieldSchemas.length }} 欄）
          </div>
          <div class="space-y-2.5">
            <div
              v-for="cf in store.customFieldSchemas"
              :key="cf.id"
              class="rounded-xl border p-3.5 text-xs"
              :class="cf.isSecret ? 'border-amber-200 bg-amber-50/50' : 'border-slate-200 bg-slate-50/50'"
            >
              <!-- 編輯表單 -->
              <div v-if="editingFieldId === cf.id" class="space-y-2.5">
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="font-semibold text-slate-600">欄位名稱</label>
                    <input v-model="editForm.label" type="text" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label class="font-semibold text-slate-600">提示文字</label>
                    <input v-model="editForm.hint" type="text" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="font-semibold text-slate-600">顯示條件</label>
                    <select v-model="editForm.showWhenType" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5">
                      <option value="all">全商品顯示</option>
                      <option value="physical">僅實體商品顯示</option>
                      <option value="bom_bundle">僅 BOM 組合包顯示</option>
                      <option value="software">僅軟體授權顯示</option>
                    </select>
                  </div>
                  <div v-if="cf.fieldType === 'formula'">
                    <label class="font-semibold text-slate-600">計算公式</label>
                    <input v-model="editForm.formula" type="text" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono" />
                  </div>
                  <div v-else-if="cf.fieldType === 'lookup'">
                    <label class="font-semibold text-slate-600">跨表參照來源</label>
                    <select v-model="editForm.lookupSource" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5">
                      <option value="warehouses">倉庫主檔</option>
                      <option value="customers">客戶主檔</option>
                      <option value="suppliers">供應商主檔</option>
                    </select>
                  </div>
                </div>
                <label class="flex cursor-pointer items-center gap-2 font-semibold text-amber-900">
                  <input v-model="editForm.isSecret" type="checkbox" class="h-3.5 w-3.5" />
                  設為 🔒 機密欄位
                </label>
                <div class="flex justify-end gap-2">
                  <button type="button" class="rounded border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-600" @click="editingFieldId = null">
                    取消
                  </button>
                  <button type="button" class="inline-flex items-center gap-1 rounded bg-indigo-600 px-3 py-1 font-semibold text-white" @click="saveEditField(cf)">
                    <Save class="h-3.5 w-3.5" />
                    儲存同步
                  </button>
                </div>
              </div>

              <!-- 檢視狀態 -->
              <div v-else class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div class="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                    <span>{{ cf.isSecret ? '🔒' : '✨' }} {{ cf.label }}</span>
                    <span class="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                      {{ cf.key }}
                    </span>
                    <span class="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-800">
                      {{ cf.fieldType }}
                    </span>
                  </div>
                  <div v-if="cf.hint" class="mt-1 text-[11px] text-slate-600">{{ cf.hint }}</div>
                  <div class="mt-1 text-[11px] text-slate-500">
                    儲存區：{{ cf.isSecret ? 'finance_vault' : 'public' }}
                    <span v-if="cf.showWhen">｜ 條件：{{ cf.showWhen.field }} = {{ cf.showWhen.equals }}</span>
                    <span v-if="cf.formula">｜ 公式：{{ cf.formula }}</span>
                  </div>
                </div>

                <!-- 修改 / 刪除（二次確認防呆） -->
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    @click="startEditField(cf)"
                  >
                    <Pencil class="h-3 w-3" />
                    修改
                  </button>

                  <template v-if="confirmDeleteFieldId === cf.id">
                    <button
                      type="button"
                      class="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                      @click="executeDeleteField(cf.id)"
                    >
                      確認刪除？
                    </button>
                    <button
                      type="button"
                      class="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-600"
                      @click="confirmDeleteFieldId = null"
                    >
                      取消
                    </button>
                  </template>
                  <button
                    v-else
                    type="button"
                    class="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                    @click="confirmDeleteFieldId = cf.id"
                  >
                    <Trash2 class="h-3 w-3" />
                    刪除
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- 區塊 2：請假/離職一鍵交接轉移 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ArrowRightLeft class="h-5 w-5 text-indigo-600" />
          <h3 class="text-sm font-bold text-slate-900">請假 / 離職一鍵交接轉移</h3>
        </div>
        <p class="mt-2 text-xs text-slate-500">
          一鍵將指定業務名下的所有客戶檔案、未結案任務與有效鎖定庫存完整移交給代理人。
        </p>
        <div class="mt-4 space-y-3 text-xs">
          <div>
            <label class="font-semibold text-slate-700">移出人員（請假 / 離職）</label>
            <select v-model="handoverFrom" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              <option v-for="s in SALES_STAFF_LIST" :key="s.id" :value="s.id">{{ s.label }}</option>
            </select>
          </div>
          <div>
            <label class="font-semibold text-slate-700">接手代理人</label>
            <select v-model="handoverTo" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              <option v-for="s in SALES_STAFF_LIST" :key="s.id" :value="s.id">{{ s.label }}</option>
            </select>
          </div>
          <button
            type="button"
            class="w-full rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800"
            @click="handleHandover"
          >
            執行一鍵交接轉移
          </button>
        </div>
      </section>

      <!-- 區塊 3：機密查閱稽核日誌 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <ScrollText class="h-5 w-5 text-amber-600" />
            <h3 class="text-sm font-bold text-slate-900">機密查閱與關鍵操作稽核日誌</h3>
          </div>
          <span class="text-xs text-slate-500">共 {{ store.auditLogs.length }} 筆</span>
        </div>
        <div class="mt-3 max-h-64 overflow-y-auto">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 bg-slate-50 text-slate-500">
              <tr>
                <th class="px-2.5 py-2">時間</th>
                <th class="px-2.5 py-2">操作人</th>
                <th class="px-2.5 py-2">動作</th>
                <th class="px-2.5 py-2">詳情</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="log in store.auditLogs"
                :key="log.id"
                :class="log.severity === 'vault_access' ? 'bg-amber-50/50' : ''"
              >
                <td class="whitespace-nowrap px-2.5 py-2 font-mono text-[11px] text-slate-500">
                  {{ log.timestamp }}
                </td>
                <td class="whitespace-nowrap px-2.5 py-2 font-semibold text-slate-800">
                  {{ log.userName }}
                </td>
                <td class="whitespace-nowrap px-2.5 py-2">
                  <span
                    class="rounded px-1.5 py-0.5 text-[10px] font-bold"
                    :class="{
                      'bg-amber-100 text-amber-800': log.severity === 'vault_access',
                      'bg-rose-100 text-rose-800': log.severity === 'warning',
                      'bg-slate-100 text-slate-700': log.severity === 'info',
                    }"
                  >
                    {{ log.action }}
                  </span>
                </td>
                <td class="px-2.5 py-2 text-slate-600">{{ log.detail }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <AddChannelModal v-if="showAddChannelModal" @close="showAddChannelModal = false" />
  </div>
</template>
