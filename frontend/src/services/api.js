import axios from 'axios';

const API_URL = 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar el token a todas las peticiones
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================
// SERVICIO DE AUTENTICACIÓN
// ============================================

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/perfil'),
  
  // AGREGAR ESTOS MÉTODOS:
  getCurrentUser: () => {
    const userStr = localStorage.getItem('usuario');
    return userStr ? JSON.parse(userStr) : null;
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }
};

// ============================================
// SERVICIO DE FRI (FORMULARIOS)
// ============================================

export const friService = {
  // Producción
  getProduccion: (params) => api.get('/fri/produccion', { params }),
  createProduccion: (data) => api.post('/fri/produccion', data),
  updateProduccion: (id, data) => api.put(`/fri/produccion/${id}`, data),
  deleteProduccion: (id) => api.delete(`/fri/produccion/${id}`),
  
  // Inventarios
  getInventarios: (params) => api.get('/fri/inventarios', { params }),
  createInventarios: (data) => api.post('/fri/inventarios', data),
  updateInventarios: (id, data) => api.put(`/fri/inventarios/${id}`, data),
  deleteInventarios: (id) => api.delete(`/fri/inventarios/${id}`),
  
  // Paradas
  getParadas: (params) => api.get('/fri/paradas', { params }),
  createParadas: (data) => api.post('/fri/paradas', data),
  updateParadas: (id, data) => api.put(`/fri/paradas/${id}`, data),
  deleteParadas: (id) => api.delete(`/fri/paradas/${id}`),
  
  // Ejecución
  getEjecucion: (params) => api.get('/fri/ejecucion', { params }),
  createEjecucion: (data) => api.post('/fri/ejecucion', data),
  updateEjecucion: (id, data) => api.put(`/fri/ejecucion/${id}`, data),
  deleteEjecucion: (id) => api.delete(`/fri/ejecucion/${id}`),
  
  // Maquinaria
  getMaquinaria: (params) => api.get('/fri/maquinaria', { params }),
  createMaquinaria: (data) => api.post('/fri/maquinaria', data),
  updateMaquinaria: (id, data) => api.put(`/fri/maquinaria/${id}`, data),
  deleteMaquinaria: (id) => api.delete(`/fri/maquinaria/${id}`),
  
  // Regalías
  getRegalias: (params) => api.get('/fri/regalias', { params }),
  createRegalias: (data) => api.post('/fri/regalias', data),
  updateRegalias: (id, data) => api.put(`/fri/regalias/${id}`, data),
  deleteRegalias: (id) => api.delete(`/fri/regalias/${id}`),
  
  // Capacidad
  getCapacidad: (params) => api.get('/fri/capacidad', { params }),
  createCapacidad: (data) => api.post('/fri/capacidad', data),
  updateCapacidad: (id, data) => api.put(`/fri/capacidad/${id}`, data),
  deleteCapacidad: (id) => api.delete(`/fri/capacidad/${id}`),
  
  // Cambiar estado
  cambiarEstado: (tipo, id, estado) => api.put(`/fri/${tipo}/${id}/estado`, { estado }),
  
  // Estadísticas
  getEstadisticas: () => api.get('/fri/estadisticas'),
  getBorradoresCount: () => api.get('/fri/borradores/count'),
  enviarBorradores: () => api.post('/fri/enviar-borradores'),
};

// SERVICIO DE REPORTES
export const reportService = {
  getPreview: (params) => api.get('/reports/preview', { params }),
  exportarExcel: (params) => api.get('/reports/export', { params, responseType: 'blob' })
};

export const androidService = {
  // ... otras funciones

  getPuntos: async (tituloMineroId, filtros = {}) => {
    try {
      console.log('📍 Solicitando puntos para:', tituloMineroId);
      
      const params = new URLSearchParams(filtros).toString();
      const url = `/actividad/puntos/${tituloMineroId}${params ? '?' + params : ''}`;
      
      console.log('🔵 URL:', `${API_BASE_URL}${url}`);
      
      const response = await api.get(url);
      
      console.log('📥 Respuesta getPuntos:', response);
      
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo puntos:', error);
      throw error;
    }
  },

};

// ============================================
// SERVICIO DE GESTIÓN DE USUARIOS (ADMIN)
// ============================================

export const gestionUsuariosService = {
  // Listar todos los usuarios
  listarUsuarios: () => api.get('/gestion-usuarios'),
  
  // Obtener un usuario por ID
  obtenerUsuario: (id) => api.get(`/gestion-usuarios/${id}`),
  
  // Crear nuevo usuario
  crearUsuario: (datosUsuario) => api.post('/gestion-usuarios', datosUsuario),
  
  // Actualizar usuario
  actualizarUsuario: (id, datosUsuario) => api.put(`/gestion-usuarios/${id}`, datosUsuario),
  
  // Eliminar usuario
  eliminarUsuario: (id) => api.delete(`/gestion-usuarios/${id}`),
  
  // Activar/Desactivar usuario
  toggleEstado: (id) => api.put(`/gestion-usuarios/${id}/toggle-estado`),
  
  // Cambiar contraseña
  cambiarPassword: (id, nuevaPassword) => 
    api.put(`/gestion-usuarios/${id}/password`, { nuevaPassword }),
  
  // Obtener títulos mineros disponibles
  obtenerTitulosDisponibles: () => api.get('/gestion-usuarios/titulos/disponibles'),
};

// Agregar al final del archivo, antes de export default
export const titulosService = {
  // Listar títulos mineros
  listarTitulos: () => api.get('/gestion-usuarios/titulos/disponibles'),
  
  // Crear título minero
  crearTitulo: (datos) => api.post('/titulos-mineros', datos),
  
  // Actualizar título minero
  actualizarTitulo: (id, datos) => api.put(`/titulos-mineros/${id}`, datos),
  
  // Eliminar título minero
  eliminarTitulo: (id) => api.delete(`/titulos-mineros/${id}`)
};

export default api;