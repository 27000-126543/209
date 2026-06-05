import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, schemeId, assignee, status } = req.query as Record<string, string>
    let sql = 'SELECT * FROM tasks WHERE 1=1'
    const params: any[] = []
    if (role) { sql += ' AND role = ?'; params.push(role) }
    if (schemeId) { sql += ' AND scheme_id = ?'; params.push(schemeId) }
    if (assignee) { sql += ' AND assignee = ?'; params.push(assignee) }
    if (status) { sql += ' AND status = ?'; params.push(status) }
    sql += ' ORDER BY created_at DESC'
    const data = queryAll(sql, params)
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM tasks WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该任务' }); return }
    res.json({ success: true, data: row })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/confirm', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM tasks WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该任务' }); return }
    if (row.status !== 'pending') { res.status(400).json({ success: false, error: '只有待确认任务可确认' }); return }
    const now = new Date().toISOString()
    runSql("UPDATE tasks SET status = 'confirmed', confirmed_at = ? WHERE id = ?", [now, req.params.id])
    saveDb()
    res.json({ success: true, data: { confirmedAt: now } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/request-adjustment', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM tasks WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该任务' }); return }
    if (row.status !== 'pending' && row.status !== 'confirmed') {
      res.status(400).json({ success: false, error: '当前状态不可申请调整' }); return
    }
    const b = req.body
    const now = new Date().toISOString()
    runSql("UPDATE tasks SET status = 'adjustment_requested', adjustment_reason = ? WHERE id = ?", [b.reason || '', req.params.id])
    saveDb()
    res.json({ success: true, data: { adjustmentReason: b.reason, updatedAt: now } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/approve-adjustment', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM tasks WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该任务' }); return }
    if (row.status !== 'adjustment_requested') { res.status(400).json({ success: false, error: '当前状态不可审批调整' }); return }
    const approved = req.body.approved !== false
    runSql(`UPDATE tasks SET status = ? WHERE id = ?`, [approved ? 'adjustment_approved' : 'adjustment_rejected', req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/complete', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne('SELECT * FROM tasks WHERE id = ?', [req.params.id])
    if (!row) { res.status(404).json({ success: false, error: '未找到该任务' }); return }
    if (row.status !== 'confirmed' && row.status !== 'adjustment_approved') {
      res.status(400).json({ success: false, error: '当前状态不可完成' }); return
    }
    runSql("UPDATE tasks SET status = 'completed' WHERE id = ?", [req.params.id])
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
