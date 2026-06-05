import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const rows = queryAll('SELECT * FROM reservoirs')
    const data = rows.map((r: any) => ({ ...r, capacityCurve: JSON.parse(r.capacityCurve) }))
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM reservoirs WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该水库' }); return }
    res.json({ success: true, data: { ...row, capacityCurve: JSON.parse(row.capacityCurve) } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      `INSERT INTO reservoirs (id,name,total_capacity,dead_water_level,flood_limit_level,normal_pool_level,design_flood_level,check_flood_level,downstream_channel_capacity,ecological_base_flow,capacity_curve) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [id, b.name, b.totalCapacity, b.deadWaterLevel, b.floodLimitLevel, b.normalPoolLevel, b.designFloodLevel, b.checkFloodLevel, b.downstreamChannelCapacity, b.ecologicalBaseFlow, JSON.stringify(b.capacityCurve || [])],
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
      `UPDATE reservoirs SET name=?,total_capacity=?,dead_water_level=?,flood_limit_level=?,normal_pool_level=?,design_flood_level=?,check_flood_level=?,downstream_channel_capacity=?,ecological_base_flow=?,capacity_curve=? WHERE id=?`,
      [b.name, b.totalCapacity, b.deadWaterLevel, b.floodLimitLevel, b.normalPoolLevel, b.designFloodLevel, b.checkFloodLevel, b.downstreamChannelCapacity, b.ecologicalBaseFlow, JSON.stringify(b.capacityCurve || []), req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    runSql('DELETE FROM reservoirs WHERE id = ?', [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
