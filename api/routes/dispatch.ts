import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

function parseScheme(row: any) {
  return {
    ...row,
    constraintsData: JSON.parse(row.constraintsData),
    resultsData: JSON.parse(row.resultsData),
    approvalComments: JSON.parse(row.approvalComments),
  }
}

router.get('/schemes', async (req: Request, res: Response): Promise<void> => {
  try {
    const status = req.query.status as string | undefined
    let sql = 'SELECT * FROM dispatch_schemes ORDER BY created_at DESC'
    const params: any[] = []
    const rows = queryAll(sql, params)
    let data = rows.map(parseScheme)
    if (status) data = data.filter((s: any) => s.status === status)
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/schemes/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM dispatch_schemes WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该方案' }); return }
    res.json({ success: true, data: parseScheme(row) })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const constraints = b.constraints || {
      floodControl: { safetyLevel: 0.9 },
      powerGeneration: { targetOutput: 2500 },
      waterSupply: { guaranteeRate: 0.95 },
      ecological: { baseFlow: 5800 },
    }

    const latestWl = queryAll(
      `SELECT m.* FROM monitoring_data m JOIN stations s ON m.station_id = s.id
       WHERE s.type = 'hydrological' AND m.water_level IS NOT NULL
       ORDER BY m.timestamp DESC LIMIT 1`,
    )
    const currentLevel = latestWl.length > 0 ? (latestWl[0].waterLevel as number) : 170

    const gates = queryAll("SELECT * FROM equipment WHERE type = 'gate' AND status != 'fault'")
    const generators = queryAll("SELECT * FROM equipment WHERE type = 'generator' AND status != 'fault'")

    const reservoir = queryOne('SELECT * FROM reservoirs LIMIT 1')
    const floodLimit = reservoir?.floodLimitLevel || 175
    const normalPool = reservoir?.normalPoolLevel || 175
    const ecoBaseFlow = constraints.ecological?.baseFlow || 5800

    const levelRatio = Math.max(0, Math.min(1, (currentLevel - 145) / (floodLimit - 145)))
    const floodUrgency = levelRatio * constraints.floodControl.safetyLevel

    const gateOpenings = gates.map((g: any) => {
      const params = JSON.parse(g.technicalParams)
      const maxOpen = params.maxOpening || 12
      const opening = Math.round(Math.min(maxOpen, floodUrgency * maxOpen * (0.6 + Math.random() * 0.4)) * 10) / 10
      return { gateId: g.id, gateName: g.name, opening }
    })

    const totalGateFlow = gateOpenings.reduce((sum: number, g: any) => {
      const gate = gates.find((gt: any) => gt.id === g.gateId)
      const params = gate ? JSON.parse(gate.technicalParams) : {}
      return sum + g.opening * (params.width || 8) * (params.flowCoeff || 0.9) * 50
    }, 0)

    const remainFlow = Math.max(0, currentLevel > normalPool ? totalGateFlow * 0.3 : ecoBaseFlow)
    const genCount = generators.length
    const perGen = genCount > 0 ? Math.round(remainFlow / genCount / 10) * 10 : 0

    const generatorOutputs = generators.map((g: any) => {
      const params = JSON.parse(g.technicalParams)
      const rated = params.ratedPower || 700
      const output = Math.min(rated, perGen + Math.round((Math.random() - 0.3) * 100))
      return { generatorId: g.id, generatorName: g.name, output: Math.max(0, output) }
    })

    const shiplockSchedule = currentLevel < floodLimit + 2
      ? [{ time: '08:00', operation: '上行通过' }, { time: '14:00', operation: '下行通过' }]
      : [{ time: '10:00', operation: '限制性通过' }]

    const floodSafety = Math.round(Math.max(0, Math.min(100, 100 - (currentLevel - floodLimit) * 8 + constraints.floodControl.safetyLevel * 15)))
    const totalOutput = generatorOutputs.reduce((s: number, g: any) => s + g.output, 0)
    const powerBenefit = Math.round(Math.min(100, (totalOutput / constraints.powerGeneration.targetOutput) * 80 + Math.random() * 15))
    const supplyGuarantee = Math.round(constraints.waterSupply.guaranteeRate * 85 + Math.random() * 12)
    const ecoCompliance = totalGateFlow >= ecoBaseFlow ? Math.round(85 + Math.random() * 13) : Math.round(60 + Math.random() * 20)

    const id = uuid()
    const now = new Date().toISOString()
    const results = {
      gateOpenings, generatorOutputs, shiplockSchedule,
      scores: { floodSafety, powerBenefit, supplyGuarantee, ecoCompliance },
    }

    runSql(
      `INSERT INTO dispatch_schemes (id,created_by,status,constraints_data,results_data,approval_comments,created_at) VALUES (?,?,?,?,?,?,?)`,
      [id, b.createdBy || 'system', 'draft', JSON.stringify(constraints), JSON.stringify(results), '[]', now],
    )
    saveDb()

    res.json({ success: true, data: { id, status: 'draft', constraints, results, createdAt: now } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/schemes/:id/submit', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM dispatch_schemes WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该方案' }); return }
    if (row.status !== 'draft') { res.status(400).json({ success: false, error: '只有草稿状态可提交' }); return }
    runSql("UPDATE dispatch_schemes SET status = 'pending_approval' WHERE id = ?", [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/schemes/:id/approve', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM dispatch_schemes WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该方案' }); return }
    if (row.status !== 'pending_approval') { res.status(400).json({ success: false, error: '只有待审批状态可审批' }); return }
    const b = req.body
    const comments = JSON.parse(row.approvalComments)
    comments.push({ approver: b.approver || '总工程师', comment: b.comment || '同意', result: 'approved', timestamp: new Date().toISOString() })
    runSql("UPDATE dispatch_schemes SET status = 'approved', approval_comments = ? WHERE id = ?", [JSON.stringify(comments), req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/schemes/:id/reject', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM dispatch_schemes WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该方案' }); return }
    if (row.status !== 'pending_approval') { res.status(400).json({ success: false, error: '只有待审批状态可驳回' }); return }
    const b = req.body
    const comments = JSON.parse(row.approvalComments)
    comments.push({ approver: b.approver || '总工程师', comment: b.comment || '驳回', result: 'rejected', timestamp: new Date().toISOString() })
    runSql("UPDATE dispatch_schemes SET status = 'rejected', approval_comments = ? WHERE id = ?", [JSON.stringify(comments), req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
