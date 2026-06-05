import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne, runSql, saveDb, uuid } from '../database.js'

const router = Router()

router.get('/staff', async (_req: Request, res: Response): Promise<void> => {
  try {
    const rows = queryAll('SELECT * FROM staff ORDER BY role, name')
    const data = rows.map((r: any) => ({ ...r, skills: JSON.parse(r.skills) }))
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/staff', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      'INSERT INTO staff (id,name,role,skills,max_hours_per_week) VALUES (?,?,?,?,?)',
      [id, b.name, b.role, JSON.stringify(b.skills || []), b.maxHoursPerWeek || 40],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/staff/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    runSql(
      'UPDATE staff SET name=?,role=?,skills=?,max_hours_per_week=? WHERE id=?',
      [b.name, b.role, JSON.stringify(b.skills || []), b.maxHoursPerWeek || 40, req.params.id],
    )
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/schedules', async (req: Request, res: Response): Promise<void> => {
  try {
    const { date, from, to } = req.query as Record<string, string>
    let sql = 'SELECT ss.*, st.name as staff_name, st.role as staff_role, st.skills as staff_skills FROM shift_schedules ss JOIN staff st ON ss.staff_id = st.id WHERE 1=1'
    const params: any[] = []
    if (date) { sql += ' AND ss.date = ?'; params.push(date) }
    if (from) { sql += ' AND ss.date >= ?'; params.push(from) }
    if (to) { sql += ' AND ss.date <= ?'; params.push(to) }
    sql += ' ORDER BY ss.date, ss.shift'
    const rows = queryAll(sql, params)
    const data = rows.map((r: any) => ({ ...r, staffSkills: JSON.parse(r.staffSkills) }))
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/schedules', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      'INSERT INTO shift_schedules (id,date,shift,staff_id,station) VALUES (?,?,?,?,?)',
      [id, b.date, b.shift, b.staffId, b.station],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/schedules/auto-generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { startDate, days } = req.body
    const numDays = days || 7
    const start = new Date(startDate || new Date().toISOString().split('T')[0])

    const staffRows = queryAll('SELECT * FROM staff')
    const staff = staffRows.map((s: any) => ({ ...s, skills: JSON.parse(s.skills) }))

    const stations = ['中控室', '发电厂房', '闸门控制室', '船闸操作台', '水情值班室']
    const shifts: ('morning' | 'afternoon' | 'night')[] = ['morning', 'afternoon', 'night']
    const stationSkills: Record<string, string[]> = {
      '中控室': ['闸门操作', '监测巡查', '数据录入'],
      '发电厂房': ['机组操作', '电气检修', '继电保护'],
      '闸门控制室': ['闸门操作', '机械维修'],
      '船闸操作台': ['船闸操作', '航运管理'],
      '水情值班室': ['水文分析', '预报计算', '模型计算'],
    }

    const created: any[] = []
    const weekHours: Record<string, number> = {}

    for (let d = 0; d < numDays; d++) {
      const date = new Date(start)
      date.setDate(date.getDate() + d)
      const dateStr = date.toISOString().split('T')[0]

      for (const shift of shifts) {
        for (const station of stations) {
          const required = stationSkills[station] || []
          const candidates = staff.filter((s: any) => {
            const matchSkill = required.some((sk: string) => s.skills.includes(sk))
            const hoursOk = (weekHours[s.id] || 0) < s.maxHoursPerWeek
            const existing = queryOne(
              'SELECT id FROM shift_schedules WHERE date = ? AND shift = ? AND staff_id = ?',
              [dateStr, shift, s.id],
            )
            return matchSkill && hoursOk && !existing
          })
          if (candidates.length === 0) continue
          const picked = candidates[Math.floor(Math.random() * candidates.length)]
          const id = uuid()
          runSql(
            'INSERT INTO shift_schedules (id,date,shift,staff_id,station) VALUES (?,?,?,?,?)',
            [id, dateStr, shift, picked.id, station],
          )
          weekHours[picked.id] = (weekHours[picked.id] || 0) + 8
          created.push({ id, date: dateStr, shift, staffId: picked.id, staffName: picked.name, station })
        }
      }
    }

    saveDb()
    res.json({ success: true, data: { created, count: created.length } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/shift-swaps', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query as Record<string, string>
    let sql = `SELECT sw.*, s1.name as requester_name, s2.name as target_name
               FROM shift_swap_requests sw
               JOIN staff s1 ON sw.requester_id = s1.id
               JOIN staff s2 ON sw.target_id = s2.id WHERE 1=1`
    const params: any[] = []
    if (status) { sql += ' AND sw.status = ?'; params.push(status) }
    sql += ' ORDER BY sw.date DESC'
    const data = queryAll(sql, params)
    res.json({ success: true, data })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/shift-swaps', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    const id = uuid()
    runSql(
      'INSERT INTO shift_swap_requests (id,requester_id,target_id,date,shift,reason,status) VALUES (?,?,?,?,?,?,?)',
      [id, b.requesterId, b.targetId, b.date, b.shift, b.reason || '', 'pending'],
    )
    saveDb()
    res.json({ success: true, data: { id } })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/shift-swaps/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const b = req.body
    if (!['approved', 'rejected'].includes(b.status)) {
      res.status(400).json({ success: false, error: '状态必须为 approved 或 rejected' }); return
    }
    runSql('UPDATE shift_swap_requests SET status = ? WHERE id = ?', [b.status, req.params.id])
    if (b.status === 'approved') {
      const swap = queryOne('SELECT * FROM shift_swap_requests WHERE id = ?', [req.params.id])
      if (swap) {
        const reqSchedule = queryOne(
          'SELECT * FROM shift_schedules WHERE date = ? AND shift = ? AND staff_id = ?',
          [swap.date, swap.shift, swap.requesterId],
        )
        const tgtSchedule = queryOne(
          'SELECT * FROM shift_schedules WHERE date = ? AND shift = ? AND staff_id = ?',
          [swap.date, swap.shift, swap.targetId],
        )
        if (reqSchedule && tgtSchedule) {
          runSql('UPDATE shift_schedules SET staff_id = ? WHERE id = ?', [swap.targetId, reqSchedule.id])
          runSql('UPDATE shift_schedules SET staff_id = ? WHERE id = ?', [swap.requesterId, tgtSchedule.id])
        }
      }
    }
    saveDb()
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
