import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if(email === 'admin@garbage.com' && password === 'admin123') {
      localStorage.setItem('adminAuth', 'true');
      navigate('/dashboard');
    } else {
      alert('Invalid Credentials (Try: admin@garbage.com / admin123)');
    }
  };

  return (
    <div style={{height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f0fdf4'}}>
      <div className="card" style={{width:'380px', padding:'40px', textAlign:'center'}}>
        
        <div style={{width:'70px', height:'70px', background:'#10b981', borderRadius:'20px', margin:'0 auto 20px', display:'flex', alignItems:'center', justifyContent:'center', transform:'rotate(-5deg)', boxShadow:'0 10px 20px rgba(16,185,129,0.3)'}}>
           <Truck size={36} color="white" strokeWidth={2.5} />
        </div>
        <h1 style={{color:'#065f46', fontSize:'24px', margin:'0 0 30px 0'}}>GarbageDriver Admin</h1>

        <form onSubmit={handleLogin}>
          <input className="input" type="email" placeholder="admin@garbage.com" value={email} onChange={e=>setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="admin123" value={password} onChange={e=>setPassword(e.target.value)} required />
          <button className="btn btn-primary" style={{width:'100%', justifyContent:'center', padding:'14px', marginTop:'10px'}}>Login to Dashboard</button>
        </form>
      </div>
    </div>
  );
};
export default Login;