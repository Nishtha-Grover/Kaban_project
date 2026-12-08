import { Navigate, Route, Routes } from 'react-router-dom';
import { WorkspaceShell } from './components/layout/WorkspaceShell.jsx';
import Activity from './pages/Activity.jsx';
import Board from './pages/Board.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Graph from './pages/Graph.jsx';
import Kit from './pages/Kit.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Signup from './pages/Signup.jsx';
import Studio from './pages/Studio.jsx';
import TaskModal from './pages/TaskModal.jsx';
import { GuestRoute } from './routes/GuestRoute.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      {import.meta.env.DEV && <Route path="/kit" element={<Kit />} />}
      <Route path="/" element={<Landing />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/welcome" element={<Onboarding />} />
        <Route path="/workspace" element={<WorkspaceShell />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="board" element={<Board />}>
            <Route path="tasks/:taskId" element={<TaskModal />} />
          </Route>
          <Route path="graph" element={<Graph />} />
          <Route path="activity" element={<Activity />} />
          <Route path="studio" element={<Studio />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
