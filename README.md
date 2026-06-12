# 华强北手机维修 · 运营值班大屏

深圳华强北某连锁手机维修品牌的 12 门店工单实时监控系统。总部运营可在一块大屏上掌握所有门店的工单流转状态，及时发现积压并催办。

## 技术栈

- **前端框架**: Vue 3 + TypeScript
- **状态管理**: Pinia
- **图表库**: ECharts
- **路由**: Vue Router
- **构建工具**: Vite
- **容器化**: Docker + Nginx

## 功能特性

- 📊 **十二门店卡片**: 每张卡片展示门店当日工单漏斗图、6 道工序队列长度、超时工单列表
- ⏰ **实时同步**: 每 10 分钟自动刷新工单数据，支持手动立即刷新
- 📅 **筛选器**: 按日期、门店筛选，切换后下方卡片同步刷新
- 🔧 **超时工单侧栏**: 点击超时工单弹出侧栏，展示备件物流 3 条节点 + 技师备注 + 人工催办
- ⚠️ **智能告警**: 门店连续 3 个时段"待检测"队列超过近 7 日均值 50% 时，卡片边框变橙并置顶
- 📝 **告警消除**: 店长可手动标记"活动促销导致"等原因以消除告警，次日自动恢复检测

## 页面组件清单

| 组件路径 | 功能说明 |
|---------|---------|
| `src/views/Dashboard.vue` | 值班大屏主页面，负责定时同步数据、装配子组件 |
| `src/components/FilterBar.vue` | 顶部筛选栏：品牌标题 + 同步状态 + 日期选择器 + 12 门店标签筛选 |
| `src/components/GlobalSummary.vue` | 全局汇总卡片：今日总工单数 / 已完成 / 超时 / 告警门店数 |
| `src/components/StoreCard.vue` | 门店卡片：头部信息 + 告警条 + ECharts 漏斗图 + 队列网格 + 超时工单列表 + 近 3 时段待检柱状图 |
| `src/components/OverdueOrderDrawer.vue` | 超时工单详情侧栏：工单信息 + 当前进度 + 备件物流时间线 + 技师备注 + 催办按钮 |
| `src/components/AlertDismissModal.vue` | 告警消除确认弹窗：消除原因单选 + 补充说明 + 确认/取消 |

## 状态管理

| Store 路径 | 功能说明 |
|-----------|---------|
| `src/stores/dashboard.ts` | Pinia Store：门店数据、工单数据、告警检测、抽屉/弹窗状态、筛选条件 |

## 类型定义

| 文件路径 | 功能说明 |
|---------|---------|
| `src/types/index.ts` | TypeScript 类型：WorkOrder、StoreInfo、StoreAlert、StoreDailyStats、DashboardFilters 等 |

## Mock 数据

| 文件路径 | 功能说明 |
|---------|---------|
| `src/mock/stores.json` | 12 家门店的基础信息（名称、地址、店长、电话、区域） |
| `src/mock/dataGenerator.ts` | Mock 数据生成器：随机生成工单、工序流转、备件物流、技师备注、队列历史快照 |

## 本地运行说明

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

启动后访问: http://localhost:5173

### 类型检查

```bash
npm run typecheck
```

### 生产构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录。

### 预览生产构建

```bash
npm run preview
```

## Docker 一键启动

### 环境要求

- Docker >= 20
- Docker Compose >= 2

### 启动服务

```bash
docker-compose up -d --build
```

启动后访问: http://localhost:8080

### 停止服务

```bash
docker-compose down
```

### 查看日志

```bash
docker-compose logs -f
```

## 目录结构

```
tl-0034-1/
├── src/
│   ├── components/          # 页面组件
│   │   ├── FilterBar.vue
│   │   ├── GlobalSummary.vue
│   │   ├── StoreCard.vue
│   │   ├── OverdueOrderDrawer.vue
│   │   └── AlertDismissModal.vue
│   ├── mock/                # Mock 数据
│   │   ├── stores.json
│   │   └── dataGenerator.ts
│   ├── router/              # 路由配置
│   │   └── index.ts
│   ├── stores/              # Pinia 状态管理
│   │   └── dashboard.ts
│   ├── styles/              # 全局样式
│   │   └── global.css
│   ├── types/               # TypeScript 类型定义
│   │   └── index.ts
│   ├── views/               # 页面视图
│   │   └── Dashboard.vue
│   ├── App.vue
│   ├── main.ts
│   └── vite-env.d.ts
├── Dockerfile               # 多阶段构建镜像
├── docker-compose.yml       # Docker Compose 配置
├── nginx.conf               # Nginx 静态托管配置
├── .dockerignore
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## 业务说明

### 工单状态流转

```
待检测 → 检测中 → 等待备件 → 维修中 → 质检中 → 待取机 → 已取机
```

### 告警规则

- 监测指标：待检测队列长度
- 阈值：近 7 日待检均值 × 150%
- 触发条件：连续 3 个时段（每 10 分钟一个时段）均超过阈值
- 视觉效果：门店卡片橙色边框 + 动画 + 列表顶部置顶
- 消除方式：手动标记原因（活动促销 / 人员不足 / 备件延迟 / 其他），次日自动恢复

### Mock 数据说明

- 默认模拟 12 家门店，每家 15~27 单/天
- `store_003`（远望数码城店）和 `store_006`（国贸大厦店）默认触发积压告警，便于验证告警流程
- 备件物流节点：华强北仓储中心出库 → 同城配送中 → 门店签收
