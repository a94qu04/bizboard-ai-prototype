<script setup lang="ts">
import { ref } from 'vue'
import { Building2, Plus, X } from 'lucide-vue-next'
import { SALES_STAFF_LIST } from '@/config/roles'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const emit = defineEmits<{ close: []; created: [customerId: string] }>()
const store = useBizBoardStore()

const name = ref('')
const channelType = ref('大型綜合電商')
const defaultRebatePercent = ref(8)
const defaultBackendFeePercent = ref(4)
const defaultReturnRatePercent = ref(2)
const contactEmail = ref('')
const imageWidth = ref(1000)
const imageHeight = ref(1000)
const imageFormat = ref<'JPG' | 'PNG' | 'WebP'>('JPG')
const ownerId = ref<string>(
  !store.hasAllChannelsAccess
    ? store.currentUser.id
    : SALES_STAFF_LIST[0].id
)

function handleSubmit() {
  if (!name.value.trim()) {
    store.showToast('請輸入通路 / 客戶名稱')
    return
  }
  const owner = !store.hasAllChannelsAccess
    ? { id: store.currentUser.id, name: store.currentUser.name }
    : SALES_STAFF_LIST.find((s) => s.id === ownerId.value) ?? SALES_STAFF_LIST[0]
  const created = store.addCustomerChannel({
    name: name.value,
    channelType: channelType.value,
    defaultRebatePercent: defaultRebatePercent.value,
    defaultBackendFeePercent: defaultBackendFeePercent.value,
    defaultReturnRatePercent: defaultReturnRatePercent.value,
    contactEmail: contactEmail.value,
    imageWidth: imageWidth.value,
    imageHeight: imageHeight.value,
    imageFormat: imageFormat.value,
    ownerId: owner.id,
    ownerName: owner.name,
  })
  emit('created', created.id)
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <div class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div class="flex items-center gap-2">
          <Building2 class="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-50">＋ 新增合作通路 / 客戶</h3>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <form class="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 text-xs" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="font-semibold text-slate-700">通路 / 客戶名稱 *</label>
            <input
              v-model="name"
              type="text"
              placeholder="例如：蝦皮商城官方旗艦店"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label class="font-semibold text-slate-700">通路類別</label>
            <select v-model="channelType" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              <option value="大型綜合電商">大型綜合電商</option>
              <option value="連鎖實體量販">連鎖實體量販</option>
              <option value="藥妝實體通路">藥妝實體通路</option>
              <option value="百貨專櫃通路">百貨專櫃通路</option>
              <option value="企業福委 / B2B">企業福委 / B2B</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="font-semibold text-slate-700">預設回饋 (%)</label>
            <input v-model.number="defaultRebatePercent" type="number" step="0.5" min="0" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">預設後扣 (%)</label>
            <input v-model.number="defaultBackendFeePercent" type="number" step="0.5" min="0" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">預估退貨率 (%)</label>
            <input v-model.number="defaultReturnRatePercent" type="number" step="0.5" min="0" class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="font-semibold text-slate-700">窗口信箱</label>
            <input
              v-model="contactEmail"
              type="email"
              placeholder="buyer@channel.example.tw"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label class="font-semibold text-slate-700">指派負責業務</label>
            <select
              v-model="ownerId"
              :disabled="!store.hasAllChannelsAccess"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-70"
            >
              <option v-for="s in SALES_STAFF_LIST" :key="s.id" :value="s.id">{{ s.label }}</option>
            </select>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div class="font-bold text-slate-700">預設圖片裁切規格（自動同步至長圖切片器）</div>
          <div class="mt-2 grid grid-cols-3 gap-3">
            <div>
              <label class="text-slate-600">寬度 (px)</label>
              <input v-model.number="imageWidth" type="number" step="50" min="200" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono" />
            </div>
            <div>
              <label class="text-slate-600">高度 (px)</label>
              <input v-model.number="imageHeight" type="number" step="50" min="200" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono" />
            </div>
            <div>
              <label class="text-slate-600">輸出格式</label>
              <select v-model="imageFormat" class="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5">
                <option value="JPG">JPG</option>
                <option value="PNG">PNG</option>
                <option value="WebP">WebP</option>
              </select>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700" @click="emit('close')">
            取消
          </button>
          <button
            type="submit"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
          >
            <Plus class="h-4 w-4" />
            建立並同步至全站
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
