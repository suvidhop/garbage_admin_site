import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue } from 'firebase/database'; // CHANGED: Realtime DB imports
import { useNavigate } from 'react-router-dom';
import { Users, Trash2, CheckCircle, AlertTriangle, TrendingUp, MapPin, Truck, Plus } from 'lucide-react';

// Reusable Stat Card Component
const StatCard = ({ title, value, subtext, icon: Icon, color, bg }) => (
  <div className="card" style={{display:'flex', flexDirection:'column', justifyContent:'space-between', height:'160px', margin:0}}>
    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
       <div style={{background: bg, padding:'16px', borderRadius:'16px', color: color}}>
          <Icon size={28} />
       </div>
    </div>
    <div>
       <div style={{fontSize:'36px', fontWeight:'800', color:'#1e293b', lineHeight:'1.2'}}>{value}</div>
       <div style={{fontSize:'15px', fontWeight:'600', color:'#64748b', marginTop:'4px'}}>{title}</div>
       <div style={{fontSize:'13px', color:'#94a3b8', marginTop:'4px'}}>{subtext}</div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ drivers: 0, bins: 0, collected: 0, pending: 0 });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    // 1. Listen to Drivers (Realtime DB)
    const driversRef = ref(db, 'drivers');
    const unsubDrivers = onValue(driversRef, (snapshot) => {
      const count = snapshot.exists() ? Object.keys(snapshot.val()).length : 0;
      setStats(prev => ({ ...prev, drivers: count }));
    });

    // 2. Listen to Bins (Realtime DB)
    const binsRef = ref(db, 'bins');
    const unsubBins = onValue(binsRef, (snapshot) => {
      const data = snapshot.val();
      
      // Convert Object to Array
      const binsData = data ? Object.entries(data).map(([key, value]) => ({ id: key, ...value })) : [];
      
      // Calculate Stats
      let collectedCount = 0;
      let pendingCount = 0;

      binsData.forEach(bin => {
        // A bin is "Collected" if BOTH parts are collected
        const organicStatus = bin.organic?.status || 'Pending';
        const nonOrganicStatus = bin.nonOrganic?.status || 'Pending';

        if (organicStatus === 'Collected' && nonOrganicStatus === 'Collected') {
          collectedCount++;
        } else {
          pendingCount++;
        }
      });

      setStats(prev => ({
        ...prev,
        bins: binsData.length,
        collected: collectedCount,
        pending: pendingCount
      }));

      // Update Activity Feed (Show top 5, reverse to show newest first if keys are time-ordered, or just slice)
      // RTDB keys are usually time-ordered if using push(), so reverse() helps show newest.
      setRecentActivity(binsData.reverse().slice(0, 5));
    });

    return () => {
      // Cleanup listeners (optional for onValue but good practice)
      unsubDrivers();
      unsubBins();
    };
  }, []);

  return (
    <div>
      <div style={{marginBottom:'40px'}}>
        <h1 style={{fontSize:'32px', color:'#0f172a'}}>Dashboard Overview</h1>
        <p>Real-time monitoring of your garbage collection fleet.</p>
      </div>

      {/* STATS GRID */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(280px, 1fr))', gap:'25px', marginBottom:'40px'}}>
        <StatCard 
            title="Total Drivers" 
            value={stats.drivers} 
            subtext="Registered active drivers"
            icon={Users} 
            color="#2563eb" bg="#eff6ff" 
        />
        <StatCard 
            title="Total Bins" 
            value={stats.bins} 
            subtext="Locations being monitored"
            icon={Trash2} 
            color="#10b981" bg="#f0fdf4" 
        />
        <StatCard 
            title="Fully Collected" 
            value={stats.collected} 
            subtext="Locations cleared today"
            icon={CheckCircle} 
            color="#f59e0b" bg="#fffbeb" 
        />
        <StatCard 
            title="Pending Actions" 
            value={stats.pending} 
            subtext="Bins needing attention"
            icon={AlertTriangle} 
            color="#ef4444" bg="#fef2f2" 
        />
      </div>

      <div style={{display:'grid', gridTemplateColumns:'2fr 1fr', gap:'30px'}}>
        
        {/* RECENT ACTIVITY TABLE */}
        <div className="card" style={{margin:0}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'25px'}}>
             <h2>Live Activity Feed</h2>
             <button className="btn" style={{background:'#f1f5f9', color:'#64748b', fontSize:'13px'}} onClick={() => navigate('/monitoring')}>View All</button>
          </div>
          
          <table>
            <thead>
              <tr><th>Location</th><th>Status</th><th>Driver</th><th>Priority</th></tr>
            </thead>
            <tbody>
              {recentActivity.map((bin) => {
                 const orgStatus = bin.organic?.status || 'Pending';
                 const nonOrgStatus = bin.nonOrganic?.status || 'Pending';
                 
                 const isDone = orgStatus === 'Collected' && nonOrgStatus === 'Collected';
                 const isPartial = orgStatus === 'Collected' || nonOrgStatus === 'Collected';
                 
                 return (
                  <tr key={bin.id}>
                    <td>
                      <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                         <div style={{background:'#f1f5f9', padding:'8px', borderRadius:'8px', color:'#64748b'}}><MapPin size={16}/></div>
                         <div>
                            <div style={{fontWeight:'600'}}>{bin.area || "Unnamed"}</div>
                            <div style={{fontSize:'12px', color:'#94a3b8'}}>{bin.address ? bin.address.substring(0, 20) + '...' : 'No address'}</div>
                         </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${isDone ? 'badge-green' : (isPartial ? 'badge-yellow' : 'badge-red')}`}>
                        {isDone ? 'Completed' : (isPartial ? 'In Progress' : 'Pending')}
                      </span>
                    </td>
                    <td style={{fontWeight:'500'}}>{bin.assignedTo || "Unassigned"}</td>
                    <td>
                       <span className={`badge ${bin.priority === 'High' || bin.priority === 'Critical' ? 'badge-red' : 'badge-blue'}`}>
                          {bin.priority || 'Low'}
                       </span>
                    </td>
                  </tr>
                 );
              })}
              {recentActivity.length === 0 && <tr><td colSpan="4" style={{textAlign:'center', padding:'30px', color:'#94a3b8'}}>No bins found in database.</td></tr>}
            </tbody>
          </table>
        </div>

        {/* QUICK ACTIONS SIDEBAR */}
        <div style={{display:'flex', flexDirection:'column', gap:'25px'}}>
           
           {/* System Health Card */}
           <div className="card" style={{background:'linear-gradient(135deg, #10b981 0%, #047857 100%)', color:'white', margin:0, border:'none'}}>
              <h2 style={{color:'white'}}>System Health</h2>
              <div style={{display:'flex', alignItems:'center', gap:'15px', marginTop:'20px'}}>
                 <div style={{background:'rgba(255,255,255,0.2)', padding:'10px', borderRadius:'50%'}}>
                    <TrendingUp size={24} color="white"/>
                 </div>
                 <div>
                    <div style={{fontSize:'24px', fontWeight:'bold'}}>
                       {stats.bins > 0 ? Math.round((stats.collected / stats.bins) * 100) : 0}%
                    </div>
                    <div style={{fontSize:'13px', opacity:0.8}}>Completion Rate</div>
                 </div>
              </div>
           </div>

           {/* Quick Action Buttons */}
           <div className="card" style={{margin:0}}>
              <h2>Quick Actions</h2>
              <div style={{display:'flex', flexDirection:'column', gap:'15px'}}>
                 <button className="btn" style={{background:'#f1f5f9', justifyContent:'flex-start', color:'#334155'}} onClick={() => navigate('/drivers')}>
                    <Plus size={18} style={{marginRight:'10px', color:'#10b981'}}/> Register New Driver
                 </button>
                 <button className="btn" style={{background:'#f1f5f9', justifyContent:'flex-start', color:'#334155'}} onClick={() => navigate('/bins')}>
                    <MapPin size={18} style={{marginRight:'10px', color:'#2563eb'}}/> Add Bin Location
                 </button>
                 <button className="btn" style={{background:'#f1f5f9', justifyContent:'flex-start', color:'#334155'}} onClick={() => navigate('/monitoring')}>
                    <Truck size={18} style={{marginRight:'10px', color:'#f59e0b'}}/> View Live Map
                 </button>
              </div>
           </div>

        </div>
      </div>
    </div>
  );
};
export default Dashboard;