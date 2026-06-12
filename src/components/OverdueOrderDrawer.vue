<template>
  <Teleport to="body">
    <Transition name="drawer-fade">
      <div v-if="dashboard.drawerVisible && order" class="drawer-overlay" @click.self="onClose">
        <div class="drawer-container">
          <div class="drawer-header">
            <div class="drawer-title">
              <span class="title-icon">⏰</span>
              <span>超时工单详情</span>
            </div>
            <button class="drawer-close" @click="onClose">✕</button>
          </div>

          <div class="drawer-body">
            <div class="section">
              <div class="section-header">
                <span class="section-title">📋 工单信息</span>
                <span class="badge badge-danger">超时</span>
              </div>
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">工单号</span>
                  <span class="info-value mono">{{ order.id }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">门店</span>
                  <span class="info-value">{{ storeName }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">客户姓名</span>
                  <span class="info-value">{{ order.customerName }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">联系电话</span>
                  <span class="info-value mono">{{ order.customerPhone }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">手机型号</span>
                  <span class="info-value">{{ order.phoneModel }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">故障类型</span>
                  <span class="fault-badge" :class="'fault-' + order.faultType">
                    {{ getFaultTypeName(order.faultType) }}
                  </span>
                </div>
                <div class="info-item full-width">
                  <span class="info-label">故障描述</span>
                  <span class="info-value">{{ order.faultDescription }}</span>
                </div>
              </div>
            </div>

            <div class="section">
              <div class="section-header">
                <span class="section-title">🔧 当前进度</span>
              </div>
              <div class="progress-card">
                <div class="progress-main">
                  <div class="current-process">
                    <span class="process-label">当前工序</span>
                    <span class="process-value">{{ order.currentProcess }}</span>
                  </div>
                  <div class="process-time">
                    <span class="process-label">预计取机时间</span>
                    <span class="process-value overdue">{{ order.estimatedPickupTime }}</span>
                  </div>
                </div>
                <div class="progress-meta">
                  <div class="meta-item">
                    <span class="meta-label">创建时间</span>
                    <span class="meta-value">{{ order.createTime }}</span>
                  </div>
                  <div class="meta-item">
                    <span class="meta-label">更新时间</span>
                    <span class="meta-value">{{ order.updateTime }}</span>
                  </div>
                  <div v-if="order.technician" class="meta-item">
                    <span class="meta-label">维修技师</span>
                    <span class="meta-value">{{ order.technician }}</span>
                  </div>
                  <div v-if="order.repairCost" class="meta-item">
                    <span class="meta-label">维修费用</span>
                    <span class="meta-value price">¥{{ order.repairCost }}</span>
                  </div>
                </div>
                <div v-if="order.overdueReason" class="overdue-reason">
                  <span class="reason-label">超时原因：</span>
                  <span class="reason-text">{{ order.overdueReason }}</span>
                </div>
              </div>
            </div>

            <div v-if="order.sparePartLogistics.length > 0" class="section">
              <div class="section-header">
                <span class="section-title">📦 备件物流</span>
                <span class="spare-status" :class="'status-' + order.sparePartStatus">
                  {{ getSparePartStatusName(order.sparePartStatus) }}
                </span>
              </div>
              <div class="logistics-timeline">
                <div
                  v-for="(node, idx) in order.sparePartLogistics"
                  :key="idx"
                  class="logistics-node"
                  :class="{ active: node.status === 'in_transit', completed: node.status === 'completed', pending: node.status === 'pending' }"
                >
                  <div class="node-indicator">
                    <div class="node-dot"></div>
                    <div v-if="idx < order.sparePartLogistics.length - 1" class="node-line"></div>
                  </div>
                  <div class="node-content">
                    <div class="node-title">{{ node.node }}</div>
                    <div class="node-meta">
                      <span class="node-time">{{ node.time }}</span>
                      <span class="node-location">📍 {{ node.location }}</span>
                    </div>
                  </div>
                  <div class="node-status">
                    <span v-if="node.status === 'completed'" class="status-badge completed">✓ 已完成</span>
                    <span v-else-if="node.status === 'in_transit'" class="status-badge in-transit">⟳ 进行中</span>
                    <span v-else class="status-badge pending">待处理</span>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="order.technicianNotes.length > 0" class="section">
              <div class="section-header">
                <span class="section-title">📝 技师备注</span>
              </div>
              <div class="notes-list">
                <div v-for="(note, idx) in order.technicianNotes" :key="idx" class="note-item">
                  <div class="note-header">
                    <span class="note-author">{{ note.author }}</span>
                    <span class="note-time">{{ note.time }}</span>
                  </div>
                  <div class="note-content">{{ note.content }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="drawer-footer">
            <button class="btn btn-secondary" @click="onClose">关闭</button>
            <button class="btn btn-primary" @click="onUrge">
              <span>📞 人工催办</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import type { FaultType, SparePartStatus } from '@/types'

const dashboard = useDashboardStore()
const urgeSuccess = ref(false)

const order = computed(() => dashboard.selectedOrder)

const storeName = computed(() => {
  if (!order.value) return ''
  const store = dashboard.getStoreInfo(order.value.storeId)
  return store?.name || '未知门店'
})

function getFaultTypeName(type: FaultType): string {
  const map: Record<FaultType, string> = {
    screen_crack: '屏幕碎裂',
    battery_bulge: '电池鼓包',
    motherboard_water: '主板进水',
    other: '其他故障'
  }
  return map[type]
}

function getSparePartStatusName(status: SparePartStatus): string {
  const map = {
    in_stock: '已到店',
    in_transit: '配送中',
    out_of_stock: '缺货调货',
    not_needed: '无需备件'
  }
  return map[status]
}

function onClose() {
  dashboard.closeDrawer()
}

function onUrge() {
  urgeSuccess.value = true
  setTimeout(() => {
    urgeSuccess.value = false
  }, 2000)
}
</script>

<style scoped>
.drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
  backdrop-filter: blur(4px);
}

.drawer-container {
  width: 480px;
  max-width: 100vw;
  height: 100vh;
  background: var(--color-bg-card);
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 30px rgba(0, 0, 0, 0.5);
}

.drawer-header {
  padding: 20px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.drawer-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text);
}

.title-icon {
  font-size: 22px;
}

.drawer-close {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.drawer-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item.full-width {
  grid-column: 1 / -1;
}

.info-label {
  font-size: 11px;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.info-value {
  font-size: 13px;
  color: var(--color-text);
  font-weight: 500;
}

.info-value.mono {
  font-family: 'SF Mono', monospace;
  font-size: 12px;
}

.fault-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 500;
  display: inline-block;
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

.progress-card {
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.progress-main {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.current-process,
.process-time {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.process-label {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.process-value {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.process-value.overdue {
  color: var(--color-danger);
}

.progress-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border);
}

.meta-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.meta-label {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.meta-value {
  font-size: 12px;
  color: var(--color-text);
  font-weight: 500;
}

.meta-value.price {
  color: var(--color-warning);
  font-weight: 700;
}

.overdue-reason {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.6;
}

.reason-label {
  color: var(--color-danger);
  font-weight: 600;
}

.reason-text {
  color: var(--color-text);
}

.spare-status {
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 10px;
  font-weight: 500;
}

.status-in_stock {
  background: rgba(16, 185, 129, 0.15);
  color: var(--color-success);
}

.status-in_transit {
  background: rgba(6, 182, 212, 0.15);
  color: var(--color-info);
}

.status-out_of_stock {
  background: rgba(245, 158, 11, 0.15);
  color: var(--color-warning);
}

.status-not_needed {
  background: rgba(148, 163, 184, 0.15);
  color: var(--color-text-secondary);
}

.logistics-timeline {
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
}

.logistics-node {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  position: relative;
}

.logistics-node:not(:last-child) {
  border-bottom: 1px solid var(--color-border);
}

.node-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 20px;
  flex-shrink: 0;
  padding-top: 2px;
}

.node-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-border);
  border: 2px solid var(--color-bg-card);
  z-index: 1;
  flex-shrink: 0;
}

.logistics-node.completed .node-dot {
  background: var(--color-success);
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
}

.logistics-node.active .node-dot {
  background: var(--color-info);
  box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.2);
  animation: pulse-dot 1.5s infinite;
}

@keyframes pulse-dot {
  0%, 100% { box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.2); }
  50% { box-shadow: 0 0 0 6px rgba(6, 182, 212, 0.1); }
}

.logistics-node.pending .node-dot {
  background: transparent;
  border: 2px solid var(--color-border);
}

.node-line {
  width: 2px;
  flex: 1;
  min-height: 32px;
  background: var(--color-border);
  margin-top: 4px;
}

.logistics-node.completed .node-line {
  background: var(--color-success);
}

.node-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.node-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.logistics-node.pending .node-title {
  color: var(--color-text-secondary);
}

.node-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 11px;
  color: var(--color-text-secondary);
}

.node-status {
  flex-shrink: 0;
}

.status-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
}

.status-badge.completed {
  background: rgba(16, 185, 129, 0.15);
  color: var(--color-success);
}

.status-badge.in-transit {
  background: rgba(6, 182, 212, 0.15);
  color: var(--color-info);
}

.status-badge.pending {
  background: rgba(148, 163, 184, 0.15);
  color: var(--color-text-secondary);
}

.notes-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.note-item {
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-left: 3px solid var(--color-primary-light);
}

.note-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.note-author {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-primary-light);
}

.note-time {
  font-size: 11px;
  color: var(--color-text-secondary);
  font-family: 'SF Mono', monospace;
}

.note-content {
  font-size: 13px;
  color: var(--color-text);
  line-height: 1.6;
}

.drawer-footer {
  padding: 16px 24px;
  display: flex;
  gap: 12px;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

.btn {
  flex: 1;
  padding: 12px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn-secondary {
  background: var(--color-bg);
  color: var(--color-text);
  border: 1px solid var(--color-border);
}

.btn-secondary:hover {
  background: var(--color-bg-hover);
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light));
  color: white;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.3s;
}

.drawer-fade-enter-active .drawer-container,
.drawer-fade-leave-active .drawer-container {
  transition: transform 0.3s ease;
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

.drawer-fade-enter-from .drawer-container,
.drawer-fade-leave-to .drawer-container {
  transform: translateX(100%);
}

@media (max-width: 640px) {
  .drawer-container {
    width: 100vw;
  }

  .info-grid,
  .progress-main,
  .progress-meta {
    grid-template-columns: 1fr;
  }
}
</style>
