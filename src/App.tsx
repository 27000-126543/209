import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import ReservoirConfig from '@/pages/ReservoirConfig';
import StationManagement from '@/pages/StationManagement';
import EquipmentManagement from '@/pages/EquipmentManagement';
import DispatchGenerate from '@/pages/DispatchGenerate';
import DispatchCompare from '@/pages/DispatchCompare';
import DispatchApproval from '@/pages/DispatchApproval';
import TaskCenter from '@/pages/TaskCenter';
import MonitoringDashboard from '@/pages/MonitoringDashboard';
import AlarmCenter from '@/pages/AlarmCenter';
import WorkOrders from '@/pages/WorkOrders';
import SpareParts from '@/pages/SpareParts';
import StaffSchedule from '@/pages/StaffSchedule';
import StatisticsReport from '@/pages/StatisticsReport';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/basic-info/reservoir" element={<ReservoirConfig />} />
          <Route path="/basic-info/stations" element={<StationManagement />} />
          <Route path="/basic-info/equipment" element={<EquipmentManagement />} />
          <Route path="/dispatch/generate" element={<DispatchGenerate />} />
          <Route path="/dispatch/compare" element={<DispatchCompare />} />
          <Route path="/dispatch/approval" element={<DispatchApproval />} />
          <Route path="/tasks" element={<TaskCenter />} />
          <Route path="/monitoring" element={<MonitoringDashboard />} />
          <Route path="/alarms" element={<AlarmCenter />} />
          <Route path="/maintenance/workorders" element={<WorkOrders />} />
          <Route path="/maintenance/spareparts" element={<SpareParts />} />
          <Route path="/schedule" element={<StaffSchedule />} />
          <Route path="/statistics" element={<StatisticsReport />} />
        </Route>
      </Routes>
    </Router>
  );
}
