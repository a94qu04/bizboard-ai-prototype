<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Bot, Check, Mic, Send, ShieldAlert, Sparkles, X } from 'lucide-vue-next'
import {
  getRoleQuickPrompts,
  processAiQuery,
  type AiActionCard,
} from '@/core/aiAssistantEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

interface ChatMessage {
  id: string
  sender: 'user' | 'ai'
  text: string
  blockedByAcl?: boolean
  actionCard?: AiActionCard
  cardSubmitted?: boolean
}

const store = useBizBoardStore()
const isOpen = ref(false)
const inputText = ref('')
const scrollEl = ref<HTMLElement | null>(null)

const messages = ref<ChatMessage[]>([
  {
    id: 'welcome',
    sender: 'ai',
    text: '您好！我是 BizBoard AI 智慧助理。我會嚴格遵守您當前職級的 ACL-Before-AI 權限隔離，協助查詢庫存、執行通路逆推計價，或一句話草擬庫存鎖定確認卡。',
  },
])

const quickPrompts = computed(() => getRoleQuickPrompts(store.activeRole))

async function scrollToBottom() {
  await nextTick()
  if (scrollEl.value) {
    scrollEl.value.scrollTop = scrollEl.value.scrollHeight
  }
}

function sendPrompt(text?: string) {
  const q = (text ?? inputText.value).trim()
  if (!q) return

  messages.value.push({
    id: `u-${Date.now()}`,
    sender: 'user',
    text: q,
  })
  inputText.value = ''

  const response = processAiQuery(q, store.currentUser, store.resolvedProducts)

  if (response.blockedByAcl) {
    store.appendAuditLog(
      'AI ACL 權限攔截',
      'AI Copilot',
      `使用者查詢「${q}」遭 ACL-Before-AI 擋下`,
      'warning'
    )
  } else if (/成本|底線|返利|秘密/.test(q) && store.hasVaultAccess) {
    store.appendAuditLog(
      'AI 查閱機密成本',
      'finance_vault',
      `透過 AI Copilot 查詢「${q}」`,
      'vault_access'
    )
  }

  messages.value.push({
    id: `a-${Date.now() + 1}`,
    sender: 'ai',
    text: response.text,
    blockedByAcl: response.blockedByAcl,
    actionCard: response.actionCard,
  })

  scrollToBottom()
}

function confirmActionCard(msg: ChatMessage) {
  if (!msg.actionCard || msg.cardSubmitted) return
  const res = store.createStockReservation({
    productId: msg.actionCard.productId,
    warehouseId: msg.actionCard.warehouseId,
    warehouseName: msg.actionCard.warehouseName,
    quantity: msg.actionCard.quantity,
    customerName: msg.actionCard.customerName,
    hours: msg.actionCard.hours,
  })
  msg.cardSubmitted = true
  messages.value.push({
    id: `sys-${Date.now()}`,
    sender: 'ai',
    text: res.ok
      ? `✅ 確認卡已執行：成功為【${msg.actionCard.customerName}】鎖定「${msg.actionCard.productName}」× ${msg.actionCard.quantity}，並已即時扣除自由可售池！`
      : `⚠️ ${res.message}`,
  })
  scrollToBottom()
}

function simulateVoiceInput() {
  inputText.value = '幫大華超市鎖定 5 台清淨機'
  store.showToast('🎙️ 語音轉文字完成：「幫大華超市鎖定 5 台清淨機」')
}
</script>

<template>
  <!-- 右下角懸浮按鈕 -->
  <button
    v-if="!isOpen"
    type="button"
    class="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:scale-105 md:bottom-6 md:right-6 md:px-5 md:py-3.5 md:text-sm"
    @click="isOpen = true"
  >
    <Bot class="h-5 w-5" />
    <span>BizBoard AI 助理</span>
  </button>

  <!-- 懸浮抽屜對話框 -->
  <div
    v-else
    class="fixed bottom-20 right-3 z-50 flex h-[min(560px,calc(100vh-7rem))] w-[380px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 md:bottom-5 md:right-5"
  >
    <!-- Header -->
    <div class="flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-900 px-4 py-3 text-white">
      <div class="flex items-center gap-2">
        <Sparkles class="h-4 w-4 text-amber-300" />
        <div>
          <div class="text-sm font-bold">BizBoard AI 智慧助理</div>
          <div class="text-[10px] text-indigo-200">
            目前角色：{{ store.currentUser.roleLabel }} · ACL-Before-AI 啟用中
          </div>
        </div>
      </div>
      <button type="button" class="rounded-lg p-1 text-slate-300 hover:bg-white/10" @click="isOpen = false">
        <X class="h-4 w-4" />
      </button>
    </div>

    <!-- 快捷問題區 -->
    <div class="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 p-2.5">
      <button
        v-for="prompt in quickPrompts"
        :key="prompt"
        type="button"
        class="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50"
        @click="sendPrompt(prompt)"
      >
        {{ prompt }}
      </button>
    </div>

    <!-- 訊息區 -->
    <div ref="scrollEl" class="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
      <div
        v-for="m in messages"
        :key="m.id"
        class="flex flex-col"
        :class="m.sender === 'user' ? 'items-end' : 'items-start'"
      >
        <div
          class="max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed"
          :class="
            m.sender === 'user'
              ? 'bg-indigo-600 text-white'
              : m.blockedByAcl
              ? 'border border-rose-200 bg-rose-50 text-rose-900'
              : 'border border-slate-200 bg-slate-50 text-slate-800'
          "
        >
          <div v-if="m.blockedByAcl" class="mb-1 flex items-center gap-1 font-bold text-rose-700">
            <ShieldAlert class="h-3.5 w-3.5" />
            安全權限隔離
          </div>
          {{ m.text }}
        </div>

        <!-- 結構化確認卡片 -->
        <div
          v-if="m.actionCard"
          class="mt-2 w-[88%] rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs"
        >
          <div class="font-bold text-indigo-950">📋 {{ m.actionCard.title }}</div>
          <div class="mt-1.5 space-y-0.5 text-slate-700">
            <div>商品：{{ m.actionCard.productName }}</div>
            <div>倉庫：{{ m.actionCard.warehouseName }}</div>
            <div>客戶：{{ m.actionCard.customerName }}</div>
            <div>數量：<strong>{{ m.actionCard.quantity }}</strong>（保留 {{ m.actionCard.hours }} 小時）</div>
          </div>
          <button
            type="button"
            :disabled="m.cardSubmitted"
            class="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:bg-emerald-600"
            @click="confirmActionCard(m)"
          >
            <Check class="h-3.5 w-3.5" />
            {{ m.cardSubmitted ? '已執行鎖定' : '確認送出鎖定單' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 輸入列 -->
    <form class="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5" @submit.prevent="sendPrompt()">
      <button
        type="button"
        title="模擬語音輸入"
        class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
        @click="simulateVoiceInput"
      >
        <Mic class="h-4 w-4" />
      </button>
      <input
        v-model="inputText"
        type="text"
        placeholder="輸入查詢庫存、逆推試算或鎖定指令..."
        class="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
      />
      <button
        type="submit"
        class="rounded-lg bg-indigo-600 p-2 text-white hover:bg-indigo-700"
      >
        <Send class="h-4 w-4" />
      </button>
    </form>
  </div>
</template>
