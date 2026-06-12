<template>
  <div class="filter-bar card p-4">
    <div class="filter-header">
      <div class="brand">
        <div class="brand-icon">🔧</div>
        <div>
          <h1 class="brand-title">华强北手机维修 · 运营值班大屏</h1>
          <p class="brand-subtitle">十二门店工单实时监控 · 每10分钟自动同步</p>
        </div>
      </div>
      <div class="sync-info">
        <span class="sync-dot" :class="{ active: true }"></span>
        <span class="sync-text">最后同步: {{ dashboard.lastSyncTime }}</span>
        <button class="btn-sync" @click="dashboard.syncData()">
          <span>立即刷新</span>
        </button>
      </div>
    </div>

    <div class="filter-controls">
      <div class="filter-group">
        <label class="filter-label">📅 日期</label>
        <input
          type="date"
          :value="dashboard.filters.date"
          @change="onDateChange"
          class="filter-input"
        />
      </div>

      <div class="filter-group store-filter">
        <label class="filter-label">🏪 门店筛选</label>
        <div class="store-tags-wrapper">
          <div class="store-tags">
            <button
              v-for="store in dashboard.stores"
              :key="store.id"
              class="store-tag"
              :class="{ active: isSelected(store.id), alert: dashboard.hasActiveAlert(store.id) }"
              @click="dashboard.toggleStore(store.id)"
              :title="store.address"
            >
              <span v-if="dashboard.hasActiveAlert(store.id)" class="tag-alert-dot"></span>
              {{ store.name }}
            </button>
          </div>
          <div class="store-actions">
            <button class="link-btn" @click="dashboard.selectAllStores()">全选</button>
            <span class="divider">|</span>
            <button class="link-btn" @click="dashboard.clearStores()">清空</button>
            <span class="divider">|</span>
            <span class="selected-count">已选 {{ dashboard.filters.storeIds.length }} / {{ dashboard.stores.length }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDashboardStore } from '@/stores/dashboard'

const dashboard = useDashboardStore()

function isSelected(storeId: string): boolean {
  return dashboard.filters.storeIds.includes(storeId)
}

function onDateChange(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.value) {
    dashboard.setDate(target.value)
  }
}
</script>

<style scoped>
.filter-bar {
  margin-bottom: 20px;
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
  flex-wrap: wrap;
  gap: 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light));
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
}

.brand-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.brand-subtitle {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin: 2px 0 0;
}

.sync-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sync-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-success);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.sync-text {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.btn-sync {
  background: var(--color-primary-light);
  color: white;
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-sync:hover {
  background: var(--color-primary);
  transform: translateY(-1px);
}

.filter-controls {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.filter-input {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  transition: border-color 0.2s;
}

.filter-input:focus {
  border-color: var(--color-primary-light);
}

.store-filter {
  flex: 1;
  min-width: 300px;
}

.store-tags-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.store-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.store-tag {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  padding: 6px 12px;
  border-radius: 16px;
  font-size: 12px;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.store-tag:hover {
  border-color: var(--color-primary-light);
  color: var(--color-text);
}

.store-tag.active {
  background: rgba(59, 130, 246, 0.15);
  border-color: var(--color-primary-light);
  color: var(--color-primary-light);
}

.store-tag.alert {
  border-color: var(--color-warning);
}

.store-tag.alert.active {
  background: var(--color-warning-bg);
  color: var(--color-warning);
  border-color: var(--color-warning);
}

.tag-alert-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-warning);
  animation: pulse 1.5s infinite;
}

.store-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.link-btn {
  background: none;
  border: none;
  color: var(--color-primary-light);
  padding: 0;
  font-size: 12px;
}

.link-btn:hover {
  text-decoration: underline;
}

.divider {
  color: var(--color-border);
}

.selected-count {
  color: var(--color-text-secondary);
  margin-left: 8px;
}
</style>
