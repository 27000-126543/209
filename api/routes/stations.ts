import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const data = queryAll('SELECT * FROM stations')
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM stations WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该站点' }); return }
    res.json({ success: true, data: row })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id/realtime', async (req: Request, res: Response): Promise<void> => {
  try {
    const station = queryOne('SELECT * FROM stations WHERE id = ?', [req.params.id])
    if (!station) { res.status(404).json({ success: false, error: '未找到该站点' }); return }
    const latest = queryAll(
      'SELECT * FROM monitoring_data WHERE station_id = ? ORDER BY timestamp DESC LIMIT 20',
      [req.params.id],
    )
    const isRain = station.type === 'rainfall'
    let current: any
    if (isRain) {
      const base = 1.2
      current = { rainfall: Math.round((base + (Math.random() - 0.5) * 2) * 10) / 10 }
    } else {
      const baseWl = 168.5
      const baseFr = 18500
      const baseGo = 660
      current = {
        waterLevel: Math.round((baseWl + (Math.random() - 0.5) * 4) * 100) / 100,
        flowRate: Math.round(baseFr + (Math.random() - 0.5) * 5000),
        generatorOutput: Math.round(baseGo + (Math.random() - 0.5) * 200),
      }
    }
    res.json({
      success: true,
      data: {
        station,
        current,
        thresholds: {
          warning: station.warningThreshold,
          alarm: station.alarmThreshold,
          emergency: station.emergencyThreshold,
        },
        history: latest,
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      `INSERT INTO stations (id,name,type,lat,lng,upstream_downstream,warning_threshold,alarm_threshold,emergency_threshold) VALUES (?,?,?,?,?,?,?,?,?)`,
      [id, b.name, b.type, b.location?.lat ?? b.lat, b.location?.lng ?? b.lng, b.upstreamDownstream ?? b.upstream_downstream, b.thresholds?.warning ?? b.warningThreshold, b.thresholds?.alarm ?? b.alarmThreshold, b.thresholds?.emergency ?? b.emergencyThreshold],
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
      `UPDATE stations SET name=?,type=?,lat=?,lng=?,upstream_downstream=?,warning_threshold=?,alarm_threshold=?,emergency_threshold=? WHERE id=?`,
      [b.name, b.type, b.location?.lat ?? b.lat, b.location?.lng ?? b.lng, b.upstreamDownstream ?? b.upstream_downstream, b.thresholds?.warning ?? b.warningThreshold, b.thresholds?.alarm ?? b.alarmThreshold, b.thresholds?.emergency ?? b.emergencyThreshold, req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    runSql('DELETE FROM stations WHERE id = ?', [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
