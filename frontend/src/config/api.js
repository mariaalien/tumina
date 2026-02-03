// =============================================================================
// 🌐 CONFIGURACIÓN DE API - TU MINA
// Archivo: frontend/src/config/api.js
// =============================================================================

// Detectar entorno
const isDevelopment = import.meta.env.DEV;
const isProduction = import.meta.env.PROD;

// URLs según el entorno
const API_URLS = {
  development: 'http://localhost:5001',
  production: import.meta.env.VITE_API_URL || 'https://api.tu-dominio.com'
};

// URL base del API
export const API_URL = isDevelopment ? API_URLS.development : API_URLS.production;

console.log('🌐 API URL:', API_URL);
console.log('🔧 Entorno:', isDevelopment ? 'Desarrollo' : 'Producción');

// Endpoints
export const API_ENDPOINTS = {
  // Autenticación
  LOGIN: `${API_URL}/api/auth/login`,
  REGISTER: `${API_URL}/api/auth/register`,
  PERFIL: `${API_URL}/api/auth/perfil`,
  
  // Gestión de Usuarios (ADMIN)
  USUARIOS: `${API_URL}/api/gestion-usuarios`,
  TITULOS_DISPONIBLES: `${API_URL}/api/gestion-usuarios/titulos/disponibles`,
  
  // FRI
  FRI_PRODUCCION: `${API_URL}/api/fri/produccion`,
  FRI_INVENTARIOS: `${API_URL}/api/fri/inventarios`,
  FRI_PARADAS: `${API_URL}/api/fri/paradas`,
  FRI_EJECUCION: `${API_URL}/api/fri/ejecucion`,
  FRI_MAQUINARIA: `${API_URL}/api/fri/maquinaria`,
  FRI_REGALIAS: `${API_URL}/api/fri/regalias`,
  FRI_CAPACIDAD: `${API_URL}/api/fri/capacidad`,
  FRI_PROYECCIONES: `${API_URL}/api/fri/proyecciones`,
  FRI_INVENTARIO_MAQUINARIA: `${API_URL}/api/fri/inventario-maquinaria`,
  
  // Utilidades
  HEALTH: `${API_URL}/api/health`,
  ESTADISTICAS: `${API_URL}/api/fri/estadisticas`,
};

// Headers con autenticación
export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

// Helper para hacer peticiones
export const apiRequest = async (url, options = {}) => {
  const defaultOptions = {
    headers: getAuthHeaders(),
    ...options
  };

  try {
    const response = await fetch(url, defaultOptions);
    
    // Si el token expiró, redirigir al login
    if (response.status === 401) {
      console.warn('⚠️ Sesión expirada, redirigiendo al login...');
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login';
      throw new Error('Sesión expirada');
    }
    
    const data = await response.json();
    return data;
    
  } catch (error) {
    console.error('❌ Error en petición API:', error);
    throw error;
  }
};

export default API_URL;