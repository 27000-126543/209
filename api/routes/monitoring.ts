import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/latest', async (_req: Request, res: Response): Promise<void> => {
  try {
    const stations = queryAll('SELECT * FROM stations')
    const data = stations.map((station: any) => {
      const latest = queryAll(
        'SELECT * FROM monitoring_data WHERE station_id = ? ORDER BY timestamp DESC LIMIT 1',
        [station.id],
      )
      const isRain = station.type === 'rainfall'
      let simulated: any
      if (isRain) {
        simulated = { rainfall: Math.round((1.5 + Math.random() * 3) * 10) / 10 }
      } else {
        simulated = {
          waterLevel: Math.round((168 + Math.random() * 5) * 100) / 100,
          flowRate: Math.round(16000 + Math.random() * 8000),
          generatorOutput: Math.round(500 + Math.random() * 300),
        }
      }
      return {
        stationId: station.id,
        stationName: station.name,
        stationType: station.type,
        upstreamDownstream: station.upstreamDownstream,
        thresholds: { warning: station.warningThreshold, alarm: station.alarmThreshold, emergency: station.emergencyThreshold },
        latest: latest.length > 0 ? latest[0] : null,
        simulated,
        timestamp: new Date().toISOString(),
      }
    })
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/history', async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to, stationId } = req.query as Record<string, string>
    let sql = 'SELECT m.*, s.name as station_name, s.type as station_type FROM monitoring_data m JOIN stations s ON m.station_id = s.id WHERE 1=1'
    const params: any[] = []
    if (stationId) { sql += ' AND m.station_id = ?'; params.push(stationId) }
    if (from) { sql += ' AND m.timestamp >= ?'; params.push(from) }
    if (to) { sql += ' AND m.timestamp <= ?'; params.push(to) }
    sql += ' ORDER BY m.timestamp DESC LIMIT 500'
    const data = queryAll(sql, params)
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/collect', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const stationId = b.stationId
    const station = queryOne('SELECT * FROM stations WHERE id = ?', [stationId])
    if (!station) { res.status(404).json({ success: false, error: '未找到该站点' }); return }

    const id = uuid()
    const now = new Date().toISOString()
    const wl = b.waterLevel ?? null
    const fr = b.flowRate ?? null
    const rain = b.rainfall ?? null
    const go = b.generatorOutput ?? null

    runSql(
      'INSERT INTO monitoring_data (id,station_id,water_level,flow_rate,rainfall,generator_output,timestamp) VALUES (?,?,?,?,?,?,?)',
      [id, stationId, wl, fr, rain, go, now],
    )

    const newAlarms: any[] = []
    const thresholds = { warning: station.warningThreshold, alarm: station.alarmThreshold, emergency: station.emergencyThreshold }
    const isRain = station.type === 'rainfall'
    const value = isRain ? rain : wl
    const type = isRain ? 'rainfall' : 'water_level'

    if (value !== null && value !== undefined) {
      let level: string | null = null
      let message = ''
      let emergencyAction: string | null = null
      if (thresholds.emergency && value >= thresholds.emergency) {
        level = 'red'
        message = `${station.name}${isRain ? '降雨量' : '水位'}达${value}${isRain ? 'mm/h' : 'm'}，超过紧急阈值${thresholds.emergency}`
        emergencyAction = isRain ? 'notify_downstream' : 'auto_gate_lift'
      } else if (thresholds.alarm && value >= thresholds.alarm) {
        level = 'orange'
        message = `${station.name}${isRain ? '降雨量' : '水位'}达${value}${isRain ? 'mm/h' : 'm'}，超过警报阈值${thresholds.alarm}`
      } else if (thresholds.warning && value >= thresholds.warning) {
        level = 'yellow'
        message = `${station.name}${isRain ? '降雨量' : '水位'}达${value}${isRain ? 'mm/h' : 'm'}，超过预警阈值${thresholds.warning}`
      }
      if (level) {
        const alarmId = uuid()
        runSql(
          'INSERT INTO alarms (id,type,level,station_id,value,threshold,message,status,emergency_action,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
          [alarmId, type, level, stationId, value, level === 'red' ? thresholds.emergency : level === 'orange' ? thresholds.alarm : thresholds.warning, message, 'active', emergencyAction, now],
        )
        newAlarms.push({ id: alarmId, type, level, message, emergencyAction })
      }
    }

    saveDb()
    res.json({ success: true, data: { monitoringId: id, newAlarms } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/alarms', async (req: Request, res: Response): Promise<void> => {
  try {
    const { level, status } = req.query as Record<string, string>
    let sql = 'SELECT a.*, s.name as station_name FROM alarms a LEFT JOIN stations s ON a.station_id = s.id WHERE 1=1'
    const params: any[] = []
    if (level) { sql += ' AND a.level = ?'; params.push(level) }
    if (status) { sql += ' AND a.status = ?'; params.push(status) }
    sql += ' ORDER BY a.created_at DESC LIMIT 100'
    const data = queryAll(sql, params)
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/alarms/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT a.*, s.name as station_name FROM alarms a LEFT JOIN stations s ON a.station_id = s.id WHERE a.id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该报警' }); return }
    res.json({ success: true, data: row })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/alarms/:id/confirm', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM alarms WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该报警' }); return }
    if (row.status !== 'active') { res.status(400).json({ success: false, error: '只有活动报警可确认' }); return }
    runSql("UPDATE alarms SET status = 'confirmed' WHERE id = ?", [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/alarms/:id/resolve', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM alarms WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该报警' }); return }
    if (row.status === 'resolved') { res.status(400).json({ success: false, error: '该报警已处理' }); return }
    const now = new Date().toISOString()
    runSql("UPDATE alarms SET status = 'resolved', resolved_at = ? WHERE id = ?", [now, req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
