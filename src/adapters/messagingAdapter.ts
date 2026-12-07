/**
 * 萬用通訊軟體轉接器（預留 Telegram / LINE / Microsoft Teams 接口）
 * Phase 1 採純 Web / PWA 運行，透過此 Adapter 保持核心商業邏輯與外部通訊解耦。
 */

export type MessagingChannel = 'web_pwa' | 'telegram' | 'line' | 'teams'

export interface ChatBinding {
  channel: MessagingChannel
  externalChatId: string
  boundUserId: string
  enabled: boolean
}

export interface OutboundMessage {
  channel: MessagingChannel
  recipient: string
  title: string
  body: string
  metadata?: Record<string, string | number>
}

export interface MessagingAdapter {
  sendNotification(msg: OutboundMessage): Promise<{ ok: boolean; traceId: string }>
  shareQuoteCard(title: string, text: string): Promise<'shared' | 'copied'>
}

export const messagingAdapter: MessagingAdapter = {
  async sendNotification(msg: OutboundMessage) {
    // Phase 1：模擬發送並回傳追蹤碼；未來可無縫替換為 Telegram Bot / LINE Messaging API / Teams Webhook
    const traceId = `MSG-${msg.channel.toUpperCase()}-${Date.now().toString(36)}`
    return { ok: true, traceId }
  },

  async shareQuoteCard(title: string, text: string) {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, text })
        return 'shared'
      } catch {
        // 使用者取消或不支援時降級為剪貼簿
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(`${title}\n\n${text}`)
    }
    return 'copied'
  },
}
