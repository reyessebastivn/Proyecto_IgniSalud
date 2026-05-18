import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Logo from '../components/Logo';
import authService from '../services/authService';
import { User, Lock, ArrowRight, AlertCircle, Mail, Phone, MapPin } from 'lucide-react';
import { normalizeRut, formatRutVisually } from '../utils/rutUtils';

const Register = () => {
  const [formData, setFormData] = useState({
    rut: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,20}$/;
    if (!strongPasswordRegex.test(formData.password)) {
      setError('La contraseña debe tener entre 8 y 20 caracteres, incluir mayúscula, minúscula, número y carácter especial.');
      return;
    }

    setLoading(true);
    
    try {
      const normalizedRut = normalizeRut(formData.rut);
      await authService.register({
        rut: normalizedRut,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password
      });

      // Login automático
      await authService.login(normalizedRut, formData.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error al registrar cuenta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-mesh"></div>
      
      <div className="login-card animate-fade" style={{ maxWidth: '480px' }}>
        <Logo size={140} />
        
        <div className="login-header">
          <h2>Crea tu cuenta</h2>
          <p>Únete a IgniSalud y gestiona tu salud hoy mismo.</p>
        </div>

        {error && (
          <div className="error-alert animate-fade" style={{
            background: '#FFF5F5',
            color: '#C53030',
            padding: '12px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: '1px solid #FEB2B2'
          }}>
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group">
              <User size={18} className="input-icon" />
              <input 
                name="firstName"
                type="text" 
                placeholder="Nombre" 
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="input-group">
              <User size={18} className="input-icon" />
              <input 
                name="lastName"
                type="text" 
                placeholder="Apellido" 
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <User size={20} className="input-icon" />
            <input 
              name="rut"
              type="text" 
              placeholder="RUT (ej: 12345678-9)" 
              value={formData.rut}
              onChange={(e) => setFormData({ ...formData, rut: formatRutVisually(e.target.value) })}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group">
              <Mail size={18} className="input-icon" />
              <input 
                name="email"
                type="email" 
                placeholder="Email (opcional)" 
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="input-group">
              <Phone size={18} className="input-icon" />
              <input 
                name="phone"
                type="tel" 
                placeholder="Teléfono" 
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="input-group">
            <Lock size={20} className="input-icon" />
            <input 
              name="password"
              type="password" 
              placeholder="Contraseña" 
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <Lock size={20} className="input-icon" />
            <input 
              name="confirmPassword"
              type="password" 
              placeholder="Confirmar Contraseña" 
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="btn-primary login-btn" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Registrarse ahora'}
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>

        <div className="login-footer">
          <p>¿Ya tienes cuenta? <Link to="/login">Inicia Sesión</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
