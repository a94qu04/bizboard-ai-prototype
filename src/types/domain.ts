export type RoleId =
  | 'gm'
  | 'pm'
  | 'purchasing'
  | 'sales_manager'
  | 'senior_sales'
  | 'sales_specialist'
  | 'channel_sales'
  | 'sales_assistant'
  | 'intern'

export interface UserProfile {
  id: string
  name: string
  role: RoleId
  roleLabel: string
  department: string
  email: string
  avatarText: string
  badgeClass: string
}

export interface RolePermission {
  role: RoleId
  label: string
  canAccessFinanceVault: boolean
  canManageAdminRules: boolean
  canApprovePricing: boolean
  canDirectEditPrice: boolean
  requiresSafetyLockApproval: boolean
  canFreezePrice: boolean
  canReserveStock: boolean
  canUpdateCrmProgress: boolean
  canManageAnnouncements: boolean
  description: string
}

export type ProductType = 'physical' | 'service' | 'software' | 'bom_bundle'

export interface BomComponent {
  productId: string
  quantity: number
}

export interface NearExpiryBatch {
  batchNo: string
  expiryDate: string
  daysRemaining: number
  qty: number
  clearanceSuggestion: string
}

export interface ProductPublic {
  id: string
  sku: string
  ean: string
  name: string
  category: string
  type: ProductType
  unit: string
  listPrice: number
  channelPrices: Record<string, number>
  specSummary: string
  // 商品主檔進階規格欄位
  manufacturerModel?: string
  internalModel?: string
  productImageUrl?: string
  unitsPerCarton?: number
  cartonDimensions?: string
  productDimensions?: string
  description?: string
  marketingLongImageUrl?: string
  nearExpiryBatch?: NearExpiryBatch
  bomComponents?: BomComponent[]
  isPriceFrozen: boolean
  freezeReason?: string
  customPublicValues: Record<string, string | number>
  updatedAt: string
  updatedBy: string
}

export interface ProductCostVault {
  productId: string
  baseCostTwd: number
  minMarginPercent: number
  floorPriceTwd: number
  supplierName: string
  secretRebateNote: string
  customSecretValues: Record<string, string | number>
}

export interface ProductResolvedView extends ProductPublic {
  vault?: ProductCostVault
  effectiveMarginPercent?: number
  bomMaxBuildableSets?: number
  bomBottleneckName?: string
  totalOnHand: number
  totalReserved: number
  freeSellablePool: number
  computedCustomValues: Record<string, string | number>
}

export interface WarehouseInventory {
  id: string
  warehouseId: string
  warehouseName: string
  productId: string
  totalOnHand: number
  safetyStock: number
}

export interface StockReservation {
  id: string
  productId: string
  warehouseId: string
  warehouseName: string
  salesUserId: string
  salesUserName: string
  customerName: string
  quantity: number
  expiresAt: string
  createdAt: string
  status: 'active' | 'released' | 'expired'
}

export type CustomFieldType = 'text' | 'number' | 'select' | 'lookup' | 'formula'

export interface CustomFieldSchema {
  id: string
  key: string
  label: string
  hint?: string
  fieldType: CustomFieldType
  isSecret: boolean
  targetEntity: 'product' | 'customer'
  selectOptions?: string[]
  lookupSource?: 'warehouses' | 'customers' | 'suppliers'
  showWhen?: {
    field: 'type' | 'category'
    equals: string
  }
  formula?: string
  allowedUserIds?: string[]
  createdAt: string
  createdBy: string
}

export type ThemeMode = 'light' | 'dark'

export interface UserTaskState {
  archivedTaskIds: string[]
  deletedTaskIds: string[]
}

export type UserTaskStateMap = Record<string, UserTaskState>

export type WorkspaceTab = 'radar' | 'products' | 'tasks' | 'crm' | 'admin'

export type AnnouncementLevel = 'urgent' | 'warning' | 'info'

export type AnnouncementTargetTab = 'products' | 'tasks' | 'crm'

export interface Announcement {
  id: string
  title: string
  content: string
  level: AnnouncementLevel
  pinned: boolean
  author: string
  publishedAt: string
  updatedAt: string
  expiresAt?: string
  targetTab?: AnnouncementTargetTab
  readByUserIds?: string[]
  tag: string
}

export interface RadarAlert {
  id: string
  level: 'red' | 'amber' | 'green'
  category:
    | 'SLA 跟催'
    | '檔期恢復原價'
    | '效期出清'
    | '返利達標'
    | '沉默客戶'
    | '主管異常'
  title: string
  detail: string
  actionLabel: string
  targetTab: WorkspaceTab
  relatedId?: string
  timestamp: string
}

export interface PromoCampaignItem {
  productId: string
  productName: string
  normalPrice: number
  promoPrice: number
}

export interface PromoCampaign {
  id: string
  title: string
  channelKey: string
  channelName: string
  startDate: string
  endDate: string
  statusLabel: string
  linkedTaskId: string
  priceUpdatedAt: string
  items: PromoCampaignItem[]
}

export interface NewProductLaunch {
  id: string
  productId: string
  title: string
  launchDate: string
  linkedTaskId: string
  progressPercent: number
  statusText: string
  infoUpdatedAt: string
}

export type TaskType =
  | 'price_approval'
  | 'promo_notice'
  | 'new_product_milestone'
  | 'sample_loan'
  | 'bundle_gift_check'

export interface TaskSnapshot {
  title: string
  description: string
  proposedPrice?: number
  status: TaskItem['status']
  dueAt: string
}

export interface TaskItem {
  id: string
  type: TaskType
  title: string
  description: string
  assigneeId: string
  assigneeName: string
  creatorId: string
  creatorName: string
  status: 'pending' | 'in_progress' | 'approved' | 'rejected' | 'completed'
  priority: 'red' | 'amber' | 'green'
  dueAt: string
  slaLabel: string
  productId?: string
  channelKey?: string
  channelName?: string
  proposedPrice?: number
  currentPrice?: number
  rebatePercent?: number
  backendFeePercent?: number
  returnRatePercent?: number
  internSafetyLocked?: boolean
  isArchived?: boolean
  isDeleted?: boolean
  previousSnapshot?: TaskSnapshot
  readReceipt?: {
    clientName: string
    openedAt?: string
    openCount: number
  }
  salesChecklist?: {
    sent: boolean
    clientConfirmed: boolean
    photoUploaded: boolean
    photoLabel?: string
  }
  milestones?: {
    stage: string
    done: boolean
  }[]
  giftStockNote?: string
  reviewNotes?: string
}

export interface CrmMeetingMeta {
  dateTime: string
  location: string
  attendees: string
  decisions?: string
  nextFollowUpDate?: string
}

export interface CrmTimelineEntry {
  id: string
  date: string
  author: string
  type: 'visit' | 'negotiation' | 'contract' | 'promo' | 'meeting'
  summary: string
  meetingMeta?: CrmMeetingMeta
}

export interface CompetitorAlert {
  id: string
  date: string
  competitorName: string
  productName: string
  competitorPrice: number
  ourPrice: number
  channel: string
  reporter: string
  note: string
}

export interface CustomerAccount {
  id: string
  channelKey: string
  name: string
  channelType: string
  ownerId: string
  ownerName: string
  annualTargetTwd: number
  currentRevenueTwd: number
  rebateTierPercent: number
  nextTierThresholdTwd: number
  defaultRebatePercent: number
  defaultBackendFeePercent: number
  defaultReturnRatePercent: number
  imageSpec: {
    width: number
    height: number
    format: 'JPG' | 'PNG' | 'WebP'
  }
  silentDays: number
  contactEmail: string
  contractEnd: string
  newProductMilestones: {
    stage: string
    done: boolean
  }[]
  timeline: CrmTimelineEntry[]
  competitorAlerts: CompetitorAlert[]
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  userId: string
  userName: string
  role: RoleId
  action: string
  target: string
  detail: string
  severity: 'info' | 'warning' | 'vault_access'
}

export interface ChannelImageSpec {
  id: string
  channelName: string
  width: number
  height: number
  maxFileSizeKb: number
  format: 'JPG' | 'PNG' | 'WebP'
  contactEmail: string
  mailSubjectTemplate: string
}

export interface DynamicCostItem {
  id: string
  label: string
  percent: number
}

export interface ReversePricingInput {
  targetNetTwd: number
  taxRatePercent: number
  rebatePercent: number
  backendFeePercent: number
  returnRatePercent: number
  extraCosts: DynamicCostItem[]
  floorPriceTwd?: number
}

export interface ReversePricingResult {
  totalDeductionPercent: number
  suggestedUntaxedPrice: number
  suggestedTaxedPrice: number
  estimatedDeductionAmount: number
  estimatedTaxAmount: number
  isValid: boolean
  errorMessage?: string
  isBelowFloor: boolean
  floorDiffTwd?: number
}
