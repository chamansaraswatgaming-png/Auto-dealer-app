import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, CarFront,
  CheckCircle2, ChevronDown, CircleGauge, Clock3, Fuel, LayoutDashboard,
  LogOut, Plus, RefreshCw, Settings2, ShieldCheck, Wrench, X,
} from 'lucide-react';
import { api } from './api';

const emptyVehicle = { make: '', model: '', registration_number: '', manufacturing_year: '' };
const emptyBooking = { vehicle_id: '', service_type: 'General Service', scheduled_date: '', notes: '' };
const statusLabel = (value) => ({ in_progress: 'In progress', pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' }[value] || value);
const dateLabel = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const result = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      onAuth(result);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="auth-page">
      <div className="auth-art">
        <div className="auth-brand"><span className="brand-mark"><CarFront size={22}/></span><span>AutoDesk</span></div>
        <div className="auth-copy"><span className="eyebrow">DEALER OPERATIONS, SIMPLIFIED</span><h1>Every vehicle.<br/><em>Every service.</em><br/>One workspace.</h1><p>Keep your vehicles, service bookings and maintenance history organised in one clear dashboard.</p></div>
        <div className="auth-art-footer"><span><ShieldCheck size={15}/> Secure account access</span><span>Built for better service operations</span></div>
      </div>
      <div className="auth-panel">
        <div className="auth-mobile-brand"><span className="brand-mark"><CarFront size={20}/></span> AutoDesk</div>
        <div className="auth-box">
          <div className="auth-heading"><span className="eyebrow">WELCOME TO AUTODESK</span><h2>{mode === 'login' ? 'Good to see you.' : 'Create your account.'}</h2><p>{mode === 'login' ? 'Sign in to manage your dealer workspace.' : 'Get started with your vehicle service workspace.'}</p></div>
          <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button><button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); }}>Create account</button></div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && <label>Full name<input autoComplete="name" placeholder="e.g. Chaman Saraswat" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required minLength="2"/></label>}
            <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required/></label>
            <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength="8"/></label>
            {error && <div className="alert error">{error}</div>}
            <button className="btn primary full" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to workspace' : 'Create account'} <ArrowUpRight size={17}/></button>
          </form>
          <p className="auth-footnote">Email and password only. No OTP or email verification.</p>
        </div>
        <div className="auth-copyright">AUTODESK MANAGEMENT SYSTEM <span>•</span> INTERNSHIP PROJECT</div>
      </div>
    </main>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal"><div className="modal-head"><div><span className="eyebrow">WORKSPACE</span><h3>{title}</h3><p>{subtitle}</p></div><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={19}/></button></div>{children}</section></div>;
}

function App() {
  const [session, setSession] = useState(() => ({ token: localStorage.getItem('autodesk_token'), user: null }));
  const [authChecked, setAuthChecked] = useState(false);
  const [section, setSection] = useState('overview');
  const [data, setData] = useState({ summary: {}, vehicles: [], bookings: [], history: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState('');
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle);
  const [bookingForm, setBookingForm] = useState(emptyBooking);
  const [saving, setSaving] = useState(false);

  const token = session.token;
  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError('');
    try {
      const [dashboard, vehicles, bookings, history] = await Promise.all([
        api('/dashboard', { token }), api('/vehicles', { token }), api('/bookings', { token }), api('/history', { token }),
      ]);
      setData({ summary: dashboard.summary, vehicles: vehicles.vehicles, bookings: bookings.bookings, history: history.history });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) { setAuthChecked(true); return; }
      try {
        const result = await api('/auth/me', { token });
        if (active) setSession(current => ({ ...current, user: result.user }));
      } catch (_err) { localStorage.removeItem('autodesk_token'); if (active) setSession({ token: null, user: null }); }
      finally { if (active) setAuthChecked(true); }
    }
    verify();
    return () => { active = false; };
  }, [token]);

  useEffect(() => { if (token && session.user) loadData(); }, [token, session.user, loadData]);

  const onAuth = (result) => {
    localStorage.setItem('autodesk_token', result.token);
    setSession({ token: result.token, user: result.user });
  };
  const logout = () => { localStorage.removeItem('autodesk_token'); setSession({ token: null, user: null }); setData({ summary: {}, vehicles: [], bookings: [], history: [] }); };
  const flash = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 3200); };

  const saveVehicle = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      await api('/vehicles', { token, method: 'POST', body: JSON.stringify({ ...vehicleForm, manufacturing_year: vehicleForm.manufacturing_year || null }) });
      setVehicleForm(emptyVehicle); setModal(''); await loadData(); flash('Vehicle added successfully.');
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  const saveBooking = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      await api('/bookings', { token, method: 'POST', body: JSON.stringify(bookingForm) });
      setBookingForm(emptyBooking); setModal(''); await loadData(); flash('Service booking created.');
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  const changeStatus = async (id, status) => {
    try { await api(`/bookings/${id}`, { token, method: 'PATCH', body: JSON.stringify({ status }) }); await loadData(); flash(status === 'completed' ? 'Booking completed and added to service history.' : 'Booking status updated.'); }
    catch (err) { setError(err.message); }
  };
  const deleteVehicle = async (id) => {
    if (!window.confirm('Delete this vehicle and its related bookings?')) return;
    try { await api(`/vehicles/${id}`, { token, method: 'DELETE' }); await loadData(); flash('Vehicle deleted.'); }
    catch (err) { setError(err.message); }
  };
  const deleteBooking = async (id) => {
    if (!window.confirm('Delete this service booking?')) return;
    try { await api(`/bookings/${id}`, { token, method: 'DELETE' }); await loadData(); flash('Booking deleted.'); }
    catch (err) { setError(err.message); }
  };

  const upcoming = useMemo(() => data.bookings.filter(b => !['completed', 'cancelled'].includes(b.status)).slice(0, 5), [data.bookings]);
  if (!authChecked) return <div className="loading-screen"><div className="spinner"/><span>Checking your workspace…</span></div>;
  if (!token || !session.user) return <AuthScreen onAuth={onAuth}/>;

  const title = ({ overview: 'Overview', vehicles: 'My vehicles', bookings: 'Service bookings', history: 'Service history' })[section];
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'vehicles', label: 'Vehicles', icon: CarFront },
    { id: 'bookings', label: 'Service bookings', icon: CalendarDays },
    { id: 'history', label: 'Service history', icon: Activity },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark"><CarFront size={21}/></span><span>AutoDesk<small>DEALER WORKSPACE</small></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${section === item.id ? 'selected' : ''}`} onClick={() => { setSection(item.id); setError(''); }}><Icon size={18}/><span>{item.label}</span>{item.id === 'bookings' && data.summary.pending_bookings > 0 && <b>{data.summary.pending_bookings}</b>}</button>; })}</nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleGauge size={17}/></div><strong>Keep things moving.</strong><p>Stay on top of every vehicle and service commitment.</p></div><button className="profile-row" onClick={logout}><span className="avatar">{session.user.name?.[0]?.toUpperCase() || 'U'}</span><span className="profile-name"><strong>{session.user.name}</strong><small>{session.user.email}</small></span><LogOut size={17}/></button></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div><div className="top-actions"><span className="system-status"><i/> System operational</span><button className="icon-btn notification" aria-label="Notifications"><Bell size={18}/></button><button className="user-menu" onClick={logout}><span className="avatar small">{session.user.name?.[0]?.toUpperCase() || 'U'}</span><ChevronDown size={14}/></button></div></header>
        <div className="content-wrap">
          <div className="page-heading"><div><span className="eyebrow">YOUR SERVICE CONTROL CENTRE</span><h1>{section === 'overview' ? `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${session.user.name.split(' ')[0]}.` : title}</h1><p>{section === 'overview' ? 'Here is what is happening across your vehicle service workspace.' : ({ vehicles: 'Manage the vehicles registered in your workspace.', bookings: 'Track, update and manage service appointments.', history: 'A record of services completed for your vehicles.' })[section]}</p></div><div className="heading-actions"><button className="btn secondary" onClick={loadData}><RefreshCw size={16}/> Refresh</button><button className="btn primary" onClick={() => setModal(section === 'bookings' ? 'booking' : 'vehicle')}><Plus size={17}/>{section === 'bookings' ? 'New booking' : 'Add vehicle'}</button></div></div>
          {error && <div className="alert error page-alert">{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
          {notice && <div className="alert success page-alert"><CheckCircle2 size={16}/>{notice}</div>}
          {loading && <div className="loading-inline"><span className="spinner small-spin"/> Updating workspace data…</div>}

          {section === 'overview' && <>
            <div className="stats-grid">
              <StatCard label="Total vehicles" value={data.summary.total_vehicles ?? 0} note="Registered in your workspace" icon={CarFront} tone="blue"/>
              <StatCard label="Total bookings" value={data.summary.total_bookings ?? 0} note="All service appointments" icon={CalendarDays} tone="violet"/>
              <StatCard label="Pending services" value={data.summary.pending_bookings ?? 0} note="Waiting for attention" icon={Clock3} tone="amber"/>
              <StatCard label="Completed services" value={data.summary.completed_bookings ?? 0} note="Successfully completed" icon={CheckCircle2} tone="green"/>
            </div>
            <div className="overview-grid"><section className="panel bookings-panel"><div className="panel-heading"><div><span className="eyebrow">SCHEDULE</span><h3>Upcoming service bookings</h3></div><button className="text-btn" onClick={() => setSection('bookings')}>View all <ArrowUpRight size={15}/></button></div>{upcoming.length ? <BookingTable bookings={upcoming} onStatus={changeStatus} onDelete={deleteBooking} compact/> : <EmptyState icon={CalendarDays} title="No upcoming bookings" text="Your next service appointment will appear here." action="Create a booking" onClick={() => setModal('booking')}/>}</section><section className="panel quick-panel"><div className="panel-heading"><div><span className="eyebrow">QUICK ACTIONS</span><h3>Get things done</h3></div></div><button className="quick-action" onClick={() => setModal('vehicle')}><span className="quick-icon blue"><CarFront size={19}/></span><span><strong>Add a vehicle</strong><small>Register a vehicle in your workspace</small></span><ArrowUpRight size={17}/></button><button className="quick-action" onClick={() => setModal('booking')}><span className="quick-icon violet"><CalendarDays size={19}/></span><span><strong>Book a service</strong><small>Schedule a vehicle service</small></span><ArrowUpRight size={17}/></button><div className="tip-card"><Fuel size={18}/><div><strong>Stay service-ready</strong><p>Keep vehicle details updated to make booking and tracking easier.</p></div></div></section></div>
            <section className="panel vehicle-preview"><div className="panel-heading"><div><span className="eyebrow">YOUR GARAGE</span><h3>Recently added vehicles</h3></div><button className="text-btn" onClick={() => setSection('vehicles')}>View garage <ArrowUpRight size={15}/></button></div>{data.vehicles.length ? <div className="vehicle-grid">{data.vehicles.slice(0, 3).map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} onDelete={deleteVehicle}/>)}</div> : <EmptyState icon={CarFront} title="Your garage is empty" text="Add your first vehicle to start managing service bookings." action="Add a vehicle" onClick={() => setModal('vehicle')}/>}</section>
          </>}

          {section === 'vehicles' && <section className="panel page-panel"><div className="panel-heading"><div><span className="eyebrow">GARAGE MANAGEMENT</span><h3>Registered vehicles <span className="count-pill">{data.vehicles.length}</span></h3></div><button className="btn primary" onClick={() => setModal('vehicle')}><Plus size={16}/> Add vehicle</button></div>{data.vehicles.length ? <div className="vehicle-grid full-grid">{data.vehicles.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} onDelete={deleteVehicle}/>)}</div> : <EmptyState icon={CarFront} title="No vehicles added yet" text="Add a vehicle to start creating service bookings." action="Add your first vehicle" onClick={() => setModal('vehicle')}/>}</section>}

          {section === 'bookings' && <section className="panel page-panel"><div className="panel-heading"><div><span className="eyebrow">SERVICE MANAGEMENT</span><h3>All service bookings <span className="count-pill">{data.bookings.length}</span></h3></div><button className="btn primary" onClick={() => setModal('booking')}><Plus size={16}/> New booking</button></div>{data.bookings.length ? <BookingTable bookings={data.bookings} onStatus={changeStatus} onDelete={deleteBooking}/> : <EmptyState icon={CalendarDays} title="No service bookings" text="Create a booking for one of your registered vehicles." action="Create a booking" onClick={() => setModal('booking')}/>}</section>}

          {section === 'history' && <section className="panel page-panel"><div className="panel-heading"><div><span className="eyebrow">MAINTENANCE RECORDS</span><h3>Completed service history <span className="count-pill">{data.history.length}</span></h3></div></div>{data.history.length ? <div className="history-list">{data.history.map(item => <div className="history-item" key={item.id}><div className="history-icon"><Wrench size={18}/></div><div className="history-main"><strong>{item.service_type}</strong><span>{item.make} {item.model} · {item.registration_number}</span><small>{item.notes || 'Service marked as completed'}</small></div><div className="history-date"><strong>{new Date(item.serviced_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong><span><CheckCircle2 size={13}/> Completed</span></div></div>)}</div> : <EmptyState icon={Wrench} title="No service history yet" text="When you mark a booking as completed, it will appear here automatically."/>}</section>}
          <footer className="main-footer"><span>© {new Date().getFullYear()} AutoDesk Management System</span><span><ShieldCheck size={14}/> Secure workspace <i/> Internship project</span></footer>
        </div>
      </main>

      {modal === 'vehicle' && <Modal title="Add a vehicle" subtitle="Enter the basic details for this vehicle." onClose={() => setModal('')}><form className="modal-form" onSubmit={saveVehicle}><div className="form-row"><label>Make<input placeholder="e.g. Hyundai" value={vehicleForm.make} onChange={e => setVehicleForm({ ...vehicleForm, make: e.target.value })} required/></label><label>Model<input placeholder="e.g. Creta" value={vehicleForm.model} onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })} required/></label></div><label>Registration number<input placeholder="e.g. UP 80 AB 1234" value={vehicleForm.registration_number} onChange={e => setVehicleForm({ ...vehicleForm, registration_number: e.target.value })} required/></label><label>Manufacturing year <span className="optional">Optional</span><input type="number" min="1950" max="2100" placeholder="e.g. 2023" value={vehicleForm.manufacturing_year} onChange={e => setVehicleForm({ ...vehicleForm, manufacturing_year: e.target.value })}/></label><div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setModal('')}>Cancel</button><button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save vehicle'}</button></div></form></Modal>}
      {modal === 'booking' && <Modal title="Create service booking" subtitle="Choose a vehicle and schedule its service." onClose={() => setModal('')}><form className="modal-form" onSubmit={saveBooking}><label>Select vehicle<select value={bookingForm.vehicle_id} onChange={e => setBookingForm({ ...bookingForm, vehicle_id: e.target.value })} required><option value="">Choose a vehicle</option>{data.vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} — {v.registration_number}</option>)}</select></label>{!data.vehicles.length && <div className="alert info">Add a vehicle before creating a service booking.</div>}<label>Service type<select value={bookingForm.service_type} onChange={e => setBookingForm({ ...bookingForm, service_type: e.target.value })}><option>General Service</option><option>Oil Change</option><option>Brake Inspection</option><option>Engine Diagnostics</option><option>Tyre & Alignment</option><option>AC Service</option><option>Other Repair</option></select></label><label>Scheduled date<input type="date" min={new Date().toISOString().slice(0, 10)} value={bookingForm.scheduled_date} onChange={e => setBookingForm({ ...bookingForm, scheduled_date: e.target.value })} required/></label><label>Notes <span className="optional">Optional</span><textarea rows="3" placeholder="Describe any issue or service request…" value={bookingForm.notes} onChange={e => setBookingForm({ ...bookingForm, notes: e.target.value })}/></label><div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setModal('')}>Cancel</button><button className="btn primary" disabled={saving || !data.vehicles.length}>{saving ? 'Creating…' : 'Create booking'}</button></div></form></Modal>}
    </div>
  );
}

function StatCard({ label, value, note, icon: Icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note"><span className="trend"><ArrowUpRight size={13}/></span>{note}</div></div>;
}

function VehicleCard({ vehicle, onDelete }) {
  return <article className="vehicle-card"><div className="vehicle-card-top"><span className="vehicle-symbol"><CarFront size={21}/></span><button className="delete-link" onClick={() => onDelete(vehicle.id)}>Remove</button></div><div className="vehicle-title">{vehicle.make} {vehicle.model}</div><div className="plate-number">{vehicle.registration_number}</div><div className="vehicle-meta"><span>{vehicle.manufacturing_year || 'Year not set'}</span><span><i/> Registered vehicle</span></div></article>;
}

function BookingTable({ bookings, onStatus, onDelete, compact = false }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>VEHICLE</th><th>SERVICE</th><th>DATE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{bookings.map(b => <tr key={b.id}><td><div className="table-vehicle"><span className="mini-car"><CarFront size={15}/></span><span><strong>{b.make} {b.model}</strong><small>{b.registration_number}</small></span></div></td><td>{b.service_type}</td><td>{dateLabel(b.scheduled_date)}</td><td><span className={`status ${b.status}`}><i/>{statusLabel(b.status)}</span></td><td><div className="table-actions"><select aria-label="Update booking status" value={b.status} onChange={e => onStatus(b.id, e.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>{!compact && <button className="delete-link" onClick={() => onDelete(b.id)}>Delete</button>}</div></td></tr>)}</tbody></table></div>;
}

function EmptyState({ icon: Icon, title, text, action, onClick }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={23}/></span><strong>{title}</strong><p>{text}</p>{action && <button className="btn secondary" onClick={onClick}><Plus size={15}/>{action}</button>}</div>;
}

export default App;
