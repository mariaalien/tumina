import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, gestionUsuariosService } from '../services/api';
import { 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft,
  User,
  LogOut,
  Shield,
  UserCheck,
  UserX,
  Key,
  AlertCircle,
  CheckCircle,
  Search
} from 'lucide-react';
import './GestionUsuarios.css';
import ModalCrearUsuario from '../components/ModalCrearUsuario';
import ModalEditarUsuario from '../components/ModalEditarUsuario';

const GestionUsuarios = () => {
  const navigate = useNavigate();
  const [usuario] = useState(authService.getCurrentUser());
  
  // Estados
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('TODOS');
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  // Verificar que sea admin
  useEffect(() => {
    if (usuario?.rol !== 'ADMIN') {
      alert('⛔ Solo los administradores pueden acceder a esta sección');
      navigate('/home');
    }
  }, [usuario, navigate]);

  // Cargar usuarios al montar el componente
  useEffect(() => {
    cargarUsuarios();
  }, []);

  // Función para cargar usuarios
  const cargarUsuarios = async () => {
    try {
      setLoading(true);
      const response = await gestionUsuariosService.listarUsuarios();
      
      if (response.data.success) {
        setUsuarios(response.data.usuarios);
        mostrarMensaje('success', `✅ ${response.data.total} usuarios cargados`);
      }
    } catch (error) {
      console.error('Error cargando usuarios:', error);
      mostrarMensaje('error', '❌ Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  // Función para mostrar mensajes
  const mostrarMensaje = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje({ tipo: '', texto: '' }), 5000);
  };

  // Función para eliminar usuario
const handleEliminar = async (id, nombre) => {
  if (!window.confirm(`¿Estás segura de eliminar a ${nombre}?\n\n⚠️ Esta acción NO se puede deshacer.\n\n💡 Tip: Si el usuario tiene formularios asociados, considera desactivarlo en lugar de eliminarlo.`)) {
    return;
  }

  try {
    const response = await gestionUsuariosService.eliminarUsuario(id);
    
    if (response.data.success) {
      mostrarMensaje('success', '✅ Usuario eliminado correctamente');
      cargarUsuarios(); // Recargar lista
    }
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    
    // Mostrar mensaje más descriptivo
    const mensajeError = error.response?.data?.message || 
                        error.response?.data?.error || 
                        '❌ Error al eliminar usuario';
    
    // Si el mensaje es largo, usar alert para que se vea completo
    if (mensajeError.length > 80) {
      alert(`⚠️ No se pudo eliminar el usuario\n\n${mensajeError}\n\n💡 Recomendación: Desactiva el usuario en lugar de eliminarlo.`);
    } else {
      mostrarMensaje('error', mensajeError);
    }
  }
};

  // Función para activar/desactivar usuario
  const handleToggleEstado = async (id, nombre, estadoActual) => {
    const accion = estadoActual ? 'desactivar' : 'activar';
    
    if (!window.confirm(`¿Deseas ${accion} a ${nombre}?`)) {
      return;
    }

    try {
      const response = await gestionUsuariosService.toggleEstado(id);
      
      if (response.data.success) {
        mostrarMensaje('success', response.data.message);
        cargarUsuarios(); // Recargar lista
      }
    } catch (error) {
      console.error('Error cambiando estado:', error);
      mostrarMensaje('error', '❌ Error al cambiar estado');
    }
  };

  // Actualizar función de editar
    const handleEditar = (usuario) => {
      setUsuarioSeleccionado(usuario);
      setModalEditar(true);
    };

  // Función para cerrar sesión
  const handleLogout = () => {
    authService.logout();
    navigate('/');
  };

  // Filtrar usuarios
  const usuariosFiltrados = usuarios.filter(u => {
    const cumpleBusqueda = u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                          u.email.toLowerCase().includes(busqueda.toLowerCase());
    const cumpleRol = filtroRol === 'TODOS' || u.rol === filtroRol;
    
    return cumpleBusqueda && cumpleRol;
  });

  // Estadísticas
  const stats = {
    total: usuarios.length,
    admins: usuarios.filter(u => u.rol === 'ADMIN').length,
    supervisores: usuarios.filter(u => u.rol === 'SUPERVISOR').length,
    operadores: usuarios.filter(u => u.rol === 'OPERADOR').length,
    activos: usuarios.filter(u => u.activo).length,
    inactivos: usuarios.filter(u => !u.activo).length,
  };

  return (
    <div className="gestion-usuarios-container">
      {/* HEADER */}
      <header className="home-header">
        <div className="container">
          <div className="header-content">
            <div className="header-left">
              <button onClick={() => navigate('/home')} className="btn-back">
                <ArrowLeft size={20} />
                Volver al Home
              </button>
              <div>
                <h1 className="header-title">
                  <Users size={28} />
                  Gestión de Usuarios
                </h1>
              </div>
            </div>
            
            <div className="header-right">
              <div className="user-info">
                <User size={20} />
                <span>{usuario?.nombre}</span>
                <span className="user-rol">{usuario?.rol}</span>
              </div>
              <button onClick={handleLogout} className="btn-logout">
                <LogOut size={20} />
                Salir
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="gestion-usuarios-main">
        <div className="container">
          
          {/* MENSAJE DE FEEDBACK */}
          {mensaje.texto && (
            <div className={`mensaje mensaje-${mensaje.tipo}`}>
              {mensaje.tipo === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
              <span>{mensaje.texto}</span>
            </div>
          )}

          {/* ESTADÍSTICAS */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">
                <Users size={32} />
              </div>
              <div className="stat-content">
                <p className="stat-label">Total Usuarios</p>
                <h3 className="stat-value">{stats.total}</h3>
                <p className="stat-desc">Usuarios registrados</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <Shield size={32} />
              </div>
              <div className="stat-content">
                <p className="stat-label">Administradores</p>
                <h3 className="stat-value">{stats.admins}</h3>
                <p className="stat-desc">Usuarios ADMIN</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <UserCheck size={32} />
              </div>
              <div className="stat-content">
                <p className="stat-label">Activos</p>
                <h3 className="stat-value">{stats.activos}</h3>
                <p className="stat-desc">Usuarios activos</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <UserX size={32} />
              </div>
              <div className="stat-content">
                <p className="stat-label">Inactivos</p>
                <h3 className="stat-value">{stats.inactivos}</h3>
                <p className="stat-desc">Usuarios desactivados</p>
              </div>
            </div>
          </div>

          {/* CONTROLES */}
          <div className="controles">
            <div className="busqueda-filtros">
              <div className="busqueda">
                <Search size={20} />
                <input
                  type="text"
                  placeholder="Buscar por nombre o email..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              
              <select 
                value={filtroRol} 
                onChange={(e) => setFiltroRol(e.target.value)}
                className="filtro-rol"
              >
                <option value="TODOS">Todos los roles</option>
                <option value="ADMIN">Administradores</option>
                <option value="SUPERVISOR">Supervisores</option>
                <option value="OPERADOR">Operadores</option>
              </select>
            </div>
            
            <button 
                className="btn-primary"
                onClick={() => setModalCrear(true)}
                >
                <Plus size={20} />
                Nuevo Usuario
                </button>
          </div>

          {/* TABLA DE USUARIOS */}
          <div className="tabla-container">
            {loading ? (
              <div className="loading">
                <div className="spinner"></div>
                <p>Cargando usuarios...</p>
              </div>
            ) : usuariosFiltrados.length === 0 ? (
              <div className="sin-resultados">
                <AlertCircle size={48} />
                <p>No se encontraron usuarios</p>
                {busqueda && (
                  <button 
                    onClick={() => setBusqueda('')}
                    className="btn-limpiar"
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              <table className="tabla-usuarios">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Título Minero</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosFiltrados.map((u) => (
                    <tr key={u.id}>
                      <td className="user-name">
                        <User size={18} />
                        {u.nombre}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge badge-${u.rol.toLowerCase()}`}>
                          {u.rol}
                        </span>
                      </td>
                      <td>
                        {u.tituloMinero ? (
                          <span className="titulo-info">
                            {u.tituloMinero.numeroTitulo}
                            <br />
                            <small>{u.tituloMinero.municipio}</small>
                          </span>
                        ) : (
                          <span className="sin-titulo">Sin título asignado</span>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={() => handleToggleEstado(u.id, u.nombre, u.activo)}
                          className={`estado-badge ${u.activo ? 'activo' : 'inactivo'}`}
                          title={u.activo ? 'Click para desactivar' : 'Click para activar'}
                        >
                          {u.activo ? <UserCheck size={16} /> : <UserX size={16} />}
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </button>
                      </td>
                      <td className="acciones">
                        <button 
                          className="btn-icon btn-editar" 
                          title="Editar usuario"
                          onClick={() => handleEditar(u)}
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          className="btn-icon btn-eliminar" 
                          title="Eliminar usuario"
                          onClick={() => handleEliminar(u.id, u.nombre)}
                          disabled={u.id === usuario?.id}
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* INFORMACIÓN ADICIONAL */}
          {!loading && usuariosFiltrados.length > 0 && (
            <div className="tabla-footer">
              <p>
                Mostrando <strong>{usuariosFiltrados.length}</strong> de <strong>{usuarios.length}</strong> usuarios
              </p>
            </div>
          )}

        </div>
      </main>
    {/* MODAL CREAR USUARIO */}
        <ModalCrearUsuario
        isOpen={modalCrear}
        onClose={() => setModalCrear(false)}
        onSuccess={(mensaje) => {
            mostrarMensaje('success', mensaje);
            cargarUsuarios();
        }}
        />
        {/* MODAL EDITAR USUARIO */}
        <ModalEditarUsuario
          isOpen={modalEditar}
          onClose={() => {
            setModalEditar(false);
            setUsuarioSeleccionado(null);
          }}
          onSuccess={(mensaje) => {
            mostrarMensaje('success', mensaje);
            cargarUsuarios();
          }}
          usuario={usuarioSeleccionado}
        />
    </div>
  );
};

export default GestionUsuarios;