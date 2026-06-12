import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  WorkOrder,
  StoreInfo,
  StoreDailyStats,
  StoreAlert,
  DashboardFilters
} from '@/types'
import storesJson from '@/mock/stores.json'
import { generateWorkOrders, generateDailyStats, getToday } from '@/mock/dataGenerator'

export const useDashboardStore = defineStore('dashboard', () => {
  const stores = ref<StoreInfo[]>(storesJson as StoreInfo[])

  const filters = ref<DashboardFilters>({
    date: getToday(),
    storeIds: storesJson.map(s => s.id)
  })

  const workOrders = ref<WorkOrder[]>([])
  const dailyStats = ref<StoreDailyStats[]>([])
  const alerts = ref<StoreAlert[]>([])
  const selectedOrderId = ref<string | null>(null)
  const drawerVisible = ref(false)
  const alertModalVisible = ref(false)
  const alertModalStoreId = ref<string | null>(null)
  const lastSyncTime = ref('')
  const dismissedStoreIds = ref<string[]>([])

  function loadData() {
    workOrders.value = generateWorkOrders(stores.value, filters.value.date)
    dailyStats.value = generateDailyStats(stores.value, filters.value.date, workOrders.value)
    lastSyncTime.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    detectAlerts()
  }

  function detectAlerts() {
    const newAlerts: StoreAlert[] = []
    dailyStats.value.forEach(stat => {
      const threshold = stat.avgPendingDetection7Days * 1.5
      const recentSnapshots = stat.queueHistory.slice(-3)
      const allOverThreshold = recentSnapshots.every(s => s.pendingDetection > threshold)

      if (allOverThreshold && !dismissedStoreIds.value.includes(stat.storeId)) {
        const existing = alerts.value.find(a =>
          a.storeId === stat.storeId && a.alertType === 'queue_overload' && !a.dismissed
        )
        if (!existing) {
          const store = stores.value.find(s => s.id === stat.storeId)!
          newAlerts.push({
            storeId: stat.storeId,
            alertType: 'queue_overload',
            triggeredAt: new Date().toISOString(),
            severity: 'warning',
            description: `${store.name} 连续3个时段待检测队列超过7日均值50%，请关注`,
            dismissed: false
          })
        }
      }
    })
    const existingDismissed = alerts.value.filter(a => a.dismissed)
    const existingActive = alerts.value.filter(a => !a.dismissed && !dismissedStoreIds.value.includes(a.storeId))
    alerts.value = [...existingDismissed, ...existingActive, ...newAlerts]
  }

  function dismissAlert(storeId: string, reason: string) {
    const alert = alerts.value.find(a => a.storeId === storeId && !a.dismissed)
    if (alert) {
      alert.dismissed = true
      alert.dismissedReason = reason
      alert.dismissedAt = new Date().toISOString()
    }
    if (!dismissedStoreIds.value.includes(storeId)) {
      dismissedStoreIds.value.push(storeId)
    }
  }

  function hasActiveAlert(storeId: string): boolean {
    if (dismissedStoreIds.value.includes(storeId)) return false
    return alerts.value.some(a => a.storeId === storeId && !a.dismissed)
  }

  function getStoreAlert(storeId: string): StoreAlert | undefined {
    if (dismissedStoreIds.value.includes(storeId)) return undefined
    return alerts.value.find(a => a.storeId === storeId && !a.dismissed)
  }

  const filteredOrders = computed(() => {
    return workOrders.value.filter(o =>
      filters.value.storeIds.includes(o.storeId)
    )
  })

  function getOrdersByStore(storeId: string): WorkOrder[] {
    return workOrders.value.filter(o => o.storeId === storeId)
  }

  function getStoreStats(storeId: string): StoreDailyStats | undefined {
    return dailyStats.value.find(s => s.storeId === storeId)
  }

  function getStoreInfo(storeId: string): StoreInfo | undefined {
    return stores.value.find(s => s.id === storeId)
  }

  function selectOrder(orderId: string) {
    selectedOrderId.value = orderId
    drawerVisible.value = true
  }

  function closeDrawer() {
    drawerVisible.value = false
    selectedOrderId.value = null
  }

  function openAlertModal(storeId: string) {
    alertModalStoreId.value = storeId
    alertModalVisible.value = true
  }

  function closeAlertModal() {
    alertModalVisible.value = false
    alertModalStoreId.value = null
  }

  const selectedOrder = computed(() => {
    if (!selectedOrderId.value) return null
    return workOrders.value.find(o => o.id === selectedOrderId.value) || null
  })

  const overdueOrders = computed(() => {
    return filteredOrders.value.filter(o => o.isOverdue)
  })

  function getOverdueOrdersByStore(storeId: string): WorkOrder[] {
    return getOrdersByStore(storeId).filter(o => o.isOverdue)
  }

  function setDate(date: string) {
    filters.value.date = date
    loadData()
  }

  function toggleStore(storeId: string) {
    const idx = filters.value.storeIds.indexOf(storeId)
    if (idx >= 0) {
      filters.value.storeIds.splice(idx, 1)
    } else {
      filters.value.storeIds.push(storeId)
    }
  }

  function selectAllStores() {
    filters.value.storeIds = stores.value.map(s => s.id)
  }

  function clearStores() {
    filters.value.storeIds = []
  }

  const sortedStores = computed(() => {
    const filtered = stores.value.filter(s => filters.value.storeIds.includes(s.id))
    return filtered.sort((a, b) => {
      const aAlert = hasActiveAlert(a.id) ? 1 : 0
      const bAlert = hasActiveAlert(b.id) ? 1 : 0
      return bAlert - aAlert
    })
  })

  const globalSummary = computed(() => {
    const allStats = dailyStats.value.filter(s => filters.value.storeIds.includes(s.storeId))
    return {
      totalOrders: allStats.reduce((s, x) => s + x.totalOrders, 0),
      completedOrders: allStats.reduce((s, x) => s + x.completedOrders, 0),
      overdueOrders: overdueOrders.value.length,
      alertStores: stores.value.filter(s =>
        filters.value.storeIds.includes(s.id) && hasActiveAlert(s.id)
      ).length
    }
  })

  function syncData() {
    loadData()
  }

  loadData()

  return {
    stores,
    filters,
    workOrders,
    dailyStats,
    alerts,
    selectedOrderId,
    drawerVisible,
    alertModalVisible,
    alertModalStoreId,
    lastSyncTime,
    filteredOrders,
    sortedStores,
    selectedOrder,
    overdueOrders,
    globalSummary,
    loadData,
    detectAlerts,
    dismissAlert,
    hasActiveAlert,
    getStoreAlert,
    getOrdersByStore,
    getStoreStats,
    getStoreInfo,
    getOverdueOrdersByStore,
    selectOrder,
    closeDrawer,
    openAlertModal,
    closeAlertModal,
    setDate,
    toggleStore,
    selectAllStores,
    clearStores,
    syncData
  }
})
