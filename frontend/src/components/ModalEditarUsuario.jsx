import React, { useState, useEffect } from 'react';
import { X, User, Mail, Shield, Building2, AlertCircle, CheckCircle } from 'lucide-react';
import { gestionUsuariosService } from '../services/api';
import './ModalUsuarios.css';

const ModalEditarUsuario = ({ isOpen, onClose, onSuccess, usuario }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    rol: 'OPERADOR',
    tituloMineroId: '',
    activo: true
  });

  const [titulos, setTitulos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargar datos cuando se abre el modal
  useEffect(() => {
    if (isOpen && usuario) {
      cargarTitulos();
      setFormData({
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        tituloMineroId: usuario.tituloMineroId || '',
        activo: usuario.activo
      });
      setError('');
    }
  }, [isOpen, usuario]);

  const cargarTitulos = async () => {
    try {
      const response = await gestionUsuariosService.obtenerTitulosDisponibles();
      if (response.data.success) {
        setTitulos(response.data.titulos);
      }
    } catch (error) {
      console.error('Error cargando títulos:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  };

  const validarFormulario = () => {
    if (!formData.nombre.trim()) {
      setError('El nombre es obligatorio');
      return false;
    }
    if (!formData.email.trim()) {
      setError('El email es obligatorio');
      return false;
    }
    if (!formData.email.includes('@')) {
      setError('El email no es válido');
      return false;
    }
    if (formData.rol !== 'ADMIN' && !formData.tituloMineroId) {
      setError('Debes seleccionar un título minero para este rol');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validarFormulario()) {
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Preparar datos (ADMIN no necesita título minero)
      const datos = {
        ...formData,
        tituloMineroId: formData.rol === 'ADMIN' ? null : formData.tituloMineroId
      };

      const response = await gestionUsuariosService.actualizarUsuario(usuario.id, datos);

      if (response.data.success) {
        onSuccess('✅ Usuario actualizado exitosamente');
        onClose();
      }
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      setError(error.response?.data?.message || 'Error al actualizar usuario');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        {/* HEADER */}
        <div className="modal-header">
          <div className="modal-header-left">
            <User size={24} />
            <h2>Editar Usuario</h2>
          </div>
          <button onClick={onClose} className="modal-close">
            <X size={24} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="modal-body">
          
          {/* ERROR MESSAGE */}
          {error && (
            <div className="mensaje-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* NOMBRE COMPLETO */}
          <div className="form-group">
            <label>
              <User size={18} />
              Nombre Completo *
            </label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              placeholder="Ej: María Rodríguez"
              required
            />
          </div>

          {/* EMAIL */}
          <div className="form-group">
            <label>
              <Mail size={18} />
              Correo Electrónico *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="usuario@ejemplo.com"
              required
            />
          </div>

          {/* ROL */}
          <div className="form-group">
            <label>
              <Shield size={18} />
              Rol del Usuario *
            </label>
            <select
              name="rol"
              value={formData.rol}
              onChange={handleChange}
              required
            >
              <option value="OPERADOR">Operador - Registra datos en campo</option>
              <option value="SUPERVISOR">Supervisor - Revisa y aprueba</option>
              <option value="ADMIN">Administrador - Control total</option>
            </select>
            {formData.rol === 'ADMIN' && (
              <small style={{ color: '#667eea', fontWeight: 600 }}>
                ℹ️ Los administradores gestionan todo el sistema y no requieren título minero
              </small>
            )}
          </div>

          {/* TÍTULO MINERO (solo si NO es ADMIN) */}
          {formData.rol !== 'ADMIN' && (
            <div className="form-group">
              <label>
                <Building2 size={18} />
                Título Minero *
              </label>
              <select
                name="tituloMineroId"
                value={formData.tituloMineroId}
                onChange={handleChange}
                required={formData.rol !== 'ADMIN'}
              >
                <option value="">Selecciona un título minero</option>
                {titulos.map((titulo) => (
                  <option key={titulo.id} value={titulo.id}>
                    {titulo.numeroTitulo} - {titulo.municipio}
                  </option>
                ))}
              </select>
              <small>Supervisores y Operadores trabajan en un título minero específico</small>
            </div>
          )}

          {/* ESTADO ACTIVO */}
          <div className="form-group-checkbox">
            <label>
              <input
                type="checkbox"
                name="activo"
                checked={formData.activo}
                onChange={handleChange}
              />
              <span>Usuario activo (puede iniciar sesión)</span>
            </label>
          </div>

        </form>

        {/* FOOTER */}
        <div className="modal-footer">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="btn-primary"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner-small"></div>
                Guardando...
              </>
            ) : (
              <>
                <CheckCircle size={18} />
                Guardar Cambios
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default ModalEditarUsuario;