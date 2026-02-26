import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ManageDrivers from './pages/ManageDrivers';
import ManageBins from './pages/ManageBins';
import CollectionMonitor from './pages/CollectionMonitor';
import Reports from './pages/Reports'; // NEW PAGE
import Sidebar from './components/Sidebar';

const Layout = ({ children }) => (
  <div className="admin-layout">
    <Sidebar />
    <div className="main-content">{children}</div>
  </div>
);

const PrivateRoute = ({ children }) => {
  const isAuth = localStorage.getItem('adminAuth');
  return isAuth ? <Layout>{children}</Layout> : <Navigate to="/" />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/drivers" element={<PrivateRoute><ManageDrivers /></PrivateRoute>} />
        <Route path="/bins" element={<PrivateRoute><ManageBins /></PrivateRoute>} />
        <Route path="/monitoring" element={<PrivateRoute><CollectionMonitor /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
      </Routes>
    </Router>
  );
}
export default App;