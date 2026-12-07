<script setup lang="ts">
import AdminWorkspace from '@/components/admin/AdminWorkspace.vue'
import AiCopilotDrawer from '@/components/ai/AiCopilotDrawer.vue'
import CrmWorkspace from '@/components/crm/CrmWorkspace.vue'
import TopRoleBar from '@/components/layout/TopRoleBar.vue'
import VaultWatermark from '@/components/layout/VaultWatermark.vue'
import ProductsWorkspace from '@/components/products/ProductsWorkspace.vue'
import RadarWorkspace from '@/components/radar/RadarWorkspace.vue'
import TasksWorkspace from '@/components/tasks/TasksWorkspace.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-20">
    <!-- 防拍機密浮水印（僅 GM / PM / 採購啟用） -->
    <VaultWatermark />

    <!-- 頂部職級切換器與四大核心工作區導覽 -->
    <TopRoleBar />

    <!-- 主工作區內容 -->
    <main class="relative z-10 mx-auto max-w-7xl px-4 py-6">
      <RadarWorkspace v-if="store.activeTab === 'radar'" />
      <ProductsWorkspace v-else-if="store.activeTab === 'products'" />
      <TasksWorkspace v-else-if="store.activeTab === 'tasks'" />
      <CrmWorkspace v-else-if="store.activeTab === 'crm'" />
      <AdminWorkspace
        v-else-if="store.activeTab === 'admin' && store.currentPermission.canManageAdminRules"
      />
    </main>

    <!-- 全站右下角懸浮 AI 智慧對話框 -->
    <AiCopilotDrawer />

    <!-- 全域輕量提示 Toast -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="store.toastMessage"
        class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
      >
        {{ store.toastMessage }}
      </div>
    </Transition>
  </div>
</template>
