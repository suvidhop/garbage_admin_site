import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
// Realtime Database Imports
import { ref, onValue, push, update, remove } from 'firebase/database';
import { Plus, Edit2, Trash2, Bell, AlertCircle, Activity, RefreshCcw } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
import 'leaflet/dist/leaflet.css';
import 'leaflet-geosearch/dist/geosearch.css';

// Fix Leaflet Icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// --- COMPONENT: Search Bar for Map ---
const SearchField = () => {
  const map = useMap();
  useEffect(() => {
    const provider = new OpenStreetMapProvider();
    const searchControl = new GeoSearchControl({
      provider,
      style: 'bar',
      showMarker: false,
      retainZoomLevel: false,
      animateZoom: true,
      autoClose: true,
      searchLabel: 'Search location...',
    });

    map.addControl(searchControl);
    return () => map.removeControl(searchControl);
  }, [map]);
  return null;
};

// --- COMPONENT: Click Map to Set Marker ---
const LocationMarker = ({ position, setPosition }) => {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });
  return position ? <Marker position={position} /> : null;
};

const ManageBins = () => {
  // Data States
  const [bins, setBins] = useState([]);
  const [drivers, setDrivers] = useState([]);
  
  // Modals & State
  const [showModal, setShowModal] = useState(false);
  const [editingBin, setEditingBin] = useState(null);
  
  // Map State
  const [mapCenter] = useState({ lat: 10.0487, lng: 76.3216 }); 
  const [selectedPos, setSelectedPos] = useState(null);

  // Form State
  const [formData, setFormData] = useState({ 
    area: '', address: '', assignedTo: 'Unassigned', priority: 'Low', gasLevel: 0,
    organic: { fill: 0, status: 'Pending', reason: '' },
    nonOrganic: { fill: 0, status: 'Pending', reason: '' }
  });

  // 1. REAL-TIME LISTENERS
  useEffect(() => {
    // Sync Bins
    const binsRef = ref(db, 'bins');
    const unsubBins = onValue(binsRef, (snapshot) => {
      const data = snapshot.val();
      setBins(data ? Object.entries(data).map(([key, value]) => ({ id: key, ...value })) : []);
    });
    
    // Sync Drivers
    const driversRef = ref(db, 'drivers');
    const unsubDrivers = onValue(driversRef, (snapshot) => {
      const data = snapshot.val();
      setDrivers(data ? Object.entries(data).map(([key, value]) => ({ id: key, ...value })) : []);
    });

    return () => { unsubBins(); unsubDrivers(); }
  }, []);

  // 2. REFRESH BIN LOGIC (UPDATED)
  // Only resets Assignment and Status. Keeps Fill Level intact.
  const handleRefreshBin = async (binId) => {
      if(window.confirm("Refresh this bin? This will mark it as Uncollected and Unassigned (Fill levels will stay).")) {
          try {
              // Deep path updates to modify specific fields without touching others
              await update(ref(db, `bins/${binId}`), {
                  assignedTo: 'Unassigned',
                  "organic/status": 'Pending',
                  "nonOrganic/status": 'Pending'
              });
          } catch (error) {
              alert("Error refreshing bin: " + error.message);
          }
      }
  };

  // 3. SAVE BIN
  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedPos) {
      alert("Please click on the map to set a location!");
      return;
    }

    const payload = {
       ...formData,
       lat: selectedPos.lat,
       lng: selectedPos.lng,
       gasLevel: parseInt(formData.gasLevel) || 0,
       organic: { 
           ...formData.organic, 
           fill: parseInt(formData.organic.fill)
       },
       nonOrganic: { 
           ...formData.nonOrganic, 
           fill: parseInt(formData.nonOrganic.fill) 
       }
    };

    try {
      if (editingBin) {
        await update(ref(db, `bins/${editingBin.id}`), payload);
      } else {
        await push(ref(db, 'bins'), payload);
      }
      closeModal();
    } catch (error) {
      alert("Error saving bin: " + error.message);
    }
  };

  // 4. DELETE BIN
  const handleDelete = async (id) => {
    if(window.confirm("Delete this bin location?")) {
      await remove(ref(db, `bins/${id}`));
    }
  };

  // 5. SEND NOTIFICATION
  const sendNotification = async (bin) => {
    if(bin.assignedTo === 'Unassigned') {
        alert("Please assign a driver first!");
        return;
    }
    const driver = drivers.find(d => d.name === bin.assignedTo);
    if (!driver || !driver.email) {
        alert("Driver details not found. Please wait for sync.");
        return;
    }
    const message = prompt(`Send alert to ${bin.assignedTo}:`, "High priority pickup required immediately.");
    if(message) {
        try {
            await push(ref(db, 'notifications'), {
                driverEmail: driver.email,
                message: message,
                timestamp: Date.now(),
                read: false
            });
            alert(`Alert sent to ${bin.assignedTo}!`);
        } catch (error) {
            alert("Failed to send alert.");
        }
    }
  };

  const openEdit = (bin) => {
    setEditingBin(bin);
    setFormData({
        area: bin.area,
        address: bin.address || '',
        assignedTo: bin.assignedTo,
        priority: bin.priority || 'Low',
        gasLevel: bin.gasLevel || 0,
        organic: bin.organic || { fill: 0, status: 'Pending', reason: '' },
        nonOrganic: bin.nonOrganic || { fill: 0, status: 'Pending', reason: '' }
    });
    setSelectedPos({ lat: bin.lat, lng: bin.lng });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBin(null);
    setFormData({ area: '', address:'', assignedTo: 'Unassigned', priority: 'Low', gasLevel: 0, organic: { fill: 0, status: 'Pending', reason: '' }, nonOrganic: { fill: 0, status: 'Pending', reason: '' } });
    setSelectedPos(null);
  };

  // --- 5-STAGE COLOR LOGIC ---
  const getToxinColor = (level) => {
    if (!level) return '#10b981';
    if (level <= 50) return '#10b981'; // Green
    if (level <= 100) return '#facc15'; // Yellow
    if (level <= 200) return '#f97316'; // Orange
    if (level <= 300) return '#ef4444'; // Red
    return '#7e22ce'; // Purple
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
        <h1>Collection Monitor</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18}/> Add Bin Location</button>
      </div>

      <div className="card" style={{overflowX:'auto'}}>
        <table style={{width:'100%', borderCollapse:'collapse', minWidth:'900px'}}>
          <thead>
            <tr style={{textAlign:'left', borderBottom:'2px solid #f1f5f9', color:'#64748b'}}>
                <th style={{padding:'15px'}}>Location</th>
                <th style={{padding:'15px'}}>Fill Levels</th>
                <th style={{padding:'15px'}}>Toxin Level (Live)</th>
                <th style={{padding:'15px'}}>Driver</th>
                <th style={{padding:'15px'}}>Status & Issues</th>
                <th style={{padding:'15px'}}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bins.map(bin => {
              const toxinColor = getToxinColor(bin.gasLevel);
              
              return (
              <tr key={bin.id} style={{borderBottom:'1px solid #f8fafc'}}>
                <td style={{padding:'15px'}}>
                    <div style={{fontWeight:'bold', color:'#1e293b'}}>{bin.area || "Unnamed Area"}</div>
                    <div style={{fontSize:'12px', color:'#94a3b8'}}>{bin.lat.toFixed(4)}, {bin.lng.toFixed(4)}</div>
                    <div style={{fontSize:'12px', color:'#64748b'}}>{bin.priority} Priority</div>
                </td>
                
                <td style={{padding:'15px'}}>
                  <div style={{marginBottom:'5px'}}>
                      <span className="badge badge-green" style={{width:'60px', display:'inline-block'}}>Org: {bin.organic?.fill || 0}%</span>
                  </div>
                  <div>
                      <span className="badge badge-red" style={{width:'60px', display:'inline-block'}}>Non: {bin.nonOrganic?.fill || 0}%</span>
                  </div>
                </td>
                
                {/* TOXIN LEVEL (Bar + Value Only) */}
                <td style={{padding:'15px'}}>
                    <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                        <Activity size={16} color={toxinColor}/>
                        <div style={{height:'6px', width:'50px', background:'#e2e8f0', borderRadius:'3px', overflow:'hidden'}}>
                            <div style={{
                                height:'100%', 
                                width:`${Math.min((bin.gasLevel || 0) / 5, 100)}%`, // Adjusted visual scale (0-500)
                                background: toxinColor,
                                transition: 'width 0.5s ease'
                            }}></div>
                        </div>
                        <div style={{fontSize:'12px', fontWeight:'bold', color: toxinColor}}>
                            {bin.gasLevel || 0} PPM
                        </div>
                    </div>
                </td>

                <td style={{padding:'15px'}}>
                    <span style={{
                        padding:'4px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'bold',
                        background: bin.assignedTo === 'Unassigned' ? '#fee2e2' : '#eff6ff',
                        color: bin.assignedTo === 'Unassigned' ? '#b91c1c' : '#1d4ed8'
                    }}>
                        {bin.assignedTo}
                    </span>
                </td>

                <td style={{padding:'15px', verticalAlign:'top'}}>
                    <div style={{fontSize:'13px'}}>
                        <div style={{marginBottom:'6px'}}>
                             <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                                <div style={{width:'8px', height:'8px', borderRadius:'50%', background: bin.organic?.status==='Collected'?'#16a34a':(bin.organic?.status==='Skipped'?'#ef4444':'#f59e0b')}}></div>
                                <span>Org: <b>{bin.organic?.status}</b></span>
                             </div>
                             {bin.organic?.status === 'Skipped' && bin.organic?.reason && (
                                 <div style={{fontSize:'11px', color:'#b91c1c', background:'#fef2f2', padding:'4px 8px', borderRadius:'4px', marginTop:'2px', display:'flex', alignItems:'center', gap:'4px'}}>
                                      <AlertCircle size={12}/> {bin.organic.reason}
                                 </div>
                             )}
                        </div>

                        <div>
                             <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                                <div style={{width:'8px', height:'8px', borderRadius:'50%', background: bin.nonOrganic?.status==='Collected'?'#16a34a':(bin.nonOrganic?.status==='Skipped'?'#ef4444':'#f59e0b')}}></div>
                                <span>Non: <b>{bin.nonOrganic?.status}</b></span>
                             </div>
                             {bin.nonOrganic?.status === 'Skipped' && bin.nonOrganic?.reason && (
                                 <div style={{fontSize:'11px', color:'#b91c1c', background:'#fef2f2', padding:'4px 8px', borderRadius:'4px', marginTop:'2px', display:'flex', alignItems:'center', gap:'4px'}}>
                                      <AlertCircle size={12}/> {bin.nonOrganic.reason}
                                 </div>
                             )}
                        </div>
                    </div>
                </td>

                <td style={{padding:'15px'}}>
                    <div style={{display:'flex', gap:'8px'}}>
                      {/* REFRESH BUTTON */}
                      <button className="btn btn-icon" style={{background:'#fef9c3', color:'#ca8a04'}} title="Refresh Status" onClick={() => handleRefreshBin(bin.id)}><RefreshCcw size={16}/></button>

                      <button className="btn btn-icon" style={{background:'#f3f4f6'}} title="Edit" onClick={() => openEdit(bin)}><Edit2 size={16}/></button>
                      <button className="btn btn-icon" style={{background:'#e0f2fe', color:'#0284c7'}} title="Notify Driver" onClick={() => sendNotification(bin)}><Bell size={16}/></button>
                      <button className="btn btn-icon" style={{background:'#fee2e2', color:'#ef4444'}} title="Delete" onClick={() => handleDelete(bin.id)}><Trash2 size={16}/></button>
                    </div>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal" style={{width:'900px', maxWidth:'95%', display:'flex', gap:'20px', padding:'30px'}}>
            
            {/* LEFT: FORM */}
            <div style={{flex:1, overflowY:'auto', maxHeight:'80vh'}}>
              <h2 style={{marginTop:0, marginBottom:'20px'}}>{editingBin ? 'Edit Bin' : 'Add New Bin'}</h2>
              <form onSubmit={handleSave}>
                <div style={{marginBottom:'15px'}}>
                    <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Area Name</label>
                    <input className="input" placeholder="e.g. Central Park" value={formData.area} onChange={e => setFormData({...formData, area: e.target.value})} />
                </div>
                
                <div style={{marginBottom:'15px'}}>
                    <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Address</label>
                    <input className="input" placeholder="Description" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                </div>

                <div style={{display:'flex', gap:'10px', marginBottom:'15px'}}>
                    <div style={{flex:1}}>
                        <label style={{fontSize:'12px', fontWeight:'bold', color:'#16a34a'}}>Organic Fill %</label>
                        <input type="number" className="input" min="0" max="100" value={formData.organic.fill} onChange={e => setFormData({...formData, organic: {...formData.organic, fill: e.target.value}})} />
                    </div>
                    <div style={{flex:1}}>
                        <label style={{fontSize:'12px', fontWeight:'bold', color:'#dc2626'}}>Non-Organic Fill %</label>
                        <input type="number" className="input" min="0" max="100" value={formData.nonOrganic.fill} onChange={e => setFormData({...formData, nonOrganic: {...formData.nonOrganic, fill: e.target.value}})} />
                    </div>
                </div>
                
                {/* TOXIN INPUT (Clean: No limits, No Helper Text) */}
                <div style={{marginBottom:'15px'}}>
                    <label style={{fontSize:'12px', fontWeight:'bold', color:'#f59e0b'}}>Toxin Level (PPM)</label>
                    <input type="number" className="input" min="0" value={formData.gasLevel} onChange={e => setFormData({...formData, gasLevel: e.target.value})} />
                </div>

                <div style={{display:'flex', gap:'10px', marginBottom:'15px'}}>
                    <div style={{flex:1}}>
                        <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Priority</label>
                        <select className="input" value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}>
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                        </select>
                    </div>
                    <div style={{flex:1}}>
                        <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Assign Driver</label>
                        <select className="input" value={formData.assignedTo} onChange={e => setFormData({...formData, assignedTo: e.target.value})}>
                            <option value="Unassigned">Unassigned</option>
                            {drivers.map(d => <option key={d.id} value={d.name}>{d.name} ({d.email})</option>)}
                        </select>
                    </div>
                </div>

                <div style={{background:'#f0fdf4', padding:'10px', borderRadius:'8px', fontSize:'12px', color:'#166534', marginBottom:'20px'}}>
                   <strong>Selected Location:</strong> {selectedPos ? `${selectedPos.lat.toFixed(5)}, ${selectedPos.lng.toFixed(5)}` : 'Click on map to select'}
                </div>

                <div style={{display:'flex', gap:'10px'}}>
                   <button type="button" className="btn" style={{flex:1, background:'#f3f4f6'}} onClick={closeModal}>Cancel</button>
                   <button type="submit" className="btn btn-primary" style={{flex:1}}>Save Changes</button>
                </div>
              </form>
            </div>

            {/* RIGHT: MAP WITH SEARCH */}
            <div style={{flex:1.2, borderRadius:'12px', overflow:'hidden', border:'1px solid #e5e7eb', height:'500px', position:'relative'}}>
               <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={13} style={{height:'100%', width:'100%'}}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <SearchField />
                  <LocationMarker position={selectedPos} setPosition={setSelectedPos} />
               </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ManageBins;