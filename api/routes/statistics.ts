import { Router, type Request, type Response } from 'express'
import { queryAll } from '../database.js'
import PDFDocument from 'pdfkit'
import fs from 'fs'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query as Record<string, string>
    const now = new Date()
    const fromDate = from || new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const toDate = to || now.toISOString()

    const monitoring = queryAll(
      `SELECT m.*, s.type as station_type FROM monitoring_data m JOIN stations s ON m.station_id = s.id WHERE m.timestamp >= ? AND m.timestamp <= ?`,
      [fromDate, toDate],
    )

    const hydroData = monitoring.filter((m: any) => m.stationType === 'hydrological')
    const rainData = monitoring.filter((m: any) => m.stationType === 'rainfall')

    const avgWaterLevel = hydroData.length > 0
      ? Math.round(hydroData.reduce((s: number, m: any) => s + (m.waterLevel || 0), 0) / hydroData.length * 100) / 100
      : 0
    const avgFlowRate = hydroData.length > 0
      ? Math.round(hydroData.reduce((s: number, m: any) => s + (m.flowRate || 0), 0) / hydroData.length)
      : 0
    const totalRainfall = rainData.reduce((s: number, m: any) => s + (m.rainfall || 0), 0)
    const totalPower = Math.round(hydroData.reduce((s: number, m: any) => s + (m.generatorOutput || 0), 0) * 0.25)

    const workOrders = queryAll(
      `SELECT * FROM work_orders WHERE created_at >= ? AND created_at <= ?`,
      [fromDate, toDate],
    )
    const completedOrders = workOrders.filter((w: any) => w.status === 'completed').length
    const totalOrders = workOrders.length

    const alarms = queryAll(
      `SELECT * FROM alarms WHERE created_at >= ? AND created_at <= ?`,
      [fromDate, toDate],
    )
    const alarmByLevel = { yellow: 0, orange: 0, red: 0 }
    for (const a of alarms) { if (alarmByLevel[a.level as keyof typeof alarmByLevel] !== undefined) alarmByLevel[a.level]++ }

    const equipment = queryAll('SELECT * FROM equipment')
    const runningEquip = equipment.filter((e: any) => e.status === 'running').length
    const totalEquip = equipment.length

    res.json({
      success: true,
      data: {
        period: { from: fromDate, to: toDate },
        waterLevel: { average: avgWaterLevel, unit: 'm' },
        flowRate: { average: avgFlowRate, unit: 'm³/s' },
        rainfall: { total: Math.round(totalRainfall * 10) / 10, unit: 'mm' },
        powerGeneration: { total: totalPower, unit: 'MWh' },
        workOrders: { total: totalOrders, completed: completedOrders, completionRate: totalOrders > 0 ? Math.round(completedOrders / totalOrders * 100) : 0 },
        alarms: { total: alarms.length, byLevel: alarmByLevel },
        equipment: { total: totalEquip, running: runningEquip, availability: totalEquip > 0 ? Math.round(runningEquip / totalEquip * 100) : 0 },
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/monthly-report', async (req: Request, res: Response): Promise<void> => {
  try {
    const year = parseInt(req.query.year as string) || new Date().getFullYear()
    const month = parseInt(req.query.month as string) || new Date().getMonth() + 1
    const fromDate = new Date(year, month - 1, 1).toISOString()
    const toDate = new Date(year, month, 0, 23, 59, 59).toISOString()

    const monitoring = queryAll(
      `SELECT m.*, s.type as station_type, s.name as station_name FROM monitoring_data m JOIN stations s ON m.station_id = s.id WHERE m.timestamp >= ? AND m.timestamp <= ?`,
      [fromDate, toDate],
    )
    const hydroData = monitoring.filter((m: any) => m.stationType === 'hydrological')
    const rainData = monitoring.filter((m: any) => m.stationType === 'rainfall')

    const avgWl = hydroData.length > 0
      ? Math.round(hydroData.reduce((s: number, m: any) => s + (m.waterLevel || 0), 0) / hydroData.length * 100) / 100
      : 0
    const avgFr = hydroData.length > 0
      ? Math.round(hydroData.reduce((s: number, m: any) => s + (m.flowRate || 0), 0) / hydroData.length)
      : 0
    const totalPower = Math.round(hydroData.reduce((s: number, m: any) => s + (m.generatorOutput || 0), 0) * 0.25)
    const totalRain = Math.round(rainData.reduce((s: number, m: any) => s + (m.rainfall || 0), 0) * 10) / 10

    const workOrders = queryAll(`SELECT * FROM work_orders WHERE created_at >= ? AND created_at <= ?`, [fromDate, toDate])
    const alarms = queryAll(`SELECT * FROM alarms WHERE created_at >= ? AND created_at <= ?`, [fromDate, toDate])

    const doc = new PDFDocument({ size: 'A4', margin: 50 })
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))

    const fontPath = 'C:\\Windows\\Fonts\\msyh.ttc'
    let useChinese = false
    if (fs.existsSync(fontPath)) {
      doc.registerFont('Chinese', fontPath)
      doc.font('Chinese')
      useChinese = true
    }

    const t = (cn: string, en: string) => useChinese ? cn : en

    doc.fontSize(22).text(t(`${year}年${month}月 水利枢纽运行月报`, `Water Hub Monthly Report - ${year}/${month}`), { align: 'center' })
    doc.moveDown()
    doc.fontSize(12).text(t(`报告期间: ${year}年${month}月1日 - ${year}年${month}月${new Date(year, month, 0).getDate()}日`, `Period: ${year}-${month}-01 to ${year}-${month}-${new Date(year, month, 0).getDate()}`))
    doc.moveDown(2)

    doc.fontSize(16).text(t('一、水文监测概况', '1. Hydrological Monitoring'))
    doc.moveDown(0.5)
    doc.fontSize(11)
      .text(t(`  平均水位: ${avgWl} m`, `  Avg Water Level: ${avgWl} m`))
      .text(t(`  平均流量: ${avgFr} m³/s`, `  Avg Flow Rate: ${avgFr} m3/s`))
      .text(t(`  累计降雨量: ${totalRain} mm`, `  Total Rainfall: ${totalRain} mm`))
    doc.moveDown()

    doc.fontSize(16).text(t('二、发电运行统计', '2. Power Generation'))
    doc.moveDown(0.5)
    doc.fontSize(11)
      .text(t(`  月度发电量: ${totalPower} MWh`, `  Monthly Power: ${totalPower} MWh`))
    doc.moveDown()

    doc.fontSize(16).text(t('三、设备维保统计', '3. Equipment Maintenance'))
    doc.moveDown(0.5)
    doc.fontSize(11)
      .text(t(`  工单总数: ${workOrders.length}`, `  Total Work Orders: ${workOrders.length}`))
      .text(t(`  已完成: ${workOrders.filter((w: any) => w.status === 'completed').length}`, `  Completed: ${workOrders.filter((w: any) => w.status === 'completed').length}`))
    doc.moveDown()

    doc.fontSize(16).text(t('四、报警统计', '4. Alarm Statistics'))
    doc.moveDown(0.5)
    doc.fontSize(11)
      .text(t(`  报警总数: ${alarms.length}`, `  Total Alarms: ${alarms.length}`))
      .text(t(`  黄色预警: ${alarms.filter((a: any) => a.level === 'yellow').length}`, `  Yellow: ${alarms.filter((a: any) => a.level === 'yellow').length}`))
      .text(t(`  橙色警报: ${alarms.filter((a: any) => a.level === 'orange').length}`, `  Orange: ${alarms.filter((a: any) => a.level === 'orange').length}`))
      .text(t(`  红色紧急: ${alarms.filter((a: any) => a.level === 'red').length}`, `  Red: ${alarms.filter((a: any) => a.level === 'red').length}`))

    doc.end()

    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks)
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename=report-${year}${String(month).padStart(2, '0')}.pdf`)
      res.send(pdfBuffer)
    })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
