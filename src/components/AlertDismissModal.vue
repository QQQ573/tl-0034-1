<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="dashboard.alertModalVisible" class="modal-overlay" @click.self="onCancel">
        <div class="modal-container">
          <div class="modal-header">
            <div class="modal-title">
              <span class="title-icon">⚠️</span>
              <span>消除队列告警</span>
            </div>
            <button class="modal-close" @click="onCancel">✕</button>
          </div>

          <div class="modal-body">
            <div v-if="targetStore" class="alert-info-card">
              <div class="alert-store-name">{{ targetStore.name }}</div>
              <div class="alert-desc">{{ targetAlert?.description }}</div>
            </div>

            <div class="form-group">
              <label class="form-label">
                请选择消除原因
              </label>
              <div class="reason-options">
                <label
                  v-for="opt in reasonOptions"
                  :key="opt.value"
                  class="reason-option"
                  :class="{ checked: selectedReason === opt.value }"
                >
                  <input
                    type="radio"
                    :value="opt.value"
                    v-model="selectedReason"
                    class="option-input"
                  />
                  <span class="option-label">{{ opt.label }}</span>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">
                补充说明 <span class="optional">(可选)</span>
              </label>
              <textarea
                v-model="remark"
                class="form-textarea"
                placeholder="请输入备注信息，最多100字"
                maxlength="100"
                rows="3"
              ></textarea>
              <div class="char-count">{{ remark.length }} / 100</div>
            </div>

            <div class="warning-tip">
              <span class="tip-icon">💡</span>
              <span class="tip-text">标记后今日内该门店的告警将被抑制，次日自动恢复检测</span>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" @click="onCancel">取消</button>
            <button
              class="btn btn-warning"
              :disabled="!selectedReason"
              @click="onConfirm"
            >
              确认消除
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'

const dashboard = useDashboardStore()

const selectedReason = ref('')
const remark = ref('')

const reasonOptions = [
  { value: 'promotion', label: '活动促销导致' },
  { value: 'staff_shortage', label: '临时人员不足' },
  { value: 'spare_parts_delay', label: '备件配送延迟' },
  { value: 'other', label: '其他原因' }
]

const targetStore = computed(() => {
  if (!dashboard.alertModalStoreId) return null
  return dashboard.getStoreInfo(dashboard.alertModalStoreId)
})

const targetAlert = computed(() => {
  if (!dashboard.alertModalStoreId) return null
  return dashboard.getStoreAlert(dashboard.alertModalStoreId)
})

watch(() => dashboard.alertModalVisible, (visible) => {
  if (visible) {
    selectedReason.value = ''
    remark.value = ''
  }
})

function onCancel() {
  dashboard.closeAlertModal()
}

function onConfirm() {
  if (!selectedReason.value || !dashboard.alertModalStoreId) return
  const reasonLabel = reasonOptions.find(r => r.value === selectedReason.value)?.label || ''
  const finalReason = remark.value ? `${reasonLabel}：${remark.value}` : reasonLabel
  dashboard.dismissAlert(dashboard.alertModalStoreId, finalReason)
  dashboard.closeAlertModal()
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  backdrop-filter: blur(6px);
}

.modal-container {
  width: 100%;
  max-width: 480px;
  background: var(--color-bg-card);
  border-radius: var(--radius-lg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
  overflow: hidden;
}

.modal-header {
  padding: 20px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.modal-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}

.title-icon {
  font-size: 20px;
}

.modal-close {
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

.modal-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text);
}

.modal-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}

.alert-info-card {
  background: var(--color-warning-bg);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.alert-store-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-warning);
}

.alert-desc {
  font-size: 12px;
  color: var(--color-text);
  line-height: 1.6;
  opacity: 0.9;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.optional {
  color: var(--color-text-secondary);
  font-weight: 400;
  font-size: 12px;
}

.reason-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reason-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.reason-option:hover {
  border-color: var(--color-primary-light);
  background: rgba(59, 130, 246, 0.05);
}

.reason-option.checked {
  border-color: var(--color-warning);
  background: rgba(245, 158, 11, 0.1);
}

.option-input {
  width: 16px;
  height: 16px;
  accent-color: var(--color-warning);
  cursor: pointer;
}

.option-label {
  font-size: 13px;
  color: var(--color-text);
  font-weight: 500;
}

.form-textarea {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 13px;
  resize: none;
  transition: border-color 0.2s;
  line-height: 1.6;
}

.form-textarea:focus {
  border-color: var(--color-primary-light);
}

.form-textarea::placeholder {
  color: var(--color-text-secondary);
}

.char-count {
  text-align: right;
  font-size: 11px;
  color: var(--color-text-secondary);
}

.warning-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(59, 130, 246, 0.08);
  border-radius: 8px;
}

.tip-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.tip-text {
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.modal-footer {
  padding: 16px 24px;
  display: flex;
  gap: 12px;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

.btn {
  flex: 1;
  padding: 11px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-secondary {
  background: var(--color-bg);
  color: var(--color-text);
  border: 1px solid var(--color-border);
}

.btn-secondary:hover {
  background: var(--color-bg-hover);
}

.btn-warning {
  background: linear-gradient(135deg, #d97706, var(--color-warning));
  color: #1e293b;
}

.btn-warning:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.btn-warning:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s;
}

.modal-fade-enter-active .modal-container,
.modal-fade-leave-active .modal-container {
  transition: transform 0.25s ease, opacity 0.25s;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .modal-container,
.modal-fade-leave-to .modal-container {
  transform: translateY(20px) scale(0.96);
  opacity: 0;
}
</style>
