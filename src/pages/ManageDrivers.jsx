import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue, push, update, remove, get } from 'firebase/database';
import { Plus, Edit2, Trash2, UserCheck, UserX } from 'lucide-react';

const ManageDrivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  
  // Form Data
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', vehicle: '', status: 'Active' });

  // 1. FETCH DRIVERS (Realtime Database Listener)
  useEffect(() => {
    const driversRef = ref(db, 'drivers');
    const unsub = onValue(driversRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert Object to Array
        const driverList = Object.entries(data).map(([key, value]) => ({
          docId: key, // The RTDB Key
          ...value
        }));
        setDrivers(driverList);
      } else {
        setDrivers([]);
      }
    });
    return () => unsub(); // Cleanup
  }, []);

  // 2. SAVE (ADD or UPDATE)
  const handleSave = async (e) => {
    e.preventDefault();
    try {
        if (formData.phone.length !== 10) {
            alert("Phone number must be exactly 10 digits.");
            return;
        }

        if (editingDriver) {
          // UPDATE EXISTING
          const driverRef = ref(db, `drivers/${editingDriver.docId}`);
          await update(driverRef, formData);
        } else {
          // ADD NEW (Manual Admin Add)
          const newDriverRef = push(ref(db, 'drivers'));
          await update(newDriverRef, { 
              ...formData, 
              joinedAt: Date.now(),
              // Generate fake RFID for manually added drivers
              id: `RFID-${Math.random().toString(36).substring(2, 6).toUpperCase()}` 
          });
        }
        closeModal();
    } catch (error) {
        alert("Error saving driver: " + error.message);
    }
  };

  // 3. DELETE (Updated for Permanent Deletion)
  const handleDelete = async (driver) => {
    const confirmMsg = `PERMANENT DELETE WARNING:\n\nThis will delete the driver "${driver.email}" from:\n1. The Database\n2. The Login System (Auth)\n\nThis action cannot be undone. Are you sure?`;
    
    if(window.confirm(confirmMsg)) {
      try {
        await remove(ref(db, `drivers/${driver.docId}`));
        alert("Driver deleted from Database. Auth removal will trigger automatically.");
      } catch (error) {
        alert("Error deleting: " + error.message);
      }
    }
  };

  // 4. TOGGLE STATUS (With Automatic Unassign Logic)
  const toggleStatus = async (driver) => {
    const newStatus = driver.status === 'Active' ? 'Inactive' : 'Active';
    
    try {
        // A. Update the Driver's Status first
        await update(ref(db, `drivers/${driver.docId}`), { status: newStatus });

        // B. IF status changed to INACTIVE -> Unassign all their bins
        if (newStatus === 'Inactive') {
            const binsRef = ref(db, 'bins');
            const snapshot = await get(binsRef); // Fetch all bins once
            
            if (snapshot.exists()) {
                const updates = {};
                const allBins = snapshot.val();
                let count = 0;

                // Loop through all bins to find ones assigned to this driver
                Object.keys(allBins).forEach((binKey) => {
                    if (allBins[binKey].assignedTo === driver.name) {
                        // Queue update to reset assignment
                        updates[`/bins/${binKey}/assignedTo`] = "Unassigned";
                        count++;
                    }
                });

                // Apply updates if any matches found
                if (Object.keys(updates).length > 0) {
                    await update(ref(db), updates);
                    console.log(`System: Unassigned ${count} bins from ${driver.name} because they became Inactive.`);
                }
            }
        }
    } catch (error) {
        console.error("Error updating status:", error);
        alert("Error updating status: " + error.message);
    }
  };

  const openEdit = (driver) => {
    setEditingDriver(driver);
    setFormData(driver);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingDriver(null);
    setFormData({ name: '', email: '', phone: '', vehicle: '', status: 'Active' });
  };

  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
        <h1>Manage Drivers</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{width:'auto', padding:'10px 20px'}}><Plus size={18}/> Add Driver</button>
      </div>

      <div className="card">
        <table style={{width:'100%', borderCollapse:'collapse'}}>
          <thead>
             <tr style={{textAlign:'left', borderBottom:'1px solid #e2e8f0'}}>
                <th style={{padding:'15px'}}>Name / RFID</th>
                <th style={{padding:'15px'}}>Contact</th>
                <th style={{padding:'15px'}}>Vehicle</th>
                <th style={{padding:'15px'}}>Status</th>
                <th style={{padding:'15px'}}>Actions</th>
             </tr>
          </thead>
          <tbody>
            {drivers.map(driver => (
              <tr key={driver.docId} style={{borderBottom:'1px solid #f1f5f9'}}>
                <td style={{padding:'15px'}}>
                    <div style={{fontWeight:'bold'}}>{driver.name}</div>
                    <div style={{fontSize:'12px', color:'#64748b', fontFamily:'monospace'}}>
                        ID: {driver.id || "No RFID"}
                    </div>
                </td>
                <td style={{padding:'15px'}}>
                    <div>{driver.email}</div>
                    <div style={{fontSize:'12px', color:'#64748b'}}>{driver.phone}</div>
                </td>
                <td style={{padding:'15px'}}>{driver.vehicle || "Unassigned"}</td>
                <td style={{padding:'15px'}}>
                    <span className={`badge ${driver.status === 'Active' ? 'badge-green' : 'badge-red'}`}>
                        {driver.status}
                    </span>
                </td>
                <td style={{padding:'15px'}}>
                  <div style={{display:'flex', gap:'10px'}}>
                    <button className="btn btn-icon" style={{background:'#f3f4f6'}} onClick={() => openEdit(driver)}><Edit2 size={16}/></button>
                    
                    {/* TOGGLE STATUS BUTTON */}
                    <button 
                       className="btn btn-icon" 
                       style={{background: driver.status==='Active' ? '#fee2e2' : '#dcfce7', color: driver.status==='Active' ? '#ef4444' : '#16a34a'}} 
                       onClick={() => toggleStatus(driver)}
                       title={driver.status === 'Active' ? "Deactivate Account (Unassigns Jobs)" : "Activate Account"}
                    >
                       {driver.status === 'Active' ? <UserX size={16}/> : <UserCheck size={16}/>}
                    </button>

                    <button className="btn btn-icon" style={{background:'#fee2e2', color:'#ef4444'}} onClick={() => handleDelete(driver)}><Trash2 size={16}/></button>
                  </div>
                </td>
              </tr>
            ))}
            {drivers.length === 0 && <tr><td colSpan="5" style={{textAlign:'center', padding:'20px'}}>No drivers found.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal" style={{width:'500px', maxWidth:'95%', padding:'30px'}}>
            <h2 style={{marginTop:0, marginBottom:'20px'}}>{editingDriver ? 'Edit Driver' : 'Add New Driver'}</h2>
            <form onSubmit={handleSave}>
              <div style={{marginBottom:'15px'}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Full Name</label>
                  <input className="input" placeholder="e.g. John Doe" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
              </div>
              <div style={{marginBottom:'15px'}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Email</label>
                  <input className="input" placeholder="driver@example.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
              </div>
              
              {/* PHONE INPUT: RESTRICT TO 10 DIGITS */}
              <div style={{marginBottom:'15px'}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Phone</label>
                  <input 
                    className="input" 
                    type="text"
                    maxLength="10"
                    placeholder="Phone Number (10 Digits)" 
                    value={formData.phone} 
                    onChange={e => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setFormData({...formData, phone: val});
                    }} 
                    required 
                  />
              </div>

              <div style={{marginBottom:'15px'}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Assigned Vehicle</label>
                  <input className="input" placeholder="e.g. Truck-04" value={formData.vehicle} onChange={e => setFormData({...formData, vehicle: e.target.value})} required />
              </div>
              <div style={{marginBottom:'20px'}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#666'}}>Account Status</label>
                  <select className="input" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
              </div>

              <div style={{display:'flex', gap:'10px'}}>
                <button type="button" className="btn-secondary" style={{flex:1}} onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" style={{flex:1}}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ManageDrivers;