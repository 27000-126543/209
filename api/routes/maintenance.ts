import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/workorders', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, equipmentId, priority } = req.query as Record<string, string>
    let sql = 'SELECT w.*, e.name as equipment_name FROM work_orders w JOIN equipment e ON w.equipment_id = e.id WHERE 1=1'
    const params: any[] = []
    if (status) { sql += ' AND w.status = ?'; params.push(status) }
    if (equipmentId) { sql += ' AND w.equipment_id = ?'; params.push(equipmentId) }
    if (priority) { sql += ' AND w.priority = ?'; params.push(priority) }
    sql += ' ORDER BY w.created_at DESC'
    const rows = queryAll(sql, params)
    const data = rows.map((r: any) => ({ ...r, sparePartsUsed: JSON.parse(r.sparePartsUsed) }))
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/workorders/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne(
      'SELECT w.*, e.name as equipment_name FROM work_orders w JOIN equipment e ON w.equipment_id = e.id WHERE w.id = ?',
      [req.params.id],
    )
    if (!row) { res.status(404).json({ success: false, error: '未找到该工单' }); return }
    res.json({ success: true, data: { ...row, sparePartsUsed: JSON.parse(row.sparePartsUsed) } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/workorders', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    const now = new Date().toISOString()
    runSql(
      `INSERT INTO work_orders (id,equipment_id,type,priority,description,assigned_team,status,spare_parts_used,created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
      [id, b.equipmentId, b.type || 'corrective', b.priority || 'medium', b.description, b.assignedTeam || '', b.status || 'pending', JSON.stringify(b.sparePartsUsed || []), now],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/workorders/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const completedAt = b.status === 'completed' ? new Date().toISOString() : null
    runSql(
      `UPDATE work_orders SET type=?,priority=?,description=?,assigned_team=?,status=?,spare_parts_used=?,completed_at=? WHERE id=?`,
      [b.type, b.priority, b.description, b.assignedTeam, b.status, JSON.stringify(b.sparePartsUsed || []), completedAt, req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/check', async (_req: Request, res: Response): Promise<void> => {
  try {
    const equipment = queryAll('SELECT * FROM equipment WHERE running_hours >= maintenance_cycle AND status != \'maintenance\'')
    const created: any[] = []
    for (const eq of equipment) {
      const existing = queryOne(
        "SELECT id FROM work_orders WHERE equipment_id = ? AND status IN ('pending','in_progress')",
        [eq.id],
      )
      if (existing) continue
      const id = uuid()
      const now = new Date().toISOString()
      runSql(
        `INSERT INTO work_orders (id,equipment_id,type,priority,description,assigned_team,status,spare_parts_used,created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
        [id, eq.id, 'preventive', 'high', `${eq.name}运行${eq.runningHours}小时，已达维保周期${eq.maintenanceCycle}小时，需进行预防性维护`, '维修班组', 'pending', '[]', now],
      )
      runSql("UPDATE equipment SET status = 'maintenance' WHERE id = ?", [eq.id])
      created.push({ id, equipmentId: eq.id, equipmentName: eq.name })
    }
    saveDb()
    res.json({ success: true, data: { created, count: created.length } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/spareparts', async (_req: Request, res: Response): Promise<void> => {
  try {
    const data = queryAll('SELECT * FROM spare_parts ORDER BY category, name')
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/spareparts/low-stock', async (_req: Request, res: Response): Promise<void> => {
  try {
    const data = queryAll('SELECT * FROM spare_parts WHERE quantity <= safety_stock ORDER BY (safety_stock - quantity) DESC')
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/spareparts', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      'INSERT INTO spare_parts (id,name,category,quantity,safety_stock,unit) VALUES (?,?,?,?,?,?)',
      [id, b.name, b.category, b.quantity || 0, b.safetyStock, b.unit],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/spareparts/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    runSql(
      'UPDATE spare_parts SET name=?,category=?,quantity=?,safety_stock=?,unit=? WHERE id=?',
      [b.name, b.category, b.quantity, b.safetyStock, b.unit, req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
