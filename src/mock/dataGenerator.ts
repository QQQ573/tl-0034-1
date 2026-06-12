import type {
  WorkOrder,
  StoreInfo,
  StoreDailyStats,
  QueueSnapshot,
  SparePartLogistics,
  TechnicianNote,
  WorkOrderStatus,
  FaultType
} from '@/types'

const phoneModels = [
  'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 14 Pro', 'iPhone 14',
  'iPhone 13 Pro', 'iPhone 13', 'iPhone 12 Pro', 'iPhone 12',
  '华为 Mate 60 Pro', '华为 P60 Pro', '华为 Mate 50 Pro', '华为 Nova 11',
  '小米 14 Ultra', '小米 14 Pro', '小米 13 Ultra', 'Redmi K70 Pro',
  'OPPO Find X7 Ultra', 'OPPO Reno 11 Pro', 'vivo X100 Pro', 'vivo S18 Pro',
  '三星 Galaxy S24 Ultra', '三星 Galaxy S23 Ultra', '荣耀 Magic6 Pro', '一加 12'
]

const customerNames = [
  '陈先生', '李女士', '王先生', '张小姐', '刘先生', '赵女士',
  '黄先生', '周小姐', '吴先生', '郑女士', '孙先生', '钱小姐',
  '马先生', '朱女士', '胡先生', '林小姐', '何先生', '高女士',
  '梁先生', '宋小姐', '唐先生', '许女士', '韩先生', '冯小姐'
]

const technicians = [
  '李师傅', '张师傅', '王师傅', '刘师傅', '陈师傅', '赵师傅',
  '黄师傅', '周师傅', '吴师傅', '郑师傅'
]

const processMap: Record<WorkOrderStatus, string> = {
  pending_detection: '待检测',
  detecting: '故障检测中',
  waiting_spare_parts: '等待备件',
  repairing: '维修中',
  quality_check: '质检中',
  completed: '待取机',
  picked_up: '已取机'
}

const faultTypeMap: Record<FaultType, { name: string; desc: string[] }> = {
  screen_crack: {
    name: '屏幕碎裂',
    desc: ['外屏玻璃碎裂', '内屏漏液', '触摸失灵', '屏幕显示异常']
  },
  battery_bulge: {
    name: '电池鼓包',
    desc: ['电池鼓包顶屏', '续航严重下降', '充电发热', '无法充电']
  },
  motherboard_water: {
    name: '主板进水',
    desc: ['手机进水不开机', '进水后无信号', '进水后屏幕不亮', '充电接口腐蚀']
  },
  other: {
    name: '其他故障',
    desc: ['后置摄像头损坏', '扬声器无声', '震动马达损坏', '机身变形']
  }
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomPhone(): string {
  return '138' + String(Math.floor(Math.random() * 100000000)).padStart(8, '0')
}

function padZero(n: number): string {
  return n < 10 ? '0' + n : '' + n
}

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${padZero(d.getMonth() + 1)}-${padZero(d.getDate())}`
}

function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60 * 1000)
}

function formatTime(d: Date): string {
  return `${d.getFullYear()}-${padZero(d.getMonth() + 1)}-${padZero(d.getDate())} ${padZero(d.getHours())}:${padZero(d.getMinutes())}:00`
}

export function generateWorkOrders(stores: StoreInfo[], date: string): WorkOrder[] {
  const orders: WorkOrder[] = []
  const [y, m, day] = date.split('-').map(Number)
  const baseDate = new Date(y, m - 1, day, 9, 0, 0)

  let orderIdx = 1

  stores.forEach((store, storeIdx) => {
    const orderCount = 15 + Math.floor(Math.random() * 12)

    for (let i = 0; i < orderCount; i++) {
      const faultType = randomPick<FaultType>(['screen_crack', 'screen_crack', 'battery_bulge', 'battery_bulge', 'motherboard_water', 'other'])
      const faultInfo = faultTypeMap[faultType]
      const statuses: WorkOrderStatus[] = ['pending_detection', 'detecting', 'waiting_spare_parts', 'repairing', 'quality_check', 'completed', 'picked_up']
      const weights = [0.12, 0.15, 0.10, 0.20, 0.10, 0.20, 0.13]

      if (storeIdx === 2 || storeIdx === 5) {
        weights[0] = 0.30
        weights[1] = 0.25
      }

      let r = Math.random()
      let status: WorkOrderStatus = 'pending_detection'
      let cumulative = 0
      for (let s = 0; s < statuses.length; s++) {
        cumulative += weights[s]
        if (r <= cumulative) {
          status = statuses[s]
          break
        }
      }

      const createMinutes = Math.floor(Math.random() * 60 * 9)
      const createTime = addMinutes(baseDate, createMinutes)
      const updateMinutes = createMinutes + Math.floor(Math.random() * 60 * 4)
      const updateTime = addMinutes(baseDate, Math.min(updateMinutes, 60 * 10))

      const estimatedMinutes = updateMinutes + 60 + Math.floor(Math.random() * 180)
      const estimatedPickup = addMinutes(baseDate, Math.min(estimatedMinutes, 60 * 12))

      const isOverdue = status === 'repairing' || status === 'waiting_spare_parts'
        ? Math.random() < 0.25
        : false

      let sparePartStatus: WorkOrder['sparePartStatus'] = 'not_needed'
      if (faultType !== 'battery_bulge' || Math.random() < 0.5) {
        if (status === 'waiting_spare_parts') {
          sparePartStatus = 'in_transit'
        } else if (status === 'completed' || status === 'picked_up' || status === 'quality_check' || status === 'repairing') {
          sparePartStatus = 'in_stock'
        } else if (status === 'detecting') {
          sparePartStatus = Math.random() < 0.4 ? 'out_of_stock' : 'in_stock'
        }
      }

      const logistics: SparePartLogistics[] = []
      if (sparePartStatus === 'in_transit' || sparePartStatus === 'in_stock') {
        logistics.push(
          { node: '华强北仓储中心出库', status: 'completed', time: formatTime(addMinutes(createTime, 30)), location: '深圳福田' },
          { node: '同城配送中', status: sparePartStatus === 'in_transit' ? 'in_transit' : 'completed', time: formatTime(addMinutes(createTime, 90)), location: '深圳市区' },
          { node: '门店签收', status: sparePartStatus === 'in_stock' ? 'completed' : 'pending', time: sparePartStatus === 'in_stock' ? formatTime(addMinutes(createTime, 150)) : '预计 ' + formatTime(addMinutes(createTime, 180)), location: store.name }
        )
      }

      const notes: TechnicianNote[] = []
      if (status !== 'pending_detection') {
        notes.push({
          time: formatTime(addMinutes(createTime, 45)),
          content: `初步检测：${randomPick(faultInfo.desc)}，已与客户确认维修方案`,
          author: randomPick(technicians)
        })
      }
      if (status === 'repairing' || status === 'quality_check' || status === 'completed' || status === 'picked_up') {
        notes.push({
          time: formatTime(addMinutes(createTime, 150)),
          content: isOverdue ? '维修进度稍有延迟，已协调备件加急处理' : '维修顺利进行中，预计按时完成',
          author: randomPick(technicians)
        })
      }
      if (status === 'completed' || status === 'picked_up') {
        notes.push({
          time: formatTime(addMinutes(createTime, 280)),
          content: '功能测试通过，已完成质检，通知客户取机',
          author: randomPick(technicians)
        })
      }

      orders.push({
        id: `WO${y}${m}${day}${String(orderIdx++).padStart(5, '0')}`,
        storeId: store.id,
        customerName: randomPick(customerNames),
        customerPhone: randomPhone(),
        phoneModel: randomPick(phoneModels),
        faultType,
        faultDescription: randomPick(faultInfo.desc),
        status,
        currentProcess: processMap[status],
        estimatedPickupTime: formatTime(estimatedPickup),
        createTime: formatTime(createTime),
        updateTime: formatTime(updateTime),
        isOverdue,
        overdueReason: isOverdue ? (status === 'waiting_spare_parts' ? '特殊型号屏幕缺货，正在从广州仓调货' : '维修过程中发现额外故障点') : undefined,
        sparePartStatus,
        sparePartLogistics: logistics,
        technicianNotes: notes,
        repairCost: status !== 'pending_detection' ? 200 + Math.floor(Math.random() * 1800) : undefined,
        technician: status !== 'pending_detection' ? randomPick(technicians) : undefined
      })
    }
  })

  return orders
}

export function generateDailyStats(stores: StoreInfo[], date: string, orders: WorkOrder[]): StoreDailyStats[] {
  return stores.map(store => {
    const storeOrders = orders.filter(o => o.storeId === store.id)
    const total = storeOrders.length
    const completed = storeOrders.filter(o => o.status === 'completed' || o.status === 'picked_up').length
    const overdue = storeOrders.filter(o => o.isOverdue).length

    const queueHistory: QueueSnapshot[] = []
    const [y, m, day] = date.split('-').map(Number)
    const base = new Date(y, m - 1, day, 9, 0, 0)

    const isAlertStore = store.id === 'store_003' || store.id === 'store_006'
    let pendingBase = isAlertStore ? 6 : 3

    for (let t = 0; t < 12; t++) {
      let factor = 1
      if (store.id === 'store_003' && t >= 3 && t <= 5) {
        factor = 2.2
      }
      if (isAlertStore && t >= 9) {
        factor = 1.8
      }
      queueHistory.push({
        time: formatTime(addMinutes(base, t * 60)),
        pendingDetection: Math.max(0, Math.round(pendingBase * factor + (Math.random() - 0.5) * 2)),
        detecting: Math.max(0, Math.round(2 + (Math.random() - 0.5) * 2)),
        waitingSpareParts: Math.max(0, Math.round(1 + (Math.random() - 0.5) * 2)),
        repairing: Math.max(0, Math.round(3 + (Math.random() - 0.5) * 3)),
        qualityCheck: Math.max(0, Math.round(1 + (Math.random() - 0.5) * 1.5)),
        completed: Math.max(0, Math.round((t / 12) * total * 0.6))
      })
    }

    const avgPendingDetection7Days = (store.id === 'store_003' || store.id === 'store_006') ? 4 : 2.5

    return {
      storeId: store.id,
      date,
      totalOrders: total,
      completedOrders: completed,
      overdueOrders: overdue,
      queueHistory,
      avgPendingDetection7Days
    }
  })
}

export function getToday(): string {
  return todayStr()
}
