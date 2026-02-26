import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue } from 'firebase/database'; // Removed 'update' as it is no longer needed here
import { CheckCircle, Clock, AlertTriangle, Activity, MapPin } from 'lucide-react'; // Removed 'RefreshCcw'

const CollectionMonitor = () => {
  const [bins, setBins] = useState([]);

  useEffect(() => {
    const binsRef = ref(db, 'bins');
    const unsub = onValue(binsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const binsArray = Object.entries(data).map(([key, value]) => ({
          id: key,
          ...value
        }));
        setBins(binsArray);
      } else {
        setBins([]);
      }
    });

    return () => unsub();
  }, []);

  // --- TOXIN COLOR LOGIC (5 Stages) ---
  const getToxinColor = (level) => {
     if (!level) return '#10b981';
     if (level <= 50) return '#10b981'; // Green (Safe)
     if (level <= 100) return '#facc15'; // Yellow (Moderate)
     if (level <= 200) return '#f97316'; // Orange (Unhealthy)
     if (level <= 300) return '#ef4444'; // Red (Dangerous)
     return '#7e22ce'; // Purple (Critical)
  };

  return (
    <div style={{padding:'20px'}}>
      <h1>Live Collection Monitor</h1>
      
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(320px, 1fr))', gap:'20px', marginTop:'20px'}}>
        {bins.map(bin => {
           // Status Checks
           const orgStatus = bin.organic?.status || 'Pending';
           const nonOrgStatus = bin.nonOrganic?.status || 'Pending';
           
           // Determine Card Border Color
           const isDone = orgStatus === 'Collected' && nonOrgStatus === 'Collected';
           const isSkipped = orgStatus === 'Skipped' || nonOrgStatus === 'Skipped';
           const borderColor = isDone ? '#10b981' : (isSkipped ? '#ef4444' : '#f59e0b');
           
           // Toxin Data
           const toxinColor = getToxinColor(bin.gasLevel);

           return (
            <div key={bin.id} className="card" style={{
                borderLeft: `5px solid ${borderColor}`,
                background: 'white',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                padding: '20px',
                position:'relative', 
                overflow:'hidden'
            }}>
              
              {/* Header */}
              <div style={{display:'flex', justifyContent:'space-between', marginBottom:'15px', alignItems:'start'}}>
                <div>
                    <h3 style={{margin:0, fontSize:'18px', color:'#1e293b'}}>{bin.area}</h3>
                    <div style={{fontSize:'12px', color:'#94a3b8', display:'flex', alignItems:'center', gap:'4px', marginTop:'4px'}}>
                        <MapPin size={12}/> {bin.lat?.toFixed(4)}, {bin.lng?.toFixed(4)}
                    </div>
                </div>
                
                {/* Status Icon Only (Refresh Button Removed) */}
                <div>
                    {isDone ? <CheckCircle color="#10b981" size={32}/> : (isSkipped ? <AlertTriangle color="#ef4444" size={32}/> : <Clock color="#f59e0b" size={32}/>)}
                </div>
              </div>

              {/* Driver Badge */}
              <div style={{marginBottom:'15px'}}>
                 <span style={{
                    padding:'4px 10px', borderRadius:'12px', fontSize:'11px', fontWeight:'bold', textTransform:'uppercase',
                    background: bin.assignedTo === 'Unassigned' ? '#fee2e2' : '#eff6ff',
                    color: bin.assignedTo === 'Unassigned' ? '#b91c1c' : '#1d4ed8'
                 }}>
                    {bin.assignedTo === 'Unassigned' ? 'NO DRIVER ASSIGNED' : bin.assignedTo}
                 </span>
              </div>
              
              <div style={{fontSize:'13px', display:'flex', flexDirection:'column', gap:'10px'}}>
                 
                 {/* TOXIN LEVEL MONITOR (Just Value) */}
                 <div style={{background:'#f8fafc', padding:'10px', borderRadius:'8px', border:'1px solid #e2e8f0'}}>
                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:'6px', fontSize:'11px', fontWeight:'bold', color:'#64748b'}}>
                        <div style={{display:'flex', alignItems:'center', gap:'5px'}}>
                           <Activity size={12} color={toxinColor}/> TOXIN / GAS LEVEL
                        </div>
                        <div style={{textAlign:'right'}}>
                            <span style={{color: toxinColor, fontWeight:'bold'}}>{bin.gasLevel || 0} PPM</span>
                        </div>
                    </div>
                    <div style={{height:'8px', width:'100%', background:'#e2e8f0', borderRadius:'4px', overflow:'hidden'}}>
                       <div style={{
                          height:'100%', 
                          width:`${Math.min(bin.gasLevel || 0, 100)}%`, 
                          background: toxinColor,
                          transition: 'width 0.5s ease'
                       }}></div>
                    </div>
                 </div>

                 <hr style={{margin:'5px 0', border:'none', borderTop:'1px solid #f1f5f9'}}/>

                 {/* Organic Status */}
                 <div>
                     <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <span style={{color:'#64748b', fontWeight:500}}>Organic:</span>
                        <div style={{textAlign:'right'}}>
                            <span style={{fontWeight:'bold', color: orgStatus==='Collected'?'#10b981':(orgStatus==='Skipped'?'#ef4444':'#f59e0b')}}>
                            {orgStatus}
                            </span>
                            <span style={{fontSize:'11px', color:'#94a3b8', marginLeft:'5px'}}>({bin.organic?.fill || 0}%)</span>
                        </div>
                     </div>
                     {/* REASON (Only if Skipped) */}
                     {orgStatus === 'Skipped' && bin.organic?.reason && (
                        <div style={{marginTop:'5px', padding:'8px', background:'#fef2f2', border:'1px solid #fee2e2', color:'#b91c1c', borderRadius:'6px', fontSize:'12px', display:'flex', gap:'6px', alignItems:'start'}}>
                           <AlertTriangle size={14} style={{marginTop:'1px', flexShrink:0}}/>
                           <span>{bin.organic.reason}</span>
                        </div>
                     )}
                 </div>

                 {/* Non-Organic Status */}
                 <div>
                     <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <span style={{color:'#64748b', fontWeight:500}}>Non-Organic:</span>
                        <div style={{textAlign:'right'}}>
                            <span style={{fontWeight:'bold', color: nonOrgStatus==='Collected'?'#10b981':(nonOrgStatus==='Skipped'?'#ef4444':'#f59e0b')}}>
                            {nonOrgStatus}
                            </span>
                            <span style={{fontSize:'11px', color:'#94a3b8', marginLeft:'5px'}}>({bin.nonOrganic?.fill || 0}%)</span>
                        </div>
                     </div>
                     {/* REASON (Only if Skipped) */}
                     {nonOrgStatus === 'Skipped' && bin.nonOrganic?.reason && (
                        <div style={{marginTop:'5px', padding:'8px', background:'#fef2f2', border:'1px solid #fee2e2', color:'#b91c1c', borderRadius:'6px', fontSize:'12px', display:'flex', gap:'6px', alignItems:'start'}}>
                           <AlertTriangle size={14} style={{marginTop:'1px', flexShrink:0}}/>
                           <span>{bin.nonOrganic.reason}</span>
                        </div>
                     )}
                 </div>

              </div>
            </div>
           );
        })}

        {bins.length === 0 && (
            <div style={{gridColumn:'1/-1', textAlign:'center', padding:'40px', color:'#94a3b8', background:'#f8fafc', borderRadius:'12px', border:'2px dashed #e2e8f0'}}>
                <Activity size={40} style={{opacity:0.3, marginBottom:'10px'}}/>
                <p>No active bin units found in the system.</p>
            </div>
        )}
      </div>
    </div>
  );
};
export default CollectionMonitor;