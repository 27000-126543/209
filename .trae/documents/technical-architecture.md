## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "React SPA" --> "Zustand状态管理"
        "React SPA" --> "Three.js三维引擎"
        "React SPA" --> "ECharts图表库"
    end
    subgraph "后端层"
        "Express API Server" --> "调度优化引擎"
        "Express API Server" --> "报警引擎"
        "Express API Server" --> "排班算法"
        "Express API Server" --> "PDF报告生成"
    end
    subgraph "数据层"
        "SQLite数据库" --> "水库基础数据"
        "SQLite数据库" --> "调度方案数据"
        "SQLite数据库" --> "监测报警数据"
        "SQLite数据库" --> "设备维保数据"
        "SQLite数据库" --> "人员排班数据"
    end
    "React SPA" -->|"HTTP/WebSocket"| "Express API Server"
    "Express API Server" -->|"SQL"| "SQLite数据库"
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + TailwindCSS@3 + Vite
- **初始化工具**：vite-init (react-express-ts模板)
- **三维渲染**：Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing
- **图表库**：ECharts（echarts + echarts-for-react）
- **状态管理**：Zustand
- **路由**：react-router-dom@6
- **后端**：Express@4 + TypeScript (ESM)
- **数据库**：SQLite (better-sqlite3)
- **PDF生成**：pdfkit
- **日期处理**：date-fns
- **图标**：lucide-react
- **字体**：Orbitron + Noto Sans SC + JetBrains Mono (Google Fonts)

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 综合监控大屏（默认首页） |
| /basic-info | 基础信息管理入口 |
| /basic-info/reservoir | 水库参数配置 |
| /basic-info/stations | 水文站/雨量站管理 |
| /basic-info/equipment | 设备管理（闸门/机组/船闸） |
| /dispatch | 调度方案管理入口 |
| /dispatch/generate | 方案生成 |
| /dispatch/compare | 方案对比 |
| /dispatch/approval | 方案审批 |
| /tasks | 任务推送与执行 |
| /monitoring | 实时监测仪表盘 |
| /alarms | 报警中心 |
| /maintenance | 设备维保管理入口 |
| /maintenance/workorders | 维保工单 |
| /maintenance/spareparts | 备件库存 |
| /schedule | 人员排班管理 |
| /statistics | 统计分析报表 |
| /statistics/report | 月度报告 |

## 4. API定义

### 4.1 水库基础信息

```typescript
interface Reservoir {
  id: string;
  name: string;
  totalCapacity: number;
  deadWaterLevel: number;
  floodLimitLevel: number;
  normalPoolLevel: number;
  capacityCurve: { level: number; capacity: number }[];
  designFloodLevel: number;
  checkFloodLevel: number;
  downstreamChannelCapacity: number;
  ecologicalBaseFlow: number;
}

// GET/POST/PUT/DELETE /api/reservoirs
```

### 4.2 站点管理

```typescript
interface Station {
  id: string;
  name: string;
  type: 'hydrological' | 'rainfall';
  location: { lat: number; lng: number };
  upstreamDownstream: 'upstream' | 'downstream';
  thresholds: { warning: number; alarm: number; emergency: number };
  realtimeData: { timestamp: string; value: number }[];
}

// GET/POST/PUT/DELETE /api/stations
// GET /api/stations/:id/realtime
```

### 4.3 设备管理

```typescript
interface Equipment {
  id: string;
  name: string;
  type: 'gate' | 'generator' | 'shiplock';
  technicalParams: Record<string, number>;
  status: 'running' | 'stopped' | 'maintenance' | 'fault';
  runningHours: number;
  maintenanceCycle: number;
  location: { x: number; y: number; z: number };
}

// GET/POST/PUT/DELETE /api/equipment
```

### 4.4 调度方案

```typescript
interface DispatchScheme {
  id: string;
  createdAt: string;
  createdBy: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'executing' | 'completed';
  constraints: {
    floodControl: { safetyLevel: number };
    powerGeneration: { targetOutput: number };
    waterSupply: { guaranteeRate: number };
    ecological: { baseFlow: number };
  };
  results: {
    gateOpenings: { gateId: string; opening: number }[];
    generatorOutputs: { generatorId: string; output: number }[];
    shiplockSchedule: { time: string; operation: string }[];
    scores: { floodSafety: number; powerBenefit: number; supplyGuarantee: number; ecoCompliance: number };
  };
  approvalComments: { approver: string; comment: string; result: string; timestamp: string }[];
}

// POST /api/dispatch/generate
// GET /api/dispatch/schemes
// PUT /api/dispatch/schemes/:id/approve
// PUT /api/dispatch/schemes/:id/reject
```

### 4.5 任务管理

```typescript
interface Task {
  id: string;
  schemeId: string;
  assignee: string;
  role: 'duty_officer' | 'hydrologist' | 'power_operator' | 'lock_operator';
  content: string;
  status: 'pending' | 'confirmed' | 'adjustment_requested' | 'adjustment_approved' | 'adjustment_rejected' | 'completed';
  confirmedAt?: string;
  adjustmentReason?: string;
}

// GET /api/tasks?role=:role
// PUT /api/tasks/:id/confirm
// PUT /api/tasks/:id/request-adjustment
```

### 4.6 监测与报警

```typescript
interface MonitoringData {
  stationId: string;
  timestamp: string;
  waterLevel?: number;
  flowRate?: number;
  rainfall?: number;
  generatorOutput?: number;
}

interface Alarm {
  id: string;
  type: 'water_level' | 'flow_rate' | 'rainfall' | 'generator_output';
  level: 'yellow' | 'orange' | 'red';
  stationId: string;
  value: number;
  threshold: number;
  message: string;
  status: 'active' | 'confirmed' | 'resolved';
  emergencyAction?: 'auto_gate_lift' | 'notify_downstream';
  createdAt: string;
  resolvedAt?: string;
}

// GET /api/monitoring/latest
// GET /api/monitoring/history?from=&to=
// GET /api/alarms?level=&status=
// PUT /api/alarms/:id/confirm
// PUT /api/alarms/:id/resolve
```

### 4.7 设备维保

```typescript
interface WorkOrder {
  id: string;
  equipmentId: string;
  type: 'preventive' | 'corrective';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  description: string;
  assignedTeam: string;
  status: 'pending' | 'in_progress' | 'completed';
  sparePartsUsed: { partId: string; quantity: number }[];
  createdAt: string;
  completedAt?: string;
}

interface SparePart {
  id: string;
  name: string;
  category: string;
  quantity: number;
  safetyStock: number;
  unit: string;
}

// GET/POST/PUT /api/workorders
// GET/POST/PUT /api/spareparts
// GET /api/spareparts/low-stock
```

### 4.8 人员排班

```typescript
interface Staff {
  id: string;
  name: string;
  role: string;
  skills: string[];
  maxHoursPerWeek: number;
}

interface ShiftSchedule {
  id: string;
  date: string;
  shift: 'morning' | 'afternoon' | 'night';
  staffId: string;
  station: string;
}

interface ShiftSwapRequest {
  id: string;
  requesterId: string;
  targetId: string;
  date: string;
  shift: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

// GET/POST/PUT /api/staff
// GET/POST /api/schedules
// POST /api/schedules/auto-generate
// GET/POST/PUT /api/shift-swaps
```

### 4.9 统计报表

```typescript
interface Statistics {
  period: { from: string; to: string };
  powerGeneration: number;
  waterSupply: number;
  floodDischarge: number;
  equipmentAvailability: number;
}

// GET /api/statistics?from=&to=
// GET /api/statistics/monthly-report?year=&month= (returns PDF)
```

## 5. 服务器架构图

```mermaid
graph LR
    "Controller层" --> "Service层"
    "Service层" --> "Repository层"
    "Repository层" --> "SQLite数据库"
```

- **Controller层**：路由处理、请求验证、响应格式化
- **Service层**：业务逻辑（调度优化算法、报警引擎、排班算法、PDF生成）
- **Repository层**：数据库CRUD操作、SQL查询

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Reservoir" {
        string id PK
        string name
        float totalCapacity
        float deadWaterLevel
        float floodLimitLevel
        float normalPoolLevel
        float designFloodLevel
        float checkFloodLevel
        float downstreamChannelCapacity
        float ecologicalBaseFlow
    }
    "Station" {
        string id PK
        string name
        string type
        float lat
        float lng
        string upstreamDownstream
        float warningThreshold
        float alarmThreshold
        float emergencyThreshold
    }
    "Equipment" {
        string id PK
        string name
        string type
        string status
        float runningHours
        float maintenanceCycle
        float posX
        float posY
        float posZ
    }
    "DispatchScheme" {
        string id PK
        string createdBy
        string status
        datetime createdAt
    }
    "Task" {
        string id PK
        string schemeId FK
        string assignee
        string role
        string status
    }
    "Alarm" {
        string id PK
        string type
        string level
        string stationId FK
        float value
        float threshold
        string status
        datetime createdAt
    }
    "WorkOrder" {
        string id PK
        string equipmentId FK
        string type
        string priority
        string assignedTeam
        string status
    }
    "SparePart" {
        string id PK
        string name
        string category
        int quantity
        int safetyStock
        string unit
    }
    "Staff" {
        string id PK
        string name
        string role
        string skills
        int maxHoursPerWeek
    }
    "ShiftSchedule" {
        string id PK
        string date
        string shift
        string staffId FK
        string station
    }
    "MonitoringData" {
        string id PK
        string stationId FK
        float waterLevel
        float flowRate
        float rainfall
        float generatorOutput
        datetime timestamp
    }
    "DispatchScheme" ||--o{ "Task" : "has"
    "Station" ||--o{ "MonitoringData" : "has"
    "Station" ||--o{ "Alarm" : "triggers"
    "Equipment" ||--o{ "WorkOrder" : "has"
    "Staff" ||--o{ "ShiftSchedule" : "assigned"
```

### 6.2 数据定义语言

```sql
CREATE TABLE reservoirs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  total_capacity REAL NOT NULL,
  dead_water_level REAL NOT NULL,
  flood_limit_level REAL NOT NULL,
  normal_pool_level REAL NOT NULL,
  design_flood_level REAL NOT NULL,
  check_flood_level REAL NOT NULL,
  downstream_channel_capacity REAL NOT NULL,
  ecological_base_flow REAL NOT NULL,
  capacity_curve TEXT NOT NULL
);

CREATE TABLE stations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('hydrological', 'rainfall')),
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  upstream_downstream TEXT NOT NULL CHECK(upstream_downstream IN ('upstream', 'downstream')),
  warning_threshold REAL,
  alarm_threshold REAL,
  emergency_threshold REAL
);

CREATE TABLE equipment (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('gate', 'generator', 'shiplock')),
  technical_params TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'stopped' CHECK(status IN ('running', 'stopped', 'maintenance', 'fault')),
  running_hours REAL NOT NULL DEFAULT 0,
  maintenance_cycle REAL NOT NULL,
  pos_x REAL, pos_y REAL, pos_z REAL
);

CREATE TABLE dispatch_schemes (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'pending_approval', 'approved', 'rejected', 'executing', 'completed')),
  constraints_data TEXT NOT NULL,
  results_data TEXT NOT NULL,
  approval_comments TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  scheme_id TEXT NOT NULL REFERENCES dispatch_schemes(id),
  assignee TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('duty_officer', 'hydrologist', 'power_operator', 'lock_operator')),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'adjustment_requested', 'adjustment_approved', 'adjustment_rejected', 'completed')),
  confirmed_at TEXT,
  adjustment_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE monitoring_data (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id),
  water_level REAL,
  flow_rate REAL,
  rainfall REAL,
  generator_output REAL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE alarms (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  level TEXT NOT NULL CHECK(level IN ('yellow', 'orange', 'red')),
  station_id TEXT REFERENCES stations(id),
  value REAL NOT NULL,
  threshold REAL NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'confirmed', 'resolved')),
  emergency_action TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE work_orders (
  id TEXT PRIMARY KEY,
  equipment_id TEXT NOT NULL REFERENCES equipment(id),
  type TEXT NOT NULL CHECK(type IN ('preventive', 'corrective')),
  priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
  description TEXT NOT NULL,
  assigned_team TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'completed')),
  spare_parts_used TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE TABLE spare_parts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  safety_stock INTEGER NOT NULL,
  unit TEXT NOT NULL
);

CREATE TABLE staff (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  skills TEXT NOT NULL DEFAULT '[]',
  max_hours_per_week INTEGER NOT NULL DEFAULT 40
);

CREATE TABLE shift_schedules (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  shift TEXT NOT NULL CHECK(shift IN ('morning', 'afternoon', 'night')),
  staff_id TEXT NOT NULL REFERENCES staff(id),
  station TEXT NOT NULL
);

CREATE TABLE shift_swap_requests (
  id TEXT PRIMARY KEY,
  requester_id TEXT NOT NULL REFERENCES staff(id),
  target_id TEXT NOT NULL REFERENCES staff(id),
  date TEXT NOT NULL,
  shift TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_monitoring_station_time ON monitoring_data(station_id, timestamp);
CREATE INDEX idx_alarms_level_status ON alarms(level, status);
CREATE INDEX idx_tasks_assignee_status ON tasks(assignee, status);
CREATE INDEX idx_work_orders_equipment ON work_orders(equipment_id, status);
CREATE INDEX idx_shift_schedules_date ON shift_schedules(date, shift);
```
