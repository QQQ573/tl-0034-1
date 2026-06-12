<template>
  <div class="dashboard-container">
    <FilterBar />
    <GlobalSummary />
    <div class="stores-grid">
      <StoreCard
        v-for="store in dashboard.sortedStores"
        :key="store.id"
        :store="store"
      />
      <div v-if="dashboard.sortedStores.length === 0" class="empty-state">
        <p class="empty-text">请在筛选器中选择至少一家门店</p>
      </div>
    </div>
    <OverdueOrderDrawer />
    <AlertDismissModal />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import FilterBar from '@/components/FilterBar.vue'
import GlobalSummary from '@/components/GlobalSummary.vue'
import StoreCard from '@/components/StoreCard.vue'
import OverdueOrderDrawer from '@/components/OverdueOrderDrawer.vue'
import AlertDismissModal from '@/components/AlertDismissModal.vue'
import { useDashboardStore } from '@/stores/dashboard'

const dashboard = useDashboardStore()
let syncTimer: number | null = null

onMounted(() => {
  syncTimer = window.setInterval(() => {
    dashboard.syncData()
  }, 10 * 60 * 1000)
})

onUnmounted(() => {
  if (syncTimer) {
    clearInterval(syncTimer)
  }
})
</script>

<style scoped>
.dashboard-container {
  min-height: 100vh;
  padding: 20px 24px 40px;
  max-width: 1920px;
  margin: 0 auto;
}

.stores-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 80px 20px;
  text-align: center;
  background: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px dashed var(--color-border);
}

.empty-text {
  color: var(--color-text-secondary);
  font-size: 16px;
}

@media (max-width: 900px) {
  .dashboard-container {
    padding: 12px;
  }
  .stores-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
</style>
