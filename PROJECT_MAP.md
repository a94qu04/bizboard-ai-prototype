# 智能佈告（BizBoard AI）— PROJECT_MAP（外部記憶地圖）

最後更新：2026-12-10

## 1. 專案總覽
- **系統名稱**：**智能佈告**（全站品牌標題、左側邊欄 Logo、瀏覽器 `<title>` 與 AI 助理皆已統一）
- **技術棧**：Vue 3 + TypeScript + Vite 6 + Tailwind CSS 3（支援 `darkMode: 'class'` 高對比深淺色主題：底層 `#090D16`、卡片/側欄 `#131B2E`、懸浮/內嵌 `#1E293B`）+ Pinia + Vitest + Lucide Icons
- **版面架構**：電腦 / 大螢幕（`>= 768px`）採 `md:h-screen md:overflow-hidden md:flex` 固定視口架構，左側導航欄（`h-full shrink-0`）貼齊畫面頂部與左側不隨捲動跑位，僅右側工作區獨立捲動；手機版採底部固定導航。
- **開發總綱**：[GEMINI.md](./GEMINI.md)
- **雙 Schema 模擬**：使用 LocalStorage 分鍵模擬 `public`（`bizboard_schema_public_v2`）與 `finance_vault`（`bizboard_schema_finance_vault_v2`），並嚴格實作 `ACL-Before-UI` 與 `ACL-Before-AI`。
- **個人化狀態儲存**：
  - 深淺色主題偏好：`theme_pref_${userId}`（切換角色自動載入該角色記憶）
  - 角色切換列收合狀態：`bizboard_role_bar_collapsed_v1`
  - 個人任務封存/刪除狀態：`bizboard_user_task_states_v1`（依 `userId` 獨立紀錄）

## 2. 目錄與核心檔案對照表

### `src/types/`（領域型別）
- `src/types/domain.ts`：全站資料模型定義（9 種職級角色、`ThemeMode`、`UserTaskStateMap`、雙 Schema 商品主檔含原廠型號/公司內型號/箱規/圖片、`PromoCampaign`、`NewProductLaunch`、`WarehouseInventory`、`StockReservation`、`CustomFieldSchema`、`TaskItem`、`CustomerAccount`、`CrmTimelineEntry` 含 `meeting` 與 `CrmMeetingMeta`、`AuditLogEntry`）。

### `src/config/`（設定與預設範例資料）
- `src/config/roles.ts`：9 種職級角色權限矩陣（`ROLE_PERMISSIONS`，含 `sales_specialist` 李美玲、`channel_sales` 陳志豪）、示範帳號（`DEMO_USERS`）與業務名單（`SALES_STAFF_LIST`）。
- `src/config/channels.ts`：預設倉庫清單與基礎通路常數。
- `src/config/seedData.ts`：開箱即用預設資料（5 項商品含完整主檔規格與近效期批號、3 位業務各自綁定負責客戶與鎖定庫存、檔期活動專案、新品上市資訊、任務簽核、4 大合作通路 CRM、稽核日誌）。

### `src/core/`（純 TypeScript 商業邏輯與計算引擎 — 零 UI 依賴）
- `src/core/aclFilter.ts`：`canAccessVault`、`canManageAnnouncements`（僅 GM / 業務經理 / PM 可管理公司置頂公告）、`canReadCustomField`、`filterVisibleFieldSchemas`、`filterProductVaultRecord`、`canViewAllChannels`、`filterAccessibleCustomers`（依職級管轄權限過濾通路清單）。
- `src/core/announcementEngine.ts`：`ANNOUNCEMENT_LEVELS`、`ANNOUNCEMENT_TARGET_TABS`、`normalizeAnnouncement`、`isAnnouncementExpired`、`getVisibleSortedAnnouncements`（過濾過期下架公告並依置頂優先＋最後更新時間排序）、`isAnnouncementReadByUser`。
- `src/core/userTaskStateEngine.ts`：`isTaskArchivedForUser`、`isTaskDeletedForUser`、`toggleUserArchiveTask`、`softDeleteUserTask`、`restoreUserTaskState`、`getUserThemeStorageKey`。
- `src/core/pricingEngine.ts`：`calculateReversePricing`（逆推計價與紅線攔截）、`calculateNetRevenueFromPrice`（主管簽核即時實收與毛利率試算）、`calculateMarginPercent`。
- `src/core/bomInventoryEngine.ts`：`calculateProductStockSummary`、`calculateBomAvailability`。
- `src/core/imageSlicerEngine.ts`：`computeImageSlicePlan`（等比例縮放、自訂寬高切片、依 `padLastSlice` 勾選決定末張補白或維持剩餘高度輸出）。
- `src/core/excelDiffEngine.ts`：`diffPastedPriceTable`（🆕新增 / ✏️修改 / ⚪無異動 / ⚠️違規攔截）。
- `src/core/formulaEngine.ts`：`shouldShowCustomField`、`evaluateSafeFormula`。
- `src/core/aiAssistantEngine.ts`：`processAiQuery`、`getRoleQuickPrompts`。
- `src/core/radarEngine.ts`：`sortRadarAlertsByPriority`（紅燈 ➔ 黃燈 ➔ 綠燈穩定排序）、`summarizeRadarAlerts`、`getRadarLevelLabel`。
- `src/core/__tests__/*.test.ts`：對應 10 份 Vitest 單元測試檔案（含 `announcementEngine.test.ts` 與 `aclFilter.test.ts` 公告管理權限測試）。

### `src/adapters/`（外部轉接器）
- `src/adapters/messagingAdapter.ts`：預留 Telegram / LINE / Teams 接口與 Web Share API 報價圖卡分享。

### `src/stores/`（全域狀態管理）
- `src/stores/useBizBoardStore.ts`：Pinia Store，整合雙 Schema LocalStorage 持久化、9 角色切換、角色切換列收合狀態記憶（`isRoleBarCollapsed` / `toggleRoleBarCollapsed`）、個人化深淺色主題記憶（`toggleTheme` / `currentTheme`）、公司置頂公告完整 CRUD（`canManageAnnouncements`、`visibleAnnouncements`、`addAnnouncement`、`updateAnnouncement`、`toggleAnnouncementPin`、`deleteAnnouncement`、`toggleAnnouncementRead`、`isAnnouncementRead`）、依角色管轄權限過濾通路（`accessibleCustomers` / `hasAllChannelsAccess`）、依使用者獨立紀錄任務封存與刪除（`userTaskStates` / `isTaskArchived` / `isTaskDeleted`）、`addCustomerChannel`、`addCustomerMeetingRecord`、商品詳細欄位持久化、首頁跳轉定位 `navigateToTask`、動態欄位 CRUD 與稽核日誌。

### `src/components/`（模組化 UI 元件，單檔皆 < 400 行）
- `src/components/layout/TopRoleBar.vue`：頂部 9 角色即時切換器（支援「收合切換列 / 切換角色」收合為極簡單行徽章並同步 `LocalStorage`）、資安隔離狀態條、個人化深淺色主題切換鈕與「智能佈告」標題列。
- `src/components/layout/WorkspaceNav.vue`：二字精簡主導航（`雷達`/`中台`/`任務`/`客戶`/`規則`），大螢幕 `>= 768px` 固定左側邊欄（頂部含「智能佈告」Logo，`h-full shrink-0` 不隨右側內容捲動）、手機 `< 768px` 固定底部導航列。
- `src/components/layout/VaultWatermark.vue`：特權角色（GM / PM / 採購）防拍浮水印。
- `src/components/common/AddChannelModal.vue`：全站共用「＋ 新增合作通路 / 客戶」彈窗（統一 `max-h-[88vh] flex flex-col overflow-hidden` 搭配 `shrink-0 z-20` 固定置頂標題列與 `✕` 關閉鈕）。
- `src/components/radar/RadarWorkspace.vue`：【雷達】版面收斂設計：預設僅展開「公司置頂公告」（委託 `AnnouncementSection.vue` 管理），「待辦雷達」、「檔期活動專案」、「新品」預設皆收合；每個標題前僅保留單一代表性 Icon；紅/黃/綠燈整併於單一「待辦雷達」卡片並於標題列右側顯示「待處理 X 件」（展開後依紅燈 ➔ 黃燈 ➔ 綠燈排序）；「新品」僅顯示標準牌價（移除各通路專屬價格）。
- `src/components/radar/AnnouncementSection.vue`：【雷達】公司置頂公告區塊元件：依 ACL（`GM` / `業務經理` / `PM`）顯示「＋ 發布佈告」與每張卡片右上角「📌 置頂/取消置頂」、「✏️ 編輯」、「🗑️ 刪除」按鈕（一般業務/助理/工讀生徹底隱藏，僅保留閱讀與「標記已讀」），內建刪除二次確認 Dialog、自動下架隱藏與頁尾最後更新/發布人資訊。
- `src/components/radar/AnnouncementModal.vue`：發布 / 編輯公司佈告彈出視窗（嚴格遵守頂部 `✕` 置頂不被覆蓋規範；含標題必填、三級重要標籤、置頂 Toggle、選填自動下架日期、多行內容與關聯工作區跳轉選單）。
- `src/components/products/ProductsWorkspace.vue`：【中台】工具列按鈕精簡為四字以內（`逆推計價`/`圖片裁切`/`Excel貼上`）、手機 `< 768px` 單排整合「搜尋欄 + 條碼圖示鈕 + 客戶/通路下拉選單」；表格左側商品名稱於手機端監聽 `@scroll` 實作「跟隨手指線性漸進縮窄凍結」：即時計算 `currentNameWidth = Math.max(clientWidth * 0.1, clientWidth * 0.42 - scrollLeft)` 並直接綁定 `:style` 無延遲跟手縮窄（下限 10%），移除 `line-clamp-2` 兩行硬性限制，嚴格鎖定列高與儲存格高度（`h-[76px]` / 內層 `h-[64px]`）讓商品名稱依 `max-h-full overflow-hidden break-words text-[10px] leading-tight` 自然換行多行顯示並自動截斷溢出部分。
- `src/components/products/ProductDetailModal.vue`：商品主檔/規格完整彈窗與「⚙️ 設定顯示欄位」持久化勾選面板（已修復頂部防裁切與滑動）。
- `src/components/products/ReversePricingModal.vue`：通路費用逆推計價試算器（依權限過濾通路、已修復頂部防裁切與滑動）。
- `src/components/products/ImageSlicerModal.vue`：長圖連續切片模擬器（已修復頂部防裁切與滑動）。
- `src/components/products/ExcelDiffModal.vue`：Excel 剪貼簿貼上智慧比對器（已修復頂部防裁切與滑動）。
- `src/components/products/QuoteAndStockModal.vue`：手機報價圖卡、正式報價單預覽、多倉鎖定與釋放庫存（已修復頂部防裁切與滑動）。
- `src/components/tasks/TasksWorkspace.vue`：【任務】個人化封存/刪除分頁、大螢幕 `>= 768px` 右側詳情與左側選中卡片同高度對齊＋一致群組底色、手機 `< 768px` 展開時原卡片收縮為 `sticky top-0` 單行標題列（`truncate`）並與下方詳情共用同群組底色，再點一次收合還原。
- `src/components/tasks/TaskDetailPanel.vue`：任務查核詳情面板（支援 `groupSurface` 與 `embedded` 群組底色模式、進貨成本 ACL 控管、申請售價、預估實收與主管核准售價調整試算）。
- `src/components/crm/CrmWorkspace.vue`：【客戶】合作通路/客戶依管轄權限過濾（主管支援依業務篩選）、手機 `< 768px` 內嵌展開採置頂單行標題（附驚嘆號通路屬性提示鈕）+ 下方詳情不重複通路標題與總覽區塊。
- `src/components/crm/ChannelInfoPopover.vue`：通路名稱旁的驚嘆號（`!`）資訊圖示按鈕與彈出氣泡框，收納完整通路屬性（類型、負責業務、合約到期、預設扣點、圖片規格），支援再次點擊、點擊外部或 `Esc` 收合。
- `src/components/crm/CustomerDetailPanel.vue`：客戶詳情面板（移除卡片主版面長串通路屬性文字改由驚嘆號氣泡框呈現；手機 `embedded` 模式不重複顯示通路標題，直接進入快捷操作、年度返利進度條、新品 5 階段里程碑、互動與會議時間軸、競品破盤監控）。
- `src/components/crm/MeetingRecordModal.vue`：新增會議記錄彈窗（日期時間、地點、與會人員必填驗證；摘要、決議事項、下次跟進日期選填；已套用防裁切與滑動樣式）。
- `src/components/admin/AdminWorkspace.vue`：【規則】企業規則後台（動態新增合作通路、動態自訂欄位 CRUD、跨業務一鍵交接、稽核日誌）。
- `src/components/ai/AiCopilotDrawer.vue`：全站右下角懸浮 BizBoard AI 智慧對話框（手機版自動避開底部導航列）。

## 3. 驗證與部署
- 單元測試：`npm run test`
- 型別檢查與建置：`npm run build`
- 啟動開發預覽：`npm run dev`
- GitHub Pages 自動部署：`.github/workflows/deploy-pages.yml`（搭配 `vite.config.ts` 之 `base: '/bizboard-ai-prototype/'`）
