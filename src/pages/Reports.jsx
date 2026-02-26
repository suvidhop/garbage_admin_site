import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue, update, remove } from 'firebase/database'; // Added remove
import { AlertTriangle, Check, Trash2, CheckCircle, FileText } from 'lucide-react';

const Reports = () => {
  const [reports, setReports] = useState([]);

  useEffect(() => {
    // 1. LISTEN TO REPORTS
    const reportsRef = ref(db, 'reports');
    
    const unsub = onValue(reportsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const reportList = Object.entries(data).map(([key, value]) => ({
          id: key,
          ...value
        }));

        // Sort by timestamp (Newest first)
        reportList.sort((a, b) => b.timestamp - a.timestamp);
        setReports(reportList);
      } else {
        setReports([]);
      }
    });

    return () => unsub();
  }, []);

  const markAsRead = async (id) => {
    await update(ref(db, `reports/${id}`), { read: true });
  };

  // 2. DELETE SINGLE REPORT
  const deleteReport = async (id) => {
    if(window.confirm("Delete this report permanently?")) {
        await remove(ref(db, `reports/${id}`));
    }
  };

  // 3. CLEAR ALL HISTORY
  const clearAllReports = async () => {
    if(window.confirm("WARNING: This will delete ALL reports and history logs. This cannot be undone. Continue?")) {
        await remove(ref(db, 'reports'));
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return 'Just now';
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div style={{padding:'20px'}}>
      <div className="flex-between" style={{marginBottom:'20px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <div>
            <h1>Inbox & Reports</h1>
            <p style={{color:'#64748b'}}>Issues reported by drivers and skipped collection reasons.</p>
          </div>
          {reports.length > 0 && (
             <button onClick={clearAllReports} className="btn-danger" style={{padding:'10px 20px', display:'flex', gap:'8px', alignItems:'center', background:'#fee2e2', color:'#ef4444', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'bold'}}>
                 <Trash2 size={16} /> Clear All History
             </button>
          )}
      </div>

      <div style={{display:'flex', flexDirection:'column', gap:'15px', marginTop:'20px'}}>
        {reports.length === 0 ? (
           <div className="card" style={{textAlign:'center', padding:'50px', color:'#94a3b8', background:'white', borderRadius:'12px', boxShadow:'0 2px 5px rgba(0,0,0,0.05)'}}>
               <CheckCircle size={48} style={{opacity:0.2, marginBottom:'10px'}}/>
               <h3>All caught up!</h3>
               <p>No pending reports or issues.</p>
           </div>
        ) : (
           reports.map(report => (
             <div key={report.id} className="card" style={{
                margin:0, 
                padding:'20px',
                borderRadius:'12px',
                boxShadow:'0 2px 5px rgba(0,0,0,0.05)',
                borderLeft: report.read ? '5px solid #cbd5e1' : report.type === 'Skipped Collection' ? '5px solid #ef4444' : '5px solid #f59e0b',
                background: report.read ? '#f8fafc' : 'white',
                opacity: report.read ? 0.8 : 1
             }}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                   <div style={{display:'flex', gap:'15px', alignItems:'center'}}>
                      <div style={{background: report.type==='Skipped Collection' ? '#fee2e2' : '#eff6ff', padding:'10px', borderRadius:'10px'}}>
                         {report.type === 'Skipped Collection' ? <AlertTriangle size={24} color="#ef4444"/> : <FileText size={24} color="#3b82f6"/>}
                      </div>
                      <div>
                         <h3 style={{margin:0, fontSize:'16px', color:'#1e293b'}}>{report.type}</h3>
                         <div style={{fontSize:'13px', color:'#64748b'}}>From: <span style={{fontWeight:500}}>{report.driverEmail}</span></div>
                         <div style={{fontSize:'13px', color:'#94a3b8'}}>Location: {report.binArea}</div>
                      </div>
                   </div>
                   
                   <div style={{textAlign:'right', display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'10px'}}>
                      <div style={{fontSize:'12px', color:'#94a3b8'}}>
                         {formatTime(report.timestamp)}
                      </div>
                      
                      <div style={{display:'flex', gap:'10px'}}>
                          {!report.read && (
                             <button onClick={() => markAsRead(report.id)} style={{padding:'6px 12px', fontSize:'12px', background:'#ecfdf5', color:'#059669', border:'none', borderRadius:'6px', cursor:'pointer', display:'flex', alignItems:'center'}}>
                                <Check size={14} style={{marginRight:'5px'}}/> Mark Read
                             </button>
                          )}
                          <button onClick={() => deleteReport(report.id)} style={{background:'transparent', border:'none', cursor:'pointer', color:'#ef4444', padding:'5px'}}>
                              <Trash2 size={18}/>
                          </button>
                      </div>
                   </div>
                </div>
                
                <div style={{marginTop:'15px', padding:'15px', background: report.type==='Skipped Collection' ? '#fef2f2' : '#f1f5f9', borderRadius:'8px', color:'#334155', fontStyle:'italic'}}>
                   "{report.message}"
                </div>
             </div>
           ))
        )}
      </div>
    </div>
  );
};
export default Reports;