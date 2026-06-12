<template>
  <div
    class="store-card card"
    :class="{ 'card-alert': showAlertHighlight, 'card-top': showAlertHighlight }"
  >
    <div class="card-header">
      <div class="store-info">
        <div class="store-name">
          <span v-if="hasAlert" class="alert-badge" title="队列积压告警">
            ⚠️
          </span>
          {{ store.name }}
        </div>
        <div class="store-meta">
          <span class="region-tag">{{ store.region }}</span>
          <span class="manager-text">店长: {{ store.manager }}</span>
          <span class="phone-text">{{ store.phone }}</span>
        </div>
      </div>
      <div class="card-stats">
        <div class="stat-item">
          <span class="stat-value">{{ stats?.totalOrders || 0 }}</span>
          <span class="stat-label">总单</span>
        </div>
        <div class="stat-item stat-success">
          <span class="stat-value">{{ stats?.completedOrders || 0 }}</span>
          <span class="stat-label">完成</span>
        </div>
        <div class="stat-item" :class="{ 'stat-danger': overdueList.length > 0 }">
          <span class="stat-value">{{ overdueList.length }}</span>
          <span class="stat-label">超时</span>
        </div>
      </div>
    </div>

    <div v-if="hasAlert" class="alert-strip">
      <span class="alert-icon">⚠️</span>
      <span class="alert-text">{{ alert?.description }}</span>
      <button class="alert-dismiss-btn" @click="onDismissAlert">
        标记为活动促销
      </button>
    </div>

    <div class="funnel-section">
      <div class="section-title">
        <span>📊 工单漏斗</span>
        <span class="section-hint">实时工序分布</span>
      </div>
      <div ref="chartRef" class="funnel-chart"></div>
    </div>

    <div class="queue-stats">
      <div class="section-title">
        <span>📋 队列概览</span>
        <span v-if="stats" class="avg-hint">
          7日待检均值: <b>{{ stats.avgPendingDetection7Days.toFixed(1) }}</b>
        </span>
      </div>
      <div class="queue-grid">
        <div
          class="queue-item"
          :class="{ 'queue-overload': isPendingOverloaded }"
        >
          <span class="queue-label">待检测</span>
          <span class="queue-count">{{ queueCounts.pendingDetection }}</span>
          <span v-if="isPendingOverloaded" class="queue-overload-tag">超阈值</span>
        </div>
        <div class="queue-item">
          <span class="queue-label">检测中</span>
          <span class="queue-count">{{ queueCounts.detecting }}</span>
        </div>
        <div class="queue-item">
          <span class="queue-label">等备件</span>
          <span class="queue-count">{{ queueCounts.waitingSpareParts }}</span>
        </div>
        <div class="queue-item">
          <span class="queue-label">维修中</span>
          <span class="queue-count">{{ queueCounts.repairing }}</span>
        </div>
        <div class="queue-item">
          <span class="queue-label">质检中</span>
          <span class="queue-count">{{ queueCounts.qualityCheck }}</span>
        </div>
        <div class="queue-item queue-completed">
          <span class="queue-label">待取/已取</span>
          <span class="queue-count">{{ queueCounts.finished }}</span>
        </div>
      </div>
    </div>

    <div v-if="overdueList.length > 0" class="overdue-section">
      <div class="section-title">
        <span>⏰ 超时工单 ({{ overdueList.length }})</span>
        <span class="section-hint">点击查看详情</span>
      </div>
      <div class="overdue-list">
        <div
          v-for="order in overdueList.slice(0, 3)"
          :key="order.id"
          class="overdue-item"
          @click="onSelectOrder(order.id)"
        >
          <div class="overdue-main">
            <span class="order-id">{{ order.id.slice(-6) }}</span>
            <span class="order-model">{{ order.phoneModel }}</span>
          </div>
          <div class="overdue-sub">
            <span class="fault-badge" :class="'fault-' + order.faultType">
              {{ getFaultTypeName(order.faultType) }}
            </span>
            <span class="order-process">{{ order.currentProcess }}</span>
          </div>
          <span class="overdue-arrow">→</span>
        </div>
        <div
          v-if="overdueList.length > 3"
          class="overdue-more"
          @click="expandAll = !expandAll"
        >
          {{ expandAll ? '收起' : `查看全部 ${overdueList.length} 单` }}
        </div>
        <div v-if="expandAll && overdueList.length > 3" class="overdue-list expanded">
          <div
            v-for="order in overdueList.slice(3)"
            :key="order.id"
            class="overdue-item"
            @click="onSelectOrder(order.id)"
          >
            <div class="overdue-main">
              <span class="order-id">{{ order.id.slice(-6) }}</span>
              <span class="order-model">{{ order.phoneModel }}</span>
            </div>
            <div class="overdue-sub">
              <span class="fault-badge" :class="'fault-' + order.faultType">
                {{ getFaultTypeName(order.faultType) }}
              </span>
              <span class="order-process">{{ order.currentProcess }}</span>
            </div>
            <span class="overdue-arrow">→</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card-footer">
      <div class="pending-history">
        <span class="history-label">近3时段待检:</span>
        <div class="history-bars">
          <div
            v-for="(item, idx) in recentPendingHistory"
            :key="idx"
            class="history-bar-wrapper"
          >
            <div
              class="history-bar"
              :class="{ over: isPendingOverThreshold(item) }"
              :style="{ height: getBarHeight(item) + 'px' }"
            ></div>
            <span class="bar-value">{{ item }}</span>
          </div>
          <div class="threshold-line" :title="'阈值: ' + threshold.toFixed(1)">
            阈值 {{ threshold.toFixed(1) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { StoreInfo, FaultType } from '@/types'
import { useDashboardStore } from '@/stores/dashboard'

const props = defineProps<{
  store: StoreInfo
}>()

const dashboard = useDashboardStore()
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
const expandAll = ref(false)

const stats = computed(() => dashboard.getStoreStats(props.store.id))
const orders = computed(() => dashboard.getOrdersByStore(props.store.id))
const hasAlert = computed(() => dashboard.hasActiveAlert(props.store.id))
const alert = computed(() => dashboard.getStoreAlert(props.store.id))
const overdueList = computed(() => dashboard.getOverdueOrdersByStore(props.store.id))

const threshold = computed(() => {
  return (stats.value?.avgPendingDetection7Days || 2.5) * 1.5
})

const queueCounts = computed(() => {
  const result = {
    pendingDetection: 0,
    detecting: 0,
    waitingSpareParts: 0,
    repairing: 0,
    qualityCheck: 0,
    finished: 0
  }
  orders.value.forEach(o => {
    switch (o.status) {
      case 'pending_detection': result.pendingDetection++; break
      case 'detecting': result.detecting++; break
      case 'waiting_spare_parts': result.waitingSpareParts++; break
      case 'repairing': result.repairing++; break
      case 'quality_check': result.qualityCheck++; break
      case 'completed':
      case 'picked_up': result.finished++; break
    }
  })
  return result
})

const isPendingOverloaded = computed(() => {
  return queueCounts.value.pendingDetection > threshold.value
})

const showAlertHighlight = computed(() => hasAlert.value || isPendingOverloaded.value)

const recentPendingHistory = computed(() => {
  const history = stats.value?.queueHistory || []
  return history.slice(-3).map(h => h.pendingDetection)
})

function isPendingOverThreshold(val: number): boolean {
  return val > threshold.value
}

function getBarHeight(val: number): number {
  const max = Math.max(...recentPendingHistory.value, threshold.value, 1)
  return Math.max(4, Math.round((val / max) * 32))
}

function getFaultTypeName(type: FaultType): string {
  const map: Record<FaultType, string> = {
    screen_crack: '屏幕碎裂',
    battery_bulge: '电池鼓包',
    motherboard_water: '主板进水',
    other: '其他故障'
  }
  return map[type]
}

function initChart() {
  if (!chartRef.value) return
  chartInstance = echarts.init(chartRef.value)
  renderChart()
}

function renderChart() {
  if (!chartInstance) return
  const counts = queueCounts.value
  const data = [
    { value: counts.pendingDetection, name: '待检测', itemStyle: { color: '#f59e0b' } },
    { value: counts.detecting, name: '检测中', itemStyle: { color: '#06b6d4' } },
    { value: counts.waitingSpareParts, name: '等待备件', itemStyle: { color: '#8b5cf6' } },
    { value: counts.repairing, name: '维修中', itemStyle: { color: '#3b82f6' } },
    { value: counts.qualityCheck, name: '质检中', itemStyle: { color: '#10b981' } },
    { value: counts.finished, name: '完成/取机', itemStyle: { color: '#059669' } }
  ].filter(d => d.value > 0)

  chartInstance.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} 单 ({d}%)',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#334155',
      textStyle: { color: '#f1f5f9', fontSize: 12 }
    },
    series: [
      {
        type: 'funnel',
        left: '5%',
        right: '5%',
        top: 10,
        bottom: 10,
        width: '90%',
        min: 0,
        max: Math.max(...data.map(d => d.value), 1),
        minSize: '20%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          formatter: '{b} {c}',
          color: '#fff',
          fontSize: 11,
          fontWeight: 600
        },
        labelLine: { show: false },
        itemStyle: {
          borderColor: '#1e293b',
          borderWidth: 1
        },
        emphasis: {
          label: { fontSize: 13 },
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' }
        },
        data
      }
    ]
  }, true)
}

function onSelectOrder(orderId: string) {
  dashboard.selectOrder(orderId)
}

function onDismissAlert() {
  dashboard.openAlertModal(props.store.id)
}

function handleResize() {
  chartInstance?.resize()
}

watch(() => [queueCounts.value, stats.value], () => {
  renderChart()
}, { deep: true })

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>

<style scoped>
.store-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: all 0.3s;
}

.store-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
}

.card-top {
  order: -1;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.store-info {
  flex: 1;
  min-width: 0;
}

.store-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
  display: flex;
  align-items: center;
  gap: 6px;
}

.alert-badge {
  animation: shake 0.5s ease-in-out infinite;
}

@keyframes shake {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-10deg); }
  75% { transform: rotate(10deg); }
}

.store-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 4px;
  font-size: 11px;
  color: var(--color-text-secondary);
}

.region-tag {
  background: rgba(59, 130, 246, 0.12);
  color: var(--color-primary-light);
  padding: 1px 7px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 500;
}

.card-stats {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.stat-item {
  text-align: center;
  min-width: 44px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--color-bg);
}

.stat-value {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.2;
}

.stat-label {
  display: block;
  font-size: 10px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}

.stat-success .stat-value {
  color: var(--color-success);
}

.stat-danger .stat-value {
  color: var(--color-danger);
}

.alert-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--color-warning-bg);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
}

.alert-icon {
  font-size: 16px;
}

.alert-text {
  flex: 1;
  color: var(--color-warning);
  font-weight: 500;
}

.alert-dismiss-btn {
  background: var(--color-warning);
  color: #1e293b;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  transition: all 0.2s;
  white-space: nowrap;
}

.alert-dismiss-btn:hover {
  background: #d97706;
  transform: translateY(-1px);
}

.funnel-section {
  margin-top: 2px;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 6px;
  padding: 0 2px;
}

.section-hint {
  font-size: 10px;
  font-weight: 400;
  color: var(--color-text-secondary);
}

.funnel-chart {
  height: 170px;
  width: 100%;
}

.queue-stats {
  margin-top: 2px;
}

.avg-hint {
  font-size: 10px;
  color: var(--color-text-secondary);
  font-weight: 400;
}

.avg-hint b {
  color: var(--color-warning);
  font-weight: 600;
}

.queue-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.queue-item {
  background: var(--color-bg);
  border-radius: 6px;
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.queue-overload {
  border-color: var(--color-warning);
  background: var(--color-warning-bg);
}

.queue-label {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.queue-count {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.queue-overload .queue-count {
  color: var(--color-warning);
}

.queue-completed .queue-count {
  color: var(--color-success);
}

.queue-overload-tag {
  font-size: 9px;
  color: var(--color-warning);
  font-weight: 600;
  background: rgba(245, 158, 11, 0.2);
  padding: 0 5px;
  border-radius: 6px;
}

.overdue-section {
  margin-top: 2px;
}

.overdue-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.overdue-item {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.overdue-item:hover {
  background: rgba(239, 68, 68, 0.15);
  border-color: var(--color-danger);
  transform: translateX(2px);
}

.overdue-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.order-id {
  font-size: 11px;
  font-family: 'SF Mono', monospace;
  color: var(--color-text-secondary);
}

.order-model {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.overdue-sub {
  display: flex;
  flex-direction: column;
  gap: 3px;
  align-items: flex-end;
}

.fault-badge {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.fault-screen_crack {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
}

.fault-battery_bulge {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
}

.fault-motherboard_water {
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
}

.fault-other {
  background: rgba(148, 163, 184, 0.15);
  color: #94a3b8;
}

.order-process {
  font-size: 10px;
  color: var(--color-text-secondary);
}

.overdue-arrow {
  color: var(--color-danger);
  font-size: 14px;
  opacity: 0.6;
}

.overdue-more {
  text-align: center;
  font-size: 11px;
  color: var(--color-primary-light);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
}

.overdue-more:hover {
  background: rgba(59, 130, 246, 0.08);
}

.card-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--color-border);
}

.pending-history {
  display: flex;
  align-items: center;
  gap: 10px;
}

.history-label {
  font-size: 11px;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.history-bars {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex: 1;
  position: relative;
  height: 48px;
}

.history-bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.history-bar {
  width: 20px;
  background: var(--color-primary-light);
  border-radius: 3px 3px 0 0;
  transition: all 0.3s;
}

.history-bar.over {
  background: var(--color-warning);
}

.bar-value {
  font-size: 9px;
  color: var(--color-text-secondary);
  font-family: 'SF Mono', monospace;
}

.threshold-line {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 50%;
  border-top: 1px dashed var(--color-warning);
  font-size: 9px;
  color: var(--color-warning);
  text-align: right;
  padding-right: 4px;
  pointer-events: none;
  opacity: 0.7;
}
</style>