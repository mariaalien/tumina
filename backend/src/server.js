// backend/src/server.js
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const androidRoutes = require('./routes/androidRoutes');
const puntosActividadRoutes = require('./routes/puntosActividadRoutes');
const reportRoutesSimple = require('./routes/reportRoutesSimple');

const gestionUsuarios = require('./routes/gestionUsuarios');
const titulosMineros = require('./routes/titulosMineros');

// ⚠️ Si usas estos exportadores, asegúrate de requerirlos arriba:
// const simpleExporter = require('./utils/simpleExporter');
// const pdfExporter = require('./utils/pdfExporter');

const prisma = new PrismaClient();
const app = express();

const PORT = process.env.PORT || 5001;
const HOST = process.env.HOST || '0.0.0.0';

// ===============================
// VALIDACIONES INICIALES
// ===============================
if (!process.env.JWT_SECRET) {
  console.error('❌ Falta JWT_SECRET en variables de entorno (.env)');
  console.error('   Agrega en backend/.env: JWT_SECRET="un_secreto_largo"');
  process.exit(1);
}

// ===============================
// MIDDLEWARE BASE
// ===============================
app.use(helmet());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ===============================
// CORS (DESARROLLO + PRODUCCIÓN)
// ===============================
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://192.168.0.5:8081',
  'http://192.168.0.5:19006',
];

app.use(
  cors({
    origin: (origin, cb) => {
      // Mobile / Postman / curl => no mandan Origin
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS bloqueado: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  })
);

// Preflight
app.options('*', cors());

// ===============================
// RUTAS
// ===============================
app.use('/api/android', androidRoutes);
app.use('/api/actividad', puntosActividadRoutes);
app.use('/api/reports', reportRoutesSimple);
app.use('/api/gestion-usuarios', gestionUsuarios);
app.use('/api/titulos-mineros', titulosMineros);

// ===============================
// RUTAS BÁSICAS
// ===============================
app.get('/', (req, res) => {
  res.json({
    mensaje: '🚀 Servidor ANM-FRI funcionando!',
    fecha: new Date().toISOString(),
  });
});

app.get('/api/health', async (req, res) => {
  res.json({
    status: 'OK',
    database: 'Conectado',
    version: '1.0.0',
  });
});

app.get('/api/test-db', async (req, res) => {
  try {
    const count = await prisma.usuario.count();
    res.json({
      success: true,
      message: '✅ Conexión a base de datos exitosa',
      totalUsuarios: count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '❌ Error al conectar con la base de datos',
      error: error.message,
    });
  }
});

// ===============================
// AUTH
// ===============================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, nombre, rol, tituloMineroId } = req.body;

    if (!email || !password || !nombre) {
      return res.status(400).json({
        success: false,
        message: 'Email, contraseña y nombre son obligatorios',
      });
    }

    const usuarioExiste = await prisma.usuario.findUnique({ where: { email } });
    if (usuarioExiste) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const nuevoUsuario = await prisma.usuario.create({
      data: {
        email,
        password: passwordHash,
        nombre,
        rol: rol || 'OPERADOR',
        tituloMineroId: tituloMineroId || null,
      },
    });

    // quitar password
    const { password: _pw, ...usuarioSinPassword } = nuevoUsuario;

    res.status(201).json({
      success: true,
      message: '✅ Usuario creado exitosamente',
      usuario: usuarioSinPassword,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al crear usuario',
      error: error.message,
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son obligatorios',
      });
    }

    const usuario = await prisma.usuario.findUnique({
      where: { email },
      include: {
        tituloMinero: {
          select: {
            id: true,
            numeroTitulo: true,
            municipio: true,
            codigoMunicipio: true,
          },
        },
      },
    });

    if (!usuario) {
      return res.status(401).json({
        success: false,
        message: 'Email o contraseña incorrectos',
      });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password);
    if (!passwordValida) {
      return res.status(401).json({
        success: false,
        message: 'Email o contraseña incorrectos',
      });
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        email: usuario.email,
        rol: usuario.rol,
        tituloMineroId: usuario.tituloMineroId,
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login exitoso',
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        tituloMinero: usuario.tituloMinero,
        tituloMineroId: usuario.tituloMineroId, // útil para mobile
      },
    });
  } catch (error) {
    console.error('❌ Error login:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor',
      error: error.message,
    });
  }
});

app.get('/api/auth/perfil', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Token no proporcionado' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuario = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        nombre: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
    });

    res.json({ success: true, usuario });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Token inválido o expirado',
      error: error.message,
    });
  }
});



// ===============================
// HANDLER GLOBAL DE ERRORES
// ===============================
app.use((err, req, res, next) => {
  console.error('💥 Error global:', err?.message || err);
  if (err?.message?.startsWith('CORS bloqueado')) {
    return res.status(403).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: 'Error en el servidor', error: err?.message });
});

// ===============================
// START SERVER + PRISMA CONNECT
// ===============================
async function start() {
  try {
    await prisma.$connect();
    console.log('✅ Prisma conectado a la base de datos');

    app.listen(PORT, HOST, () => {
      console.log(`\n✅ ========================================`);
      console.log(`✅ Servidor ANM-FRI corriendo en puerto ${PORT}`);
      console.log(`✅ ========================================`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🗄️  Test BD: http://localhost:${PORT}/api/test-db`);
      console.log(`✅ ========================================\n`);
    });
  } catch (e) {
    console.error('❌ No se pudo conectar Prisma/DB:', e);
    process.exit(1);
  }
}

start();

// Cierre limpio
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
