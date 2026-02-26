import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom'; // <--- This was missing
import { LayoutDashboard, Users, Trash2, Activity, LogOut, Truck, Mail } from 'lucide-react';

const Sidebar = () => {
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.removeItem('adminAuth');
    navigate('/');
  };

  // Styling for navigation items
  const navItem = ({ isActive }) => ({
    display: 'flex', 
    alignItems: 'center', 
    gap: '12px', 
    padding: '12px 16px', 
    borderRadius: '10px', 
    textDecoration: 'none', 
    color: isActive ? '#10b981' : '#64748b',
    background: isActive ? '#ecfdf5' : 'transparent', 
    fontWeight: isActive ? 600 : 500, 
    marginBottom: '8px',
    transition: 'all 0.2s'
  });

  return (
    <div className="sidebar">
      {/* BRANDING HEADER */}
      <div style={{display:'flex', alignItems:'center', gap:'12px', marginBottom:'40px', padding:'0 10px'}}>
        <div style={{width:'40px', height:'40px', background:'#10b981', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', color:'white', transform:'rotate(-5deg)', boxShadow:'0 4px 10px rgba(16,185,129,0.2)'}}>
          <Truck size={24} strokeWidth={2.5}/>
        </div>
        <div>
          <h2 style={{fontSize:'18px', margin:0, color:'#0f172a'}}>Garbage<span style={{fontWeight:'300'}}>Driver</span></h2>
          <span style={{fontSize:'10px', color:'#10b981', fontWeight:'bold', letterSpacing:'1px', textTransform:'uppercase'}}>Admin Panel</span>
        </div>
      </div>

      {/* NAVIGATION MENU */}
      <nav style={{display:'flex', flexDirection:'column', gap:'5px'}}>
        <NavLink to="/dashboard" style={navItem}>
          <LayoutDashboard size={20}/> Dashboard
        </NavLink>
        
        <NavLink to="/drivers" style={navItem}>
          <Users size={20}/> Manage Drivers
        </NavLink>
        
        <NavLink to="/bins" style={navItem}>
          <Trash2 size={20}/> Manage Bins
        </NavLink>
        
        <NavLink to="/monitoring" style={navItem}>
          <Activity size={20}/> Collection Monitor
        </NavLink>

        <NavLink to="/reports" style={navItem}>
          <Mail size={20}/> Reports & Inbox
        </NavLink>
      </nav>

      {/* LOGOUT BUTTON */}
      <button onClick={handleLogout} style={{
          ...navItem({isActive:false}), 
          marginTop:'auto', 
          border:'none', 
          width:'100%', 
          cursor:'pointer', 
          color:'#ef4444',
          background:'#fef2f2'
      }}>
        <LogOut size={20}/> Logout
      </button>
    </div>
  );
};

export default Sidebar;