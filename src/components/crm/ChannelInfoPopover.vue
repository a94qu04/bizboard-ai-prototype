<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { AlertCircle, X } from 'lucide-vue-next'
import type { CustomerAccount } from '@/types/domain'

defineProps<{
  customer: CustomerAccount
}>()

const isOpen = ref(false)
const rootRef = ref<HTMLElement | null>(null)

function togglePopover() {
  isOpen.value = !isOpen.value
}

function handleOutsideClick(event: MouseEvent) {
  if (!isOpen.value) return
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <span ref="rootRef" class="relative inline-flex shrink-0 items-center" @click.stop>
    <button
      type="button"
      title="查看完整通路屬性"
      aria-label="查看完整通路屬性"
      :aria-expanded="isOpen"
      class="inline-flex h-6 w-6 items-center justify-center rounded-full border transition"
      :class="
        isOpen
          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
          : 'border-indigo-300 bg-white/90 text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-600 dark:bg-slate-800 dark:text-indigo-300'
      "
      @click.stop="togglePopover"
    >
      <AlertCircle class="h-3.5 w-3.5" />
    </button>

    <div
      v-if="isOpen"
      class="fixed inset-x-4 z-50 mt-2 rounded-xl border border-indigo-200 bg-white p-3.5 text-left text-xs text-slate-700 shadow-xl ring-1 ring-slate-900/5 dark:border-indigo-700 dark:bg-slate-900 dark:text-slate-200 md:absolute md:inset-x-auto md:left-0 md:top-full md:w-72"
      @click.stop
    >
      <div class="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-700">
        <span class="font-bold text-indigo-900 dark:text-indigo-200">通路屬性詳情</span>
        <button
          type="button"
          aria-label="關閉通路屬性"
          class="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          @click.stop="isOpen = false"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>
      <dl class="space-y-1.5 text-[11px]">
        <div class="flex justify-between gap-2">
          <dt class="shrink-0 text-slate-500">通路類型</dt>
          <dd class="font-semibold text-slate-900 dark:text-slate-100">{{ customer.channelType }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="shrink-0 text-slate-500">負責業務</dt>
          <dd class="font-semibold text-slate-900 dark:text-slate-100">{{ customer.ownerName }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="shrink-0 text-slate-500">合約到期</dt>
          <dd class="font-mono font-semibold text-slate-900 dark:text-slate-100">{{ customer.contractEnd }}</dd>
        </div>
        <div class="flex justify-between gap-2 border-t border-slate-100 pt-1.5 dark:border-slate-700">
          <dt class="shrink-0 text-slate-500">預設扣點</dt>
          <dd class="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
            回饋 {{ customer.defaultRebatePercent }}% · 後扣 {{ customer.defaultBackendFeePercent }}% · 退貨 {{ customer.defaultReturnRatePercent }}%
          </dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="shrink-0 text-slate-500">圖片規格</dt>
          <dd class="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {{ customer.imageSpec.width }}×{{ customer.imageSpec.height }} {{ customer.imageSpec.format }}
          </dd>
        </div>
      </dl>
    </div>
  </span>
</template>
