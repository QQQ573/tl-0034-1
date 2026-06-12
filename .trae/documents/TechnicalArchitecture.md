## 1. 架构设计

```mermaid
graph TB
    subgraph "前端展示层"
        A["Vue 3 单页应用"]
        A1["筛选器组件 FilterBar"]
        A2["门店卡片组件 StoreCard"]
        A3["工单漏斗图组件 FunnelChart"]
        A4["工单详情侧栏 OrderDetailDrawer"]
        A5["告警消除弹窗 AlertDismissModal"]
    end

    subgraph "状态管理层"
        B["Pinia Store"]
        B1["工单数据 store/orders"]
        B2["门店数据 store/stores"]
        B3["告警状态 store/alerts"]
        B4["筛选条件 store/filters"]
    end

    subgraph "数据获取层"
        C["数据服务 services/"]
        C1["Mock API (JSON文件读取)"]
        C2["轮询机制 (10分钟间隔)"]
    end

    subgraph "数据层"
        D["Mock 数据 (JSON)"]
        D1["stores.json - 门店信息"]
        D2["orders.json - 工单流数据"]
        D3["alerts.json - 告警规则配置"]
        D4["parts.json - 备件物流数据"]
    end

    subgraph "部署层"
        E["Docker Compose"]
        E1["Nginx 容器 (静态托管前端)"]
        E2["可选 Mock API 容器 (Express)"]
    end

    A1 --> B4
    A2 --> B1
    A2 --> B2
    A3 --> B1
    A4 --> B1
    A4 --> B3
    A5 --> B3
    B1 --> C
    B2 --> C
    B3 --> C
    C --> C1
    C --> C2
    C1 --> D1
    C1 --> D2
    C1 --> D3
    C1 --> D4
    A --> E1
    C1 --> E2
```

## 2. 技术描述

- **前端框架**：Vue 3.4 + TypeScript 5.4
- **构建工具**：Vite 5.2
- **状态管理**：Pinia 2.1
- **图表库**：ECharts 5.5
- **样式方案**：Tailwind CSS 3.4 + CSS 变量（主题系统）
- **数据模拟**：本地 JSON 文件 + Vite 静态资源导入
- **部署**：Docker Compose + Nginx 1.25（可选 Express Mock API 容器）
- **代码规范**：ESLint + Prettier

## 3. 路由定义

| 路由 | 页面组件 | 用途 |
|------|----------|------|
| `/` | DashboardPage.vue | 值班大屏首页（唯一页面，单页应用） |

## 4. API 定义（Mock 数据层）

### 4.1 TypeScript 类型定义

```typescript
// 门店信息
interface Store {
  id: string
  name: string
  address: string
  manager: string
  phone: string
}

// 工单状态
type OrderStatus = 'pending_detect' | 'detecting' | 'waiting_parts' | 'repairing' | 'quality_check' | 'completed'

// 工单
interface Order {
  id: string
  storeId: string
  customerName: string
  phone: string
  deviceModel: string
  faultType: 'screen_crack' | 'battery_bulge' | 'board_water' | 'other'
  status: OrderStatus
  createdAt: string
  updatedAt: string
  estimatedPickupTime: string
  isOverdue: boolean
  parts: PartLog[]
  technicianNotes: TechnicianNote[]
}

// 备件物流节点
interface PartLog {
  id: string
  name: string
  status: 'ordered' | 'in_transit' | 'arrived'
  time: string
  location: string
}

// 技师备注
interface TechnicianNote {
  id: string
  author: string
  content: string
  time: string
}

// 门店漏斗统计
interface StoreFunnelStats {
  storeId: string
  date: string
  pendingDetect: number
  detecting: number
  waitingParts: number
  repairing: number
  qualityCheck: number
  completed: number
  overdue: number
}

// 时段队列数据
interface TimeSlotQueue {
  storeId: string
  timeSlot: string
  pendingDetectCount: number
}

// 告警状态
interface Alert {
  id: string
  storeId: string
  type: 'queue_overload'
  triggeredAt: string
  isDismissed: boolean
  dismissReason?: string
  dismissedBy?: string
  dismissedAt?: string
}
```

### 4.2 Mock API 接口

| 接口 | 方法 | 返回类型 | 描述 |
|------|------|----------|------|
| `/api/stores` | GET | `Store[]` | 获取全部门店列表 |
| `/api/orders?storeId=&date=` | GET | `Order[]` | 获取指定门店/日期的工单列表 |
| `/api/funnel-stats?storeId=&date=` | GET | `StoreFunnelStats[]` | 获取门店工单漏斗统计 |
| `/api/time-slots?storeId=&days=7` | GET | `TimeSlotQueue[]` | 获取近N日时段队列数据 |
| `/api/alerts` | GET | `Alert[]` | 获取告警列表 |
| `/api/alerts/:id/dismiss` | POST | `Alert` | 消除告警（带原因） |

## 5. 前端组件结构

```
src/
├── components/
│   ├── FilterBar.vue           # 顶部筛选器（日期+门店）
│   ├── StoreCard.vue           # 门店卡片（含漏斗图）
│   ├── FunnelChart.vue         # ECharts 漏斗图封装
│   ├── OrderDetailDrawer.vue   # 工单详情右侧抽屉
│   ├── AlertDismissModal.vue   # 告警消除弹窗
│   ├── PartTimeline.vue        # 备件物流时间线
│   └── NotesList.vue           # 技师备注列表
├── composables/
│   ├── usePolling.ts           # 10分钟轮询 Hook
│   └── useAlertDetection.ts    # 告警检测逻辑
├── stores/
│   ├── filters.ts              # 筛选条件状态
│   ├── stores.ts               # 门店数据
│   ├── orders.ts               # 工单与漏斗统计
│   └── alerts.ts               # 告警状态管理
├── services/
│   └── mockApi.ts              # Mock 数据读取服务
├── types/
│   └── index.ts                # TypeScript 类型定义
├── data/                       # Mock JSON 数据
│   ├── stores.json
│   ├── orders.json
│   ├── funnel-stats.json
│   ├── time-slots.json
│   └── alerts.json
├── views/
│   └── DashboardPage.vue       # 主页面
├── App.vue
├── main.ts
└── style.css
```

## 6. 数据模型（Mock JSON）

### 6.1 stores.json（12家门店）

```json
[
  { "id": "store-01", "name": "华强北旗舰店", "address": "福田区华强北路1001号", "manager": "张伟", "phone": "13800000001" },
  { "id": "store-02", "name": "赛格广场店", "address": "福田区华强北路赛格广场1楼", "manager": "李娜", "phone": "13800000002" }
]
```

### 6.2 告警检测逻辑

```typescript
// 连续3个时段 "待检测" 队列长度 > 近7日均值 × 1.5
function detectQueueAlert(storeId: string, timeSlots: TimeSlotQueue[]): boolean {
  const storeSlots = timeSlots.filter(t => t.storeId === storeId)
  const avg7d = storeSlots.reduce((sum, t) => sum + t.pendingDetectCount, 0) / storeSlots.length
  const last3 = storeSlots.slice(-3)
  return last3.every(t => t.pendingDetectCount > avg7d * 1.5)
}
```

## 7. Docker 部署架构

```mermaid
graph LR
    subgraph "docker-compose"
        N["Nginx 容器<br/>:80"]
        M["Mock API 容器<br/>(可选) :3000"]
    end
    N -- "/api/* 反向代理 --> --> M
    N -- 静态文件 --> F["dist/ 前端构建产物"]
    M -- 读取 --> D["JSON 数据文件"]
```

### 7.1 docker-compose.yml 说明

- `nginx` 服务：基于 `nginx:1.25-alpine`，挂载 `dist/` 目录与自定义 `nginx.conf`
- `mock-api` 服务（可选）：基于 `node:20-alpine`，Express 提供 JSON API，默认不启动
- 网络：内部 bridge 网络，Nginx 转发 `/api/*` 到 mock-api 容器
