import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Mic } from 'lucide-react';
import authService from '../services/authService';
import appointmentService from '../services/appointmentService';
import adminService from '../services/adminService';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import './Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  
  const [hideModalOpen, setHideModalOpen] = useState(false);
  const [appointmentToHide, setAppointmentToHide] = useState(null);
  const [hideAllModalOpen, setHideAllModalOpen] = useState(false);
  
  const [toastMessage, setToastMessage] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return navigate('/login');
    setUser(currentUser);

    const fetchData = async () => {
      try {
        if (currentUser.role === 'ADMIN') {
          const stats = await adminService.getStats();
          setAdminStats(stats);
        } else {
          const data = await appointmentService.getMyAppointments();
          setAppointments(data);
        }
      } catch (err) {
        console.error('Error al cargar datos del dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  const translateStatus = (status) => {
    switch(status) {
      case 'PENDING': return 'Pendiente';
      case 'COMPLETED': return 'Completada';
      case 'CANCELLED': return 'Cancelada';
      default: return status;
    }
  };

  const handleCancelAppointment = async () => {
    if (!appointmentToCancel) return;
    try {
      await appointmentService.updateStatus(appointmentToCancel.id, 'CANCELLED');
      setToastMessage({ type: 'success', text: 'Cita cancelada correctamente.' });
      setAppointments(appointments.map(a => a.id === appointmentToCancel.id ? { ...a, status: 'CANCELLED' } : a));
    } catch (err) {
      setToastMessage({ type: 'error', text: 'No se pudo cancelar la cita. Intenta nuevamente.' });
    } finally {
      setCancelModalOpen(false);
      setAppointmentToCancel(null);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const handleHideAppointment = async () => {
    if (!appointmentToHide) return;
    try {
      await appointmentService.hideAppointment(appointmentToHide.id);
      setToastMessage({ type: 'success', text: 'Cita quitada del historial.' });
      setAppointments(appointments.filter(a => a.id !== appointmentToHide.id));
    } catch (err) {
      setToastMessage({ type: 'error', text: 'No se pudo quitar la cita del historial.' });
    } finally {
      setHideModalOpen(false);
      setAppointmentToHide(null);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const handleHideAllCancelled = async () => {
    try {
      await appointmentService.hideAllCancelled();
      setToastMessage({ type: 'success', text: 'Citas canceladas quitadas del historial.' });
      setAppointments(appointments.filter(a => a.status !== 'CANCELLED'));
    } catch (err) {
      setToastMessage({ type: 'error', text: 'No se pudieron quitar las citas.' });
    } finally {
      setHideAllModalOpen(false);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  if (loading) return <div className="flex-center" style={{height: '100vh'}}>Cargando...</div>;

  return (
    <div className="dashboard-container">
      <Sidebar user={user} activePath="/dashboard" />
      
      <main className="main-content">
        <Header user={user} />

        <section className="content-area">
          <div className="welcome-banner animate-fade">
            <h1>Bienvenido, {user?.profile?.firstName || 'Usuario'}</h1>
            <p>Gestiona tu salud y tus citas de forma sencilla y segura.</p>
          </div>

          <div className="status-grid animate-fade">
            {/* Tarjeta de Próxima Cita (Pacientes y Doctores) */}
            {user?.role !== 'ADMIN' && (
              <div className="status-card">
                <h3>{user?.role === 'PATIENT' ? 'Próxima Cita' : 'Siguiente Paciente'}</h3>
                {appointments.length > 0 ? (
                  <>
                    <p className="card-value">
                      {new Date(appointments[0].date).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}
                    </p>
                    <span className="card-desc">
                      {user?.role === 'PATIENT'
                        ? `Dr. ${appointments[0].doctor?.firstName} ${appointments[0].doctor?.lastName}`
                        : `${appointments[0].patient?.firstName} ${appointments[0].patient?.lastName}`
                      }
                    </span>
                  </>
                ) : <p className="card-value">Sin citas pendientes</p>}
              </div>
            )}

            {/* Estadísticas para Administrador */}
            {user?.role === 'ADMIN' && adminStats && (
              <>
                <div className="status-card highlight-admin">
                  <h3>Total Pacientes</h3>
                  <p className="card-value">{adminStats.totalPatients}</p>
                </div>
                <div className="status-card">
                  <h3>Médicos Activos</h3>
                  <p className="card-value">{adminStats.totalDoctors}</p>
                </div>
                <div className="status-card" onClick={() => navigate('/admin/appointments')} style={{cursor: 'pointer'}}>
                  <h3>Citas Totales</h3>
                  <p className="card-value">{adminStats.totalAppointments}</p>
                </div>
              </>
            )}

            {/* Acciones Rápidas */}
            <div className="status-card highlight">
              <h3>Acciones Rápidas</h3>
              {user?.role === 'PATIENT' && (
                <button className="btn-primary" onClick={() => navigate('/booking')} style={{width: '100%', marginTop: '10px'}}>
                  <Calendar size={18} style={{marginRight: '8px'}} /> Agendar Cita
                </button>
              )}
              {user?.role === 'DOCTOR' && (
                <button className="btn-primary" onClick={() => navigate('/doctor-console')} style={{width: '100%', marginTop: '10px'}}>
                  <Mic size={18} style={{marginRight: '8px'}} /> Grabar Nota
                </button>
              )}
              {user?.role === 'ADMIN' && (
                <>
                  <button className="btn-primary" onClick={() => navigate('/users')} style={{width: '100%', marginTop: '10px'}}>
                    Gestionar Usuarios
                  </button>
                  <button className="btn-primary" onClick={() => navigate('/admin/appointments')} style={{width: '100%', marginTop: '10px', background: 'var(--secondary)'}}>
                    Ver Citas Globales
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Listado de Citas según Rol */}
          {user?.role !== 'ADMIN' && (
            <div className="agenda-section animate-fade">
              <div className="section-header">
                <h2>{user?.role === 'PATIENT' ? 'Mis Próximas Citas' : 'Agenda del Día'}</h2>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  {user?.role === 'PATIENT' && appointments.some(a => a.status === 'CANCELLED') && (
                    <button className="btn-action secondary" onClick={() => setHideAllModalOpen(true)}>
                      Limpiar citas canceladas
                    </button>
                  )}
                  <span className="badge">{appointments.length} Citas</span>
                </div>
              </div>

              <div className="agenda-table-container">
                <table className="agenda-table">
                  <thead>
                    <tr>
                      <th>Fecha/Hora</th>
                      <th>{user?.role === 'PATIENT' ? 'Especialista' : 'Paciente'}</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => (
                      <tr key={apt.id}>
                        <td className="time-cell">
                          {new Date(apt.date).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}
                        </td>
                        <td className="patient-cell">
                          {user?.role === 'PATIENT' 
                            ? `Dr. ${apt.doctor?.firstName} ${apt.doctor?.lastName}`
                            : `${apt.patient?.firstName} ${apt.patient?.lastName}`}
                        </td>
                        <td><span className={`status-pill ${apt.status.toLowerCase()}`}>{translateStatus(apt.status)}</span></td>
                        <td>
                          {user?.role === 'PATIENT' ? (
                            <>
                              {apt.status === 'PENDING' && (
                                <div style={{display: 'flex', gap: '8px'}}>
                                  <button className="btn-action secondary" onClick={() => navigate('/triage', { state: { appointmentId: apt.id } })}>Evaluación</button>
                                  <button className="btn-action" style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5' }} onClick={() => { setAppointmentToCancel(apt); setCancelModalOpen(true); }}>Cancelar cita</button>
                                </div>
                              )}
                              {(apt.status === 'CANCELLED' || apt.status === 'COMPLETED') && (
                                <button className="btn-action secondary" onClick={() => { setAppointmentToHide(apt); setHideModalOpen(true); }}>
                                  Quitar del historial
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              {apt.status === 'PENDING' && (
                                <button className="btn-action" onClick={() => navigate('/doctor-console', { state: { appointmentId: apt.id, patient: apt.patient } })}>Atender</button>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Modal Confirmación Cancelar */}
      {cancelModalOpen && (
        <div className="modal-overlay" onClick={() => setCancelModalOpen(false)}>
          <div className="modal-content animate-fade-down" onClick={e => e.stopPropagation()}>
            <h3 style={{fontSize: '20px', color: '#1E293B', marginBottom: '8px'}}>¿Cancelar cita?</h3>
            <p style={{color: '#64748B', marginBottom: '24px', lineHeight: '1.5'}}>¿Estás seguro de que quieres cancelar esta cita? Esta acción no se puede deshacer y el horario quedará disponible para otros pacientes.</p>
            <div style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
              <button className="btn-action secondary" style={{padding: '10px 20px', fontSize: '15px'}} onClick={() => setCancelModalOpen(false)}>No, volver</button>
              <button className="btn-action" style={{background: '#EF4444', color: 'white', border: 'none', padding: '10px 20px', fontSize: '15px'}} onClick={handleCancelAppointment}>Sí, cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ocultar Una Cita */}
      {hideModalOpen && (
        <div className="modal-overlay" onClick={() => setHideModalOpen(false)}>
          <div className="modal-content animate-fade-down" onClick={e => e.stopPropagation()}>
            <h3 style={{fontSize: '20px', color: '#1E293B', marginBottom: '8px'}}>Quitar cita del historial</h3>
            <p style={{color: '#64748B', marginBottom: '24px', lineHeight: '1.5'}}>Esta cita dejará de mostrarse en tu historial.</p>
            <div style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
              <button className="btn-action secondary" style={{padding: '10px 20px', fontSize: '15px'}} onClick={() => setHideModalOpen(false)}>Volver</button>
              <button className="btn-action" style={{background: '#3B82F6', color: 'white', border: 'none', padding: '10px 20px', fontSize: '15px'}} onClick={handleHideAppointment}>Quitar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ocultar Todas las Canceladas */}
      {hideAllModalOpen && (
        <div className="modal-overlay" onClick={() => setHideAllModalOpen(false)}>
          <div className="modal-content animate-fade-down" onClick={e => e.stopPropagation()}>
            <h3 style={{fontSize: '20px', color: '#1E293B', marginBottom: '8px'}}>Limpiar citas canceladas</h3>
            <p style={{color: '#64748B', marginBottom: '24px', lineHeight: '1.5'}}>Las citas canceladas dejarán de mostrarse en tu historial.</p>
            <div style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
              <button className="btn-action secondary" style={{padding: '10px 20px', fontSize: '15px'}} onClick={() => setHideAllModalOpen(false)}>Volver</button>
              <button className="btn-action" style={{background: '#3B82F6', color: 'white', border: 'none', padding: '10px 20px', fontSize: '15px'}} onClick={handleHideAllCancelled}>Limpiar</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className={`toast-notification ${toastMessage.type} animate-fade-up`}>
          {toastMessage.text}
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .modal-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.4); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .modal-content { background: white; padding: 32px; border-radius: 20px; width: 100%; max-width: 400px; box-shadow: 0 20px 40px rgba(0,0,0,0.2); }
        .toast-notification { position: fixed; bottom: 24px; right: 24px; padding: 16px 24px; border-radius: 12px; font-weight: 600; color: white; z-index: 1000; box-shadow: 0 10px 25px rgba(0,0,0,0.1); }
        .toast-notification.success { background: #10B981; }
        .toast-notification.error { background: #EF4444; }
        @keyframes animate-fade-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-up { animation: animate-fade-up 0.3s ease forwards; }
      `}} />
    </div>
  );
};

export default Dashboard;
