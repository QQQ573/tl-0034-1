export type WorkOrderStatus =
  | 'pending_detection'
  | 'detecting'
  | 'waiting_spare_parts'
  | 'repairing'
  | 'quality_check'
  | 'completed'
  | 'picked_up'

export type FaultType = 'screen_crack' | 'battery_bulge' | 'motherboard_water' | 'other'

export type SparePartStatus = 'in_stock' | 'in_transit' | 'out_of_stock' | 'not_needed'

export interface SparePartLogistics {
  node: string
  status: 'completed' | 'in_transit' | 'pending'
  time: string
  location: string
}

export interface TechnicianNote {
  time: string
  content: string
  author: string
}

export interface WorkOrder {
  id: string
  storeId: string
  customerName: string
  customerPhone: string
  phoneModel: string
  faultType: FaultType
  faultDescription: string
  status: WorkOrderStatus
  currentProcess: string
  estimatedPickupTime: string
  createTime: string
  updateTime: string
  isOverdue: boolean
  overdueReason?: string
  sparePartStatus: SparePartStatus
  sparePartLogistics: SparePartLogistics[]
  technicianNotes: TechnicianNote[]
  repairCost?: number
  technician?: string
}

export interface StoreInfo {
  id: string
  name: string
  address: string
  manager: string
  phone: string
  region: string
}

export interface QueueSnapshot {
  time: string
  pendingDetection: number
  detecting: number
  waitingSpareParts: number
  repairing: number
  qualityCheck: number
  completed: number
}

export interface StoreAlert {
  storeId: string
  alertType: 'queue_overload'
  triggeredAt: string
  severity: 'warning' | 'critical'
  description: string
  dismissed: boolean
  dismissedReason?: string
  dismissedAt?: string
}

export interface StoreDailyStats {
  storeId: string
  date: string
  totalOrders: number
  completedOrders: number
  overdueOrders: number
  queueHistory: QueueSnapshot[]
  avgPendingDetection7Days: number
}

export interface DashboardFilters {
  date: string
  storeIds: string[]
}
