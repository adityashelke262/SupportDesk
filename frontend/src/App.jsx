import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import NotFound from './pages/NotFound.jsx';
import SystemStatus from './pages/SystemStatus.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<SystemStatus />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
