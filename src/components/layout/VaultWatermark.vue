<script setup lang="ts">
import { computed } from 'vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()

const watermarkText = computed(() => {
  const u = store.currentUser
  return `CONFIDENTIAL · ${u.name} (${u.roleLabel}) · ${u.email} · finance_vault`
})
</script>

<template>
  <div v-if="store.hasVaultAccess" class="vault-watermark" aria-hidden="true">
    <div
      class="grid h-[140vh] w-[140vw] -translate-x-24 -translate-y-24 -rotate-24 grid-cols-3 gap-12 p-8"
    >
      <div
        v-for="n in 18"
        :key="n"
        class="flex items-center justify-center whitespace-nowrap text-sm font-bold tracking-widest text-slate-900"
      >
        {{ watermarkText }}
      </div>
    </div>
  </div>
</template>
