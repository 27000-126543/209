import initSqlJs from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.join(__dirname, '..', 'data', 'waterhub.db')

let db: any = null

export function getDb() {
  return db
}

export function saveDb() {
  if (!db) return
  fs.writeFileSync(DB_PATH, Buffer.from(db.export()))
}

export function uuid(): string {
  return crypto.randomUUID()
}

function toCamelCase(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(obj)) {
    result[key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())] = value
  }
  return result
}

export function queryAll(sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) results.push(toCamelCase(stmt.getAsObject()))
  stmt.free()
  return results
}

export function queryOne(sql: string, params: any[] = []): any | null {
  const rows = queryAll(sql, params)
  return rows.length > 0 ? rows[0] : null
}

export function runSql(sql: string, params: any[] = []): void {
  db.run(sql, params)
}

export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs({
    locateFile: (file: string) =>
      path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file),
  })

  const dataDir = path.dirname(DB_PATH)
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

  if (fs.existsSync(DB_PATH)) {
    db = new SQL.Database(fs.readFileSync(DB_PATH))
  } else {
    db = new SQL.Database()
    createTables()
    seedData()
    saveDb()
  }
}

function createTables() {
  db.run(`
    CREATE TABLE reservoirs (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, total_capacity REAL NOT NULL,
      dead_water_level REAL NOT NULL, flood_limit_level REAL NOT NULL,
      normal_pool_level REAL NOT NULL, design_flood_level REAL NOT NULL,
      check_flood_level REAL NOT NULL, downstream_channel_capacity REAL NOT NULL,
      ecological_base_flow REAL NOT NULL, capacity_curve TEXT NOT NULL
    );
    CREATE TABLE stations (
      id TEXT PRIMARY KEY, name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('hydrological','rainfall')),
      lat REAL NOT NULL, lng REAL NOT NULL,
      upstream_downstream TEXT NOT NULL CHECK(upstream_downstream IN ('upstream','downstream')),
      warning_threshold REAL, alarm_threshold REAL, emergency_threshold REAL
    );
    CREATE TABLE equipment (
      id TEXT PRIMARY KEY, name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('gate','generator','shiplock')),
      technical_params TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'stopped' CHECK(status IN ('running','stopped','maintenance','fault')),
      running_hours REAL NOT NULL DEFAULT 0, maintenance_cycle REAL NOT NULL,
      pos_x REAL, pos_y REAL, pos_z REAL
    );
    CREATE TABLE dispatch_schemes (
      id TEXT PRIMARY KEY, created_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending_approval','approved','rejected','executing','completed')),
      constraints_data TEXT NOT NULL, results_data TEXT NOT NULL,
      approval_comments TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE tasks (
      id TEXT PRIMARY KEY, scheme_id TEXT NOT NULL REFERENCES dispatch_schemes(id),
      assignee TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('duty_officer','hydrologist','power_operator','lock_operator')),
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','adjustment_requested','adjustment_approved','adjustment_rejected','completed')),
      confirmed_at TEXT, adjustment_reason TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE monitoring_data (
      id TEXT PRIMARY KEY, station_id TEXT NOT NULL REFERENCES stations(id),
      water_level REAL, flow_rate REAL, rainfall REAL, generator_output REAL,
      timestamp TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE alarms (
      id TEXT PRIMARY KEY, type TEXT NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('yellow','orange','red')),
      station_id TEXT REFERENCES stations(id), value REAL NOT NULL,
      threshold REAL NOT NULL, message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','confirmed','resolved')),
      emergency_action TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), resolved_at TEXT
    );
    CREATE TABLE work_orders (
      id TEXT PRIMARY KEY, equipment_id TEXT NOT NULL REFERENCES equipment(id),
      type TEXT NOT NULL CHECK(type IN ('preventive','corrective')),
      priority TEXT NOT NULL CHECK(priority IN ('low','medium','high','urgent')),
      description TEXT NOT NULL, assigned_team TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed')),
      spare_parts_used TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')), completed_at TEXT
    );
    CREATE TABLE spare_parts (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0, safety_stock INTEGER NOT NULL, unit TEXT NOT NULL
    );
    CREATE TABLE staff (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
      skills TEXT NOT NULL DEFAULT '[]', max_hours_per_week INTEGER NOT NULL DEFAULT 40
    );
    CREATE TABLE shift_schedules (
      id TEXT PRIMARY KEY, date TEXT NOT NULL,
      shift TEXT NOT NULL CHECK(shift IN ('morning','afternoon','night')),
      staff_id TEXT NOT NULL REFERENCES staff(id), station TEXT NOT NULL
    );
    CREATE TABLE shift_swap_requests (
      id TEXT PRIMARY KEY, requester_id TEXT NOT NULL REFERENCES staff(id),
      target_id TEXT NOT NULL REFERENCES staff(id), date TEXT NOT NULL,
      shift TEXT NOT NULL, reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
    );
    CREATE INDEX idx_monitoring_station_time ON monitoring_data(station_id, timestamp);
    CREATE INDEX idx_alarms_level_status ON alarms(level, status);
    CREATE INDEX idx_tasks_assignee_status ON tasks(assignee, status);
    CREATE INDEX idx_work_orders_equipment ON work_orders(equipment_id, status);
    CREATE INDEX idx_shift_schedules_date ON shift_schedules(date, shift);
  `)
}

function seedData() {
  const now = new Date().toISOString()

  db.run(`INSERT INTO reservoirs VALUES (?,?,?,?,?,?,?,?,?,?,?)`, [
    uuid(), '长江某水利枢纽', 39.3, 145, 175, 175, 180, 183, 76000, 5800,
    JSON.stringify([
      { level: 135, capacity: 10.0 }, { level: 140, capacity: 15.5 },
      { level: 145, capacity: 21.7 }, { level: 150, capacity: 25.2 },
      { level: 155, capacity: 28.8 }, { level: 160, capacity: 31.5 },
      { level: 165, capacity: 33.9 }, { level: 170, capacity: 36.1 },
      { level: 175, capacity: 39.3 }, { level: 180, capacity: 42.8 },
      { level: 183, capacity: 45.0 },
    ]),
  ])

  const stations = [
    ['宜昌水文站', 'hydrological', 30.69, 111.28, 'downstream', 52, 53, 54],
    ['太平溪水文站', 'hydrological', 30.82, 111.05, 'upstream', 170, 173, 175],
    ['三斗坪水文站', 'hydrological', 30.77, 111.15, 'upstream', 170, 173, 175],
    ['坝区雨量站', 'rainfall', 30.78, 111.18, 'downstream', 50, 80, 100],
    ['上游流域雨量站', 'rainfall', 30.85, 111.0, 'upstream', 50, 80, 100],
  ]
  const stationIds: string[] = []
  for (const s of stations) {
    const id = uuid()
    stationIds.push(id)
    db.run(`INSERT INTO stations VALUES (?,?,?,?,?,?,?,?,?)`, [id, ...s])
  }

  const equipmentData: any[][] = [
    ['1号泄洪闸', 'gate', { maxOpening: 12, width: 8, flowCoeff: 0.95 }, 'running', 1200, 2000, 0, 0, 0],
    ['2号泄洪闸', 'gate', { maxOpening: 12, width: 8, flowCoeff: 0.95 }, 'running', 800, 2000, 10, 0, 0],
    ['3号泄洪闸', 'gate', { maxOpening: 12, width: 8, flowCoeff: 0.95 }, 'stopped', 0, 2000, 20, 0, 0],
    ['4号泄洪闸', 'gate', { maxOpening: 12, width: 8, flowCoeff: 0.95 }, 'maintenance', 2100, 2000, 30, 0, 0],
    ['1号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'running', 4500, 5000, 5, 10, 0],
    ['2号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'running', 3200, 5000, 15, 10, 0],
    ['3号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'stopped', 0, 5000, 25, 10, 0],
    ['4号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'running', 2800, 5000, 35, 10, 0],
    ['5号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'fault', 5100, 5000, 45, 10, 0],
    ['6号发电机组', 'generator', { ratedPower: 700, ratedHead: 80, efficiency: 0.94 }, 'running', 1500, 5000, 55, 10, 0],
    ['五级船闸', 'shiplock', { chamberLength: 280, chamberWidth: 34, maxDraft: 5 }, 'running', 6000, 8000, 60, 0, 0],
  ]
  const equipIds: string[] = []
  for (const e of equipmentData) {
    const id = uuid()
    equipIds.push(id)
    db.run(`INSERT INTO equipment VALUES (?,?,?,?,?,?,?,?,?,?)`, [
      id, e[0], e[1], JSON.stringify(e[2]), e[3], e[4], e[5], e[6], e[7], e[8],
    ])
  }

  const staffData = [
    ['张建国', '总工程师', ['调度审批', '方案评审', '应急管理'], 48],
    ['李明', '值班员', ['闸门操作', '监测巡查'], 40],
    ['王晓东', '水情分析员', ['水文分析', '预报计算'], 40],
    ['赵伟', '发电运行员', ['机组操作', '电气检修'], 40],
    ['钱军', '发电运行员', ['机组操作', '继电保护'], 40],
    ['孙志强', '船闸调度员', ['船闸操作', '航运管理'], 40],
    ['周国平', '维修班组', ['机械维修', '焊接'], 44],
    ['吴大伟', '维修班组', ['电气维修', '仪表校验'], 44],
    ['郑丽华', '值班员', ['闸门操作', '数据录入'], 40],
    ['陈学文', '水情分析员', ['水文分析', '模型计算'], 40],
  ]
  const staffIds: string[] = []
  for (const s of staffData) {
    const id = uuid()
    staffIds.push(id)
    db.run(`INSERT INTO staff VALUES (?,?,?,?,?)`, [id, s[0], s[1], JSON.stringify(s[2]), s[3]])
  }

  const sparePartsData = [
    ['闸门密封条', '闸门配件', 15, 5, '件'],
    ['液压油缸密封圈', '闸门配件', 20, 8, '件'],
    ['水轮机导轴承', '机组配件', 4, 2, '件'],
    ['发电机碳刷', '电气配件', 50, 20, '件'],
    ['调速器伺服阀', '机组配件', 3, 2, '件'],
    ['主变压器油', '电气配件', 500, 200, 'L'],
    ['液压油', '通用油品', 1000, 500, 'L'],
    ['轴承润滑脂', '通用油品', 200, 100, 'kg'],
    ['继电器模块', '电气配件', 10, 5, '件'],
    ['温度传感器', '仪表配件', 8, 4, '件'],
    ['压力变送器', '仪表配件', 6, 3, '件'],
    ['闸门钢丝绳', '闸门配件', 2, 1, '件'],
    ['水轮机转轮叶片', '机组配件', 2, 1, '件'],
    ['发电机定子线圈', '电气配件', 1, 1, '件'],
    ['蝶阀密封垫', '闸门配件', 12, 6, '件'],
    ['PLC控制模块', '控制配件', 3, 2, '件'],
    ['不锈钢螺栓组', '通用紧固件', 100, 50, '组'],
    ['防水电缆', '电气配件', 200, 100, 'm'],
    ['轴套', '机组配件', 6, 3, '件'],
    ['人字门铰链', '船闸配件', 4, 2, '件'],
  ]
  for (const p of sparePartsData) {
    db.run(`INSERT INTO spare_parts VALUES (?,?,?,?,?,?)`, [uuid(), ...p])
  }

  for (let i = 0; i < stationIds.length; i++) {
    const sid = stationIds[i]
    const isRain = stations[i][1] === 'rainfall'
    for (let h = 23; h >= 0; h -= 3) {
      const ts = new Date()
      ts.setHours(ts.getHours() - h)
      if (isRain) {
        const rain = Math.round(Math.random() * 30) / 10
        db.run(`INSERT INTO monitoring_data VALUES (?,?,?,?,?,?,?)`, [
          uuid(), sid, null, null, rain, null, ts.toISOString(),
        ])
      } else {
        const wl = 165 + Math.random() * 7
        const fr = 15000 + Math.random() * 10000
        const go = 500 + Math.random() * 200
        db.run(`INSERT INTO monitoring_data VALUES (?,?,?,?,?,?,?)`, [
          uuid(), sid, Math.round(wl * 100) / 100, Math.round(fr), null, Math.round(go), ts.toISOString(),
        ])
      }
    }
  }

  const sampleSchemes = [
    { status: 'completed', by: staffIds[0], constraints: { floodControl: { safetyLevel: 0.95 }, powerGeneration: { targetOutput: 2800 }, waterSupply: { guaranteeRate: 0.98 }, ecological: { baseFlow: 5800 } }, results: { gateOpenings: [{ gateId: equipIds[0], opening: 6 }, { gateId: equipIds[1], opening: 4 }], generatorOutputs: [{ generatorId: equipIds[4], output: 680 }, { generatorId: equipIds[5], output: 670 }, { generatorId: equipIds[7], output: 650 }, { generatorId: equipIds[9], output: 640 }], shiplockSchedule: [{ time: '08:00', operation: '上行通过' }, { time: '14:00', operation: '下行通过' }], scores: { floodSafety: 92, powerBenefit: 88, supplyGuarantee: 95, ecoCompliance: 90 } }, approvalComments: [{ approver: '张建国', comment: '方案合理，同意执行', result: 'approved', timestamp: now }] },
    { status: 'approved', by: staffIds[0], constraints: { floodControl: { safetyLevel: 0.98 }, powerGeneration: { targetOutput: 3200 }, waterSupply: { guaranteeRate: 0.95 }, ecological: { baseFlow: 6000 } }, results: { gateOpenings: [{ gateId: equipIds[0], opening: 8 }, { gateId: equipIds[1], opening: 8 }], generatorOutputs: [{ generatorId: equipIds[4], output: 700 }, { generatorId: equipIds[5], output: 700 }, { generatorId: equipIds[7], output: 700 }, { generatorId: equipIds[9], output: 680 }], shiplockSchedule: [{ time: '06:00', operation: '上行通过' }, { time: '12:00', operation: '下行通过' }, { time: '18:00', operation: '上行通过' }], scores: { floodSafety: 96, powerBenefit: 93, supplyGuarantee: 91, ecoCompliance: 88 } }, approvalComments: [{ approver: '张建国', comment: '防洪安全优先，批准执行', result: 'approved', timestamp: now }] },
    { status: 'pending_approval', by: staffIds[2], constraints: { floodControl: { safetyLevel: 0.9 }, powerGeneration: { targetOutput: 2500 }, waterSupply: { guaranteeRate: 0.9 }, ecological: { baseFlow: 5500 } }, results: { gateOpenings: [{ gateId: equipIds[0], opening: 5 }], generatorOutputs: [{ generatorId: equipIds[4], output: 650 }, { generatorId: equipIds[5], output: 640 }, { generatorId: equipIds[7], output: 630 }], shiplockSchedule: [{ time: '09:00', operation: '上行通过' }], scores: { floodSafety: 85, powerBenefit: 80, supplyGuarantee: 88, ecoCompliance: 82 } }, approvalComments: [] },
    { status: 'draft', by: staffIds[2], constraints: { floodControl: { safetyLevel: 0.85 }, powerGeneration: { targetOutput: 2000 }, waterSupply: { guaranteeRate: 0.85 }, ecological: { baseFlow: 5000 } }, results: { gateOpenings: [{ gateId: equipIds[0], opening: 3 }], generatorOutputs: [{ generatorId: equipIds[4], output: 600 }, { generatorId: equipIds[5], output: 580 }], shiplockSchedule: [{ time: '10:00', operation: '下行通过' }], scores: { floodSafety: 78, powerBenefit: 72, supplyGuarantee: 80, ecoCompliance: 75 } }, approvalComments: [] },
  ]
  const schemeIds: string[] = []
  for (const s of sampleSchemes) {
    const id = uuid()
    schemeIds.push(id)
    db.run(`INSERT INTO dispatch_schemes VALUES (?,?,?,?,?,?,?)`, [
      id, s.by, s.status, JSON.stringify(s.constraints), JSON.stringify(s.results),
      JSON.stringify(s.approvalComments), now,
    ])
  }

  const taskData = [
    { schemeId: schemeIds[2], assignee: staffIds[1], role: 'duty_officer', content: '按照调度方案调整1号泄洪闸开度至5m', status: 'pending' },
    { schemeId: schemeIds[2], assignee: staffIds[3], role: 'power_operator', content: '调整1号、2号、4号发电机组出力至目标值', status: 'pending' },
    { schemeId: schemeIds[2], assignee: staffIds[5], role: 'lock_operator', content: '安排9:00上行通过调度', status: 'pending' },
    { schemeId: schemeIds[1], assignee: staffIds[1], role: 'duty_officer', content: '监控泄洪闸运行状态', status: 'confirmed', confirmedAt: now },
    { schemeId: schemeIds[0], assignee: staffIds[2], role: 'hydrologist', content: '监测上游来水变化并报告', status: 'completed', confirmedAt: now },
  ]
  for (const t of taskData) {
    db.run(`INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?)`, [
      uuid(), t.schemeId, t.assignee, t.role, t.content, t.status,
      t.confirmedAt || null, null, now,
    ])
  }
}
