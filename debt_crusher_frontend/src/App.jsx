import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Compare from './pages/Compare';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Simulator from './pages/Simulator';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="compare" element={<Compare />} />
              <Route path="profile" element={<Profile />} />
              <Route path="simulator" element={<Simulator />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
