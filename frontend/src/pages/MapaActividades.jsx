import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { authService } from '../services/api';
import { ArrowLeft, User, LogOut, Map as MapIcon, Filter } from 'lucide-react';
import './Reportes.css';

// Fix iconos Leaflet para Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const CATEGORIA_COLORS = {
  extraccion: '#e74c3c',
  acopio: '#3498db',
  procesamiento: '#f39c12',
  inspeccion: '#27ae60',
};

const CATEGORIA_LABELS = {
  extraccion: '⛏️ Extracción',
  acopio: '📦 Acopio',
  procesamiento: '⚙️ Procesamiento',
  inspeccion: '🔍 Inspección',
};

function getTituloMineroIdFallback() {
  try {
    const raw = localStorage.getItem('userData');
    if (!raw) return null;
    const userData = JSON.parse(raw);
    return userData?.tituloMinero?.id ?? null;
  } catch (e) {
    console.warn('userData inválido en localStorage', e);
    return null;
  }
}

// OJO: aquí debe quedar como ".../api" SIN slash final
const API_BASE_URL = (import.meta?.env?.VITE_API_URL
  ? String(import.meta.env.VITE_API_URL)
  : 'http://localhost:5001/api'
).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// (Opcional) si tu backend requiere Authorization en este endpoint, descomenta:
/*
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
*/

export default function MapaActividades() {
  const navigate = useNavigate();

  const user = useMemo(() => authService.getCurrentUser(), []);
  const tituloMineroId = useMemo(() => {
    return user?.tituloMinero?.id ?? getTituloMineroIdFallback();
  }, [user]);

  const [puntos, setPuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [center, setCenter] = useState([5.0689, -75.5174]); // fallback
  const [apiStatus, setApiStatus] = useState({ ok: true, msg: '' });

  // Cache de iconos por color
  const iconCacheRef = useRef(new Map());
  const getIcon = useCallback((color) => {
    const c = color || '#7f8c8d';
    if (iconCacheRef.current.has(c)) return iconCacheRef.current.get(c);

    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="background-color:${c};width:25px;height:25px;border-radius:50%;border:3px solid white;box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>`,
      iconSize: [25, 25],
      iconAnchor: [12, 12],
    });

    iconCacheRef.current.set(c, icon);
    return icon;
  }, []);

  const handleLogout = () => {
    authService.logout();
    navigate('/');
  };

  const cargarPuntos = useCallback(async () => {
    if (!tituloMineroId) {
      setApiStatus({ ok: false, msg: 'No hay tituloMineroId en sesión. Inicia sesión de nuevo.' });
      setPuntos([]);
      setLoading(false);
      return;
    }

    try {
      setApiStatus({ ok: true, msg: '' });

      const params = filtroCategoria ? { categoria: filtroCategoria } : undefined;

      // ✅ endpoint correcto
      const res = await api.get(`/actividad/puntos/${tituloMineroId}`, { params });

      const payload = res?.data ?? {};
      const lista =
        Array.isArray(payload?.puntos) ? payload.puntos :
        Array.isArray(payload?.data) ? payload.data :
        [];

      setPuntos(lista);

      if (lista.length > 0) {
        const first = lista[0];
        const lat = Number(first.latitud);
        const lng = Number(first.longitud);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          setCenter([lat, lng]);
        }
      }
    } catch (err) {
      console.error('Error cargando puntos:', err);

      const msg =
        err?.code === 'ECONNABORTED'
          ? 'Timeout conectando al backend (¿está prendido en 5001?).'
          : err?.message?.includes('Network Error')
            ? 'No se pudo conectar al backend (¿está apagado?).'
            : 'Error consultando puntos.';

      setApiStatus({ ok: false, msg });
      setPuntos([]);
    } finally {
      setLoading(false);
    }
  }, [tituloMineroId, filtroCategoria]);

  // Cargar al iniciar y cuando cambie filtro o título
  useEffect(() => {
    setLoading(true);
    cargarPuntos();
  }, [cargarPuntos]);

  // Polling cada 5s
  useEffect(() => {
    if (!tituloMineroId) return;
    const t = setInterval(() => {
      cargarPuntos();
    }, 5000);
    return () => clearInterval(t);
  }, [tituloMineroId, cargarPuntos]);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <div className="loading"></div>
        <p>Cargando mapa...</p>
      </div>
    );
  }

  return (
    <div className="reportes-container">
      <header className="reportes-header">
        <div className="container">
          <div className="header-content">
            <div className="header-left">
              <div className="logo">
                <img
                  src="/logo.png"
                  alt="Logo TU MINA"
                  width="50"
                  height="50"
                  style={{ borderRadius: '8px', objectFit: 'contain' }}
                />
              </div>
              <div>
                <h1>TU MINA</h1>
                <p>Desarrollado por CTGlobal</p>
              </div>
            </div>

            <div className="header-right">
              <div className="user-info">
                <div className="user-avatar">
                  <User size={20} />
                </div>
                <div className="user-details">
                  <p className="user-name">{user?.nombre || 'Usuario'}</p>
                  <p className="user-role">{user?.rol || 'ROL'}</p>
                </div>
              </div>

              <button onClick={handleLogout} className="btn-logout">
                <LogOut size={18} />
                Salir
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="reportes-main">
        <div className="container">
          <div className="breadcrumb">
            <button onClick={() => navigate('/home')} className="breadcrumb-link">
              <ArrowLeft size={18} />
              Volver al Home
            </button>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Mapa de Actividades</span>
          </div>

          <div className="page-title-section">
            <div className="page-title-icon">
              <MapIcon size={40} />
            </div>
            <div>
              <h2 className="page-title">🗺️ Mapa de Actividades Mineras</h2>
              <p className="page-subtitle">
                Visualización georeferenciada de puntos — Total: {puntos.length}
              </p>

              {!apiStatus.ok && (
                <p style={{ color: '#c0392b', marginTop: 8 }}>
                  {apiStatus.msg} <br />
                  Backend esperado: <strong>{API_BASE_URL}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-header">
              <Filter size={24} />
              <h3>Filtros de Visualización</h3>
            </div>

            <div className="card-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setFiltroCategoria('')}
                  className={!filtroCategoria ? 'btn btn-primary' : 'btn btn-outline'}
                  style={{
                    minWidth: '120px',
                    ...(filtroCategoria === '' && { backgroundColor: '#3D9B9B', borderColor: '#3D9B9B' })
                  }}
                >
                  Todos ({puntos.length})
                </button>

                {(['extraccion', 'acopio', 'procesamiento', 'inspeccion']).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFiltroCategoria(cat)}
                    className={filtroCategoria === cat ? 'btn btn-primary' : 'btn btn-outline'}
                    style={{
                      minWidth: '160px',
                      ...(filtroCategoria === cat && { backgroundColor: CATEGORIA_COLORS[cat], borderColor: CATEGORIA_COLORS[cat] })
                    }}
                  >
                    {CATEGORIA_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-body" style={{ padding: 0, height: '600px', position: 'relative' }}>
              <MapContainer center={center} zoom={8} style={{ height: '100%', width: '100%' }}>
                <LayersControl position="topright">
                  <LayersControl.BaseLayer name="🗺️ Mapa Normal">
                    <TileLayer
                      attribution='&copy; OpenStreetMap'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                  </LayersControl.BaseLayer>

                  <LayersControl.BaseLayer checked name="🛰️ Vista Satelital">
                    <TileLayer
                      attribution='Tiles &copy; Esri'
                      url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                      maxZoom={19}
                    />
                  </LayersControl.BaseLayer>
                </LayersControl>

                {(puntos ?? []).map((punto) => {
                  const lat = Number(punto.latitud);
                  const lng = Number(punto.longitud);
                  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

                  const cat = punto.categoria;
                  const color = CATEGORIA_COLORS[cat] ?? '#7f8c8d';
                  const label = CATEGORIA_LABELS[cat] ?? `📍 ${cat ?? 'Sin categoría'}`;

                  // ✅ campos reales del backend
                  const volumen = punto.volumenM3 ?? null;
                  const fecha = punto.fechaRegistro ?? null;

                  return (
                    <React.Fragment key={punto.id}>
                      <Marker position={[lat, lng]} icon={getIcon(color)}>
                        <Popup>
                          <div style={{ minWidth: '200px' }}>
                            <h3 style={{ margin: '0 0 10px 0', color }}>{label}</h3>

                            {punto.descripcion && (
                              <p style={{ margin: '5px 0' }}>
                                <strong>Descripción:</strong><br />
                                {punto.descripcion}
                              </p>
                            )}

                            {punto.maquinaria && (
                              <p style={{ margin: '5px 0' }}>
                                <strong>🚜 Maquinaria:</strong> {punto.maquinaria}
                              </p>
                            )}

                            {volumen !== null && (
                              <p style={{ margin: '5px 0' }}>
                                <strong>📊 Volumen:</strong> {volumen} m³
                              </p>
                            )}

                            <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#666' }}>
                              📍 {lat.toFixed(6)}, {lng.toFixed(6)}
                            </p>

                            {fecha && (
                              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
                                🕐 {new Date(fecha).toLocaleString('es-CO')}
                              </p>
                            )}
                          </div>
                        </Popup>
                      </Marker>

                      <Circle
                        center={[lat, lng]}
                        radius={20}
                        pathOptions={{ color, fillColor: color, fillOpacity: 0.2 }}
                      />
                    </React.Fragment>
                  );
                })}
              </MapContainer>

              <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                backgroundColor: 'white',
                padding: '15px',
                borderRadius: '8px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
                zIndex: 1000,
              }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 'bold' }}>
                  Leyenda
                </h4>
                {Object.entries(CATEGORIA_COLORS).map(([key, color]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: color,
                      marginRight: '10px',
                      border: '2px solid white',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }} />
                    <span style={{ fontSize: '13px' }}>{CATEGORIA_LABELS[key]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card info-card">
            <div className="card-header">
              <h3>📋 Instrucciones de Uso</h3>
            </div>
            <div className="card-body">
              <ol className="instruction-list">
                <li>Usa los filtros para visualizar puntos por categoría</li>
                <li>Haz clic en un marcador para ver detalles</li>
                <li>Los puntos se registran desde la app móvil</li>
                <li>Se auto-actualiza cada 5 segundos</li>
              </ol>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
