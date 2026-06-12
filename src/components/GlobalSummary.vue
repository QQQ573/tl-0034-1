<template>
  <div class="summary-grid">
    <div class="summary-card card">
      <div class="summary-icon total">📋</div>
      <div class="summary-content">
        <div class="summary-value">{{ summary.totalOrders }}</div>
        <div class="summary-label">今日工单总数</div>
      </div>
    </div>

    <div class="summary-card card">
      <div class="summary-icon completed">✅</div>
      <div class="summary-content">
        <div class="summary-value">
          {{ summary.completedOrders }}
          <span class="summary-rate">({{ completionRate }}%)</span>
        </div>
        <div class="summary-label">已完成/待取机</div>
      </div>
    </div>

    <div class="summary-card card">
      <div class="summary-icon overdue">⏰</div>
      <div class="summary-content">
        <div class="summary-value value-danger">{{ summary.overdueOrders }}</div>
        <div class="summary-label">超时工单</div>
      </div>
    </div>

    <div class="summary-card card" :class="{ 'card-alert': summary.alertStores > 0 }">
      <div class="summary-icon alert">⚠️</div>
      <div class="summary-content">
        <div class="summary-value" :class="{ 'value-warning': summary.alertStores > 0 }">
          {{ summary.alertStores }}
        </div>
        <div class="summary-label">告警门店</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'

const dashboard = useDashboardStore()

const summary = computed(() => dashboard.globalSummary)

const completionRate = computed(() => {
  const total = summary.value.totalOrders
  if (total === 0) return 0
  return Math.round((summary.value.completedOrders / total) * 100)
})
</script>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 8px;
}

.summary-card {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.2s;
}

.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
}

.summary-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.summary-icon.total {
  background: rgba(59, 130, 246, 0.15);
}

.summary-icon.completed {
  background: rgba(16, 185, 129, 0.15);
}

.summary-icon.overdue {
  background: rgba(239, 68, 68, 0.15);
}

.summary-icon.alert {
  background: rgba(245, 158, 11, 0.15);
}

.summary-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
}

.summary-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.2;
}

.summary-rate {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-success);
}

.value-danger {
  color: var(--color-danger);
}

.value-warning {
  color: var(--color-warning);
}

.summary-label {
  font-size: 13px;
  color: var(--color-text-secondary);
  font-weight: 500;
}
</style>
