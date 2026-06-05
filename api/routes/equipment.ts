import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const type = req.query.type as string | undefined
    let sql = 'SELECT * FROM equipment'
    const params: any[] = []
    if (type) { sql += ' WHERE type = ?'; params.push(type) }
    const rows = queryAll(sql, params)
    const data = rows.map((r: any) => ({ ...r, technicalParams: JSON.parse(r.technicalParams) }))
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM equipment WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该设备' }); return }
    res.json({ success: true, data: { ...row, technicalParams: JSON.parse(row.technicalParams) } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      `INSERT INTO equipment (id,name,type,technical_params,status,running_hours,maintenance_cycle,pos_x,pos_y,pos_z) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, b.name, b.type, JSON.stringify(b.technicalParams || {}), b.status || 'stopped', b.runningHours || 0, b.maintenanceCycle, b.location?.x ?? b.posX ?? 0, b.location?.y ?? b.posY ?? 0, b.location?.z ?? b.posZ ?? 0],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    runSql(
      `UPDATE equipment SET name=?,type=?,technical_params=?,status=?,running_hours=?,maintenance_cycle=?,pos_x=?,pos_y=?,pos_z=? WHERE id=?`,
      [b.name, b.type, JSON.stringify(b.technicalParams || {}), b.status, b.runningHours, b.maintenanceCycle, b.location?.x ?? b.posX ?? 0, b.location?.y ?? b.posY ?? 0, b.location?.z ?? b.posZ ?? 0, req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    runSql('DELETE FROM equipment WHERE id = ?', [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
