import type { ChannelImageSpec } from '@/types/domain'

export const CHANNEL_IMAGE_SPECS: ChannelImageSpec[] = [
  {
    id: 'momo',
    channelName: 'Momo 購物網 (1000×1000 切片)',
    width: 1000,
    height: 1000,
    maxFileSizeKb: 500,
    format: 'JPG',
    contactEmail: 'vendor-ops@momoshop.example.tw',
    mailSubjectTemplate: '[商品長圖切片素材] {sku} {productName} - Momo 1000x1000',
  },
  {
    id: 'pchome',
    channelName: 'PChome 24h (800×800 切片)',
    width: 800,
    height: 800,
    maxFileSizeKb: 400,
    format: 'JPG',
    contactEmail: 'media-review@pchome.example.tw',
    mailSubjectTemplate: '[PChome 24h 詳情圖切片] {sku} {productName}',
  },
  {
    id: 'shopee',
    channelName: '蝦皮商城 (1024×1024 切片)',
    width: 1024,
    height: 1024,
    maxFileSizeKb: 600,
    format: 'WebP',
    contactEmail: 'mall-am@shopee.example.tw',
    mailSubjectTemplate: '[蝦皮商城規格圖] {sku} {productName}',
  },
  {
    id: 'dahua',
    channelName: '大華超市 DM (1200×900 橫幅)',
    width: 1200,
    height: 900,
    maxFileSizeKb: 800,
    format: 'PNG',
    contactEmail: 'dm-design@dahuamart.example.tw',
    mailSubjectTemplate: '[大華超市檔期圖檔] {sku} {productName}',
  },
]

export const WAREHOUSE_LIST = [
  { id: 'wh-hq', name: '公司總倉' },
  { id: 'wh-momo', name: 'Momo 寄賣倉' },
  { id: 'wh-south', name: '南部物流倉' },
] as const

export const CHANNEL_KEYS = [
  { key: 'momo', label: 'Momo 購物' },
  { key: 'dahua', label: '大華超市' },
  { key: 'b2b', label: '企業直客' },
] as const
