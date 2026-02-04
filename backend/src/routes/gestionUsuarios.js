// backend/src/routes/gestionUsuarios.js
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { verificarToken, soloAdmin } = require('../middlewares/authMiddleware');

const prisma = new PrismaClient();

// Aplicar verificación de token a TODAS las rutas
router.use(verificarToken);

// =============================================================================
// ⚠️ IMPORTANTE: RUTAS ESPECÍFICAS PRIMERO (antes de /:id)
// =============================================================================

// 8. OBTENER TÍTULOS MINEROS DISPONIBLES
// GET /api/gestion-usuarios/titulos/disponibles
router.get('/titulos/disponibles', soloAdmin, async (req, res) => {
  try {
    console.log('📋 Obteniendo títulos mineros disponibles...');
    
    const titulos = await prisma.tituloMinero.findMany({
      select: {
        id: true,
        numeroTitulo: true,
        municipio: true,
        codigoMunicipio: true,
        estado: true
      },
      orderBy: {
        numeroTitulo: 'asc'
      }
    });

    console.log(`✅ ${titulos.length} títulos encontrados`);

    res.json({
      success: true,
      titulos
    });

  } catch (error) {
    console.error('❌ Error al obtener títulos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener títulos mineros',
      error: error.message
    });
  }
});

// =============================================================================
// AHORA SÍ, LAS RUTAS CON PARÁMETROS
// =============================================================================

// 1. LISTAR TODOS LOS USUARIOS
// GET /api/gestion-usuarios
router.get('/', soloAdmin, async (req, res) => {
  try {
    console.log('👥 Listando todos los usuarios...');
    
    const usuarios = await prisma.usuario.findMany({
      include: {
        tituloMinero: {
          select: {
            id: true,
            numeroTitulo: true,
            municipio: true,
            estado: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // No enviar contraseñas
    const usuariosSinPassword = usuarios.map(u => {
      const { password, ...usuario } = u;
      return usuario;
    });

    // Estadísticas
    const estadisticas = usuarios.reduce((acc, u) => {
      acc[u.rol] = (acc[u.rol] || 0) + 1;
      return acc;
    }, {});

    console.log(`✅ ${usuarios.length} usuarios encontrados`);

    res.json({
      success: true,
      usuarios: usuariosSinPassword,
      estadisticas,
      total: usuarios.length
    });

  } catch (error) {
    console.error('❌ Error al listar usuarios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuarios',
      error: error.message
    });
  }
});

// 2. OBTENER UN USUARIO POR ID
// GET /api/gestion-usuarios/:id
router.get('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 Buscando usuario:', id);

    const usuario = await prisma.usuario.findUnique({
      where: { id },
      include: {
        tituloMinero: {
          select: {
            id: true,
            numeroTitulo: true,
            municipio: true,
            estado: true
          }
        }
      }
    });

    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const { password, ...usuarioSinPassword } = usuario;

    console.log('✅ Usuario encontrado:', usuarioSinPassword.nombre);

    res.json({
      success: true,
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('❌ Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuario',
      error: error.message
    });
  }
});

// 3. CREAR NUEVO USUARIO
// POST /api/gestion-usuarios
router.post('/', soloAdmin, async (req, res) => {
  try {
    const { nombre, email, password, rol, tituloMineroId, activo } = req.body;

    console.log('➕ Creando nuevo usuario:', { nombre, email, rol });

    // Validaciones
    if (!nombre || !email || !password || !rol) {
      return res.status(400).json({
        success: false,
        message: 'Faltan campos requeridos: nombre, email, password, rol'
      });
    }

    // Validar rol
    const rolesValidos = ['ADMIN', 'SUPERVISOR', 'OPERADOR'];
    if (!rolesValidos.includes(rol)) {
      return res.status(400).json({
        success: false,
        message: 'Rol inválido'
      });
    }

    // Verificar que el email no exista
    const emailExiste = await prisma.usuario.findUnique({
      where: { email }
    });

    if (emailExiste) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    // Hashear contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear usuario
    const nuevoUsuario = await prisma.usuario.create({
      data: {
        nombre,
        email,
        password: hashedPassword,
        rol,
        activo: activo !== undefined ? activo : true,
        tituloMineroId: rol === 'ADMIN' ? null : tituloMineroId
      },
      include: {
        tituloMinero: true
      }
    });

    const { password: _, ...usuarioSinPassword } = nuevoUsuario;

    console.log('✅ Usuario creado exitosamente:', usuarioSinPassword.email);

    res.status(201).json({
      success: true,
      message: 'Usuario creado exitosamente',
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('❌ Error al crear usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear usuario',
      error: error.message
    });
  }
});

// 4. ACTUALIZAR USUARIO
// PUT /api/gestion-usuarios/:id
router.put('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, email, rol, activo, tituloMineroId } = req.body;

    console.log('✏️ Actualizando usuario:', id);

    // Verificar que el usuario existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { id }
    });

    if (!usuarioExistente) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    // Si cambia el email, verificar que no exista
    if (email && email !== usuarioExistente.email) {
      const emailExiste = await prisma.usuario.findUnique({
        where: { email }
      });

      if (emailExiste) {
        return res.status(400).json({
          success: false,
          message: 'El email ya está en uso por otro usuario'
        });
      }
    }

    // Actualizar usuario
    const usuarioActualizado = await prisma.usuario.update({
      where: { id },
      data: {
        nombre: nombre || usuarioExistente.nombre,
        email: email || usuarioExistente.email,
        rol: rol || usuarioExistente.rol,
        activo: activo !== undefined ? activo : usuarioExistente.activo,
        tituloMineroId: tituloMineroId !== undefined ? tituloMineroId : usuarioExistente.tituloMineroId,
        updatedAt: new Date()
      },
      include: {
        tituloMinero: true
      }
    });

    const { password, ...usuarioSinPassword } = usuarioActualizado;

    console.log('✅ Usuario actualizado exitosamente');

    res.json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('❌ Error al actualizar usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar usuario',
      error: error.message
    });
  }
});

// 5. CAMBIAR CONTRASEÑA
// PUT /api/gestion-usuarios/:id/password
router.put('/:id/password', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nuevaPassword } = req.body;

    console.log('🔑 Cambiando contraseña del usuario:', id);

    if (!nuevaPassword || nuevaPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    const hashedPassword = await bcrypt.hash(nuevaPassword, 10);

    await prisma.usuario.update({
      where: { id },
      data: {
        password: hashedPassword,
        updatedAt: new Date()
      }
    });

    console.log('✅ Contraseña actualizada exitosamente');

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente'
    });

  } catch (error) {
    console.error('❌ Error al cambiar contraseña:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar contraseña',
      error: error.message
    });
  }
});

// 6. ACTIVAR/DESACTIVAR USUARIO
// PUT /api/gestion-usuarios/:id/toggle-estado
router.put('/:id/toggle-estado', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🔄 Cambiando estado del usuario:', id);

    const usuario = await prisma.usuario.findUnique({
      where: { id }
    });

    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const usuarioActualizado = await prisma.usuario.update({
      where: { id },
      data: {
        activo: !usuario.activo,
        updatedAt: new Date()
      }
    });

    const { password, ...usuarioSinPassword } = usuarioActualizado;

    console.log(`✅ Usuario ${usuarioActualizado.activo ? 'activado' : 'desactivado'}`);

    res.json({
      success: true,
      message: `Usuario ${usuarioActualizado.activo ? 'activado' : 'desactivado'} exitosamente`,
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('❌ Error al cambiar estado:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estado del usuario',
      error: error.message
    });
  }
});


// 7. ELIMINAR USUARIO (con modo desarrollo/producción)
// DELETE /api/gestion-usuarios/:id
router.delete('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const isDevelopment = process.env.NODE_ENV === 'development';

    console.log(`🗑️ Intentando eliminar usuario: ${id} (Modo: ${isDevelopment ? 'DESARROLLO' : 'PRODUCCIÓN'})`);

    // Verificar que el usuario existe
    const usuario = await prisma.usuario.findUnique({
      where: { id }
    });

    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    // No permitir eliminar al propio usuario admin
    if (id === req.usuario.id) {
      return res.status(400).json({
        success: false,
        message: 'No puedes eliminar tu propio usuario'
      });
    }

    // MODO DESARROLLO: Eliminar todo en cascada
    if (isDevelopment) {
      console.log('🛠️ MODO DESARROLLO: Eliminando usuario y sus formularios asociados...');

      try {
        // Crear array de promesas solo para tablas que existen
        const deleteOperations = [];

        // Verificar y agregar operaciones de eliminación
        const tablas = [
          { nombre: 'fRIProduccion', campo: 'usuarioId' },
          { nombre: 'fRIInventarios', campo: 'usuarioId' },
          { nombre: 'fRIParadas', campo: 'usuarioId' },
          { nombre: 'fRIEjecucion', campo: 'usuarioId' },
          { nombre: 'fRIMaquinaria', campo: 'usuarioId' },
          { nombre: 'fRIRegalias', campo: 'usuarioId' },
          { nombre: 'fRICapacidad', campo: 'usuarioId' },
          { nombre: 'fRIProyecciones', campo: 'usuarioId' },
          { nombre: 'fRIInventarioMaquinaria', campo: 'usuarioId' }
        ];

        // Eliminar formularios de cada tabla
        for (const tabla of tablas) {
          try {
            if (prisma[tabla.nombre]) {
              await prisma[tabla.nombre].deleteMany({ 
                where: { [tabla.campo]: id } 
              });
              console.log(`   ✓ ${tabla.nombre} limpiada`);
            }
          } catch (err) {
            console.log(`   ⚠️ Tabla ${tabla.nombre} no existe o ya está vacía`);
          }
        }

        // Finalmente, eliminar el usuario
        await prisma.usuario.delete({ where: { id } });

        console.log('✅ Usuario y sus formularios eliminados exitosamente (DESARROLLO)');

        return res.json({
          success: true,
          message: '✅ Usuario eliminado exitosamente'
        });

      } catch (deleteError) {
        console.error('❌ Error detallado:', deleteError);
        throw deleteError;
      }
    }

    // MODO PRODUCCIÓN: Solo eliminar si no tiene formularios
    console.log('🔒 MODO PRODUCCIÓN: Verificando formularios asociados...');

    // Contar formularios existentes
    let totalFormularios = 0;
    const tablas = [
      'fRIProduccion', 'fRIInventarios', 'fRIParadas', 'fRIEjecucion',
      'fRIMaquinaria', 'fRIRegalias', 'fRICapacidad', 'fRIProyecciones',
      'fRIInventarioMaquinaria'
    ];

    for (const tabla of tablas) {
      try {
        if (prisma[tabla]) {
          const count = await prisma[tabla].count({ where: { usuarioId: id } });
          totalFormularios += count;
        }
      } catch (err) {
        // Tabla no existe, continuar
      }
    }

    if (totalFormularios > 0) {
      return res.status(400).json({
        success: false,
        message: `No se puede eliminar: el usuario tiene ${totalFormularios} formulario(s) asociado(s)`
      });
    }

    // Eliminar usuario
    await prisma.usuario.delete({ where: { id } });

    console.log('✅ Usuario eliminado exitosamente (PRODUCCIÓN)');

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });

  } catch (error) {
    console.error('❌ Error completo al eliminar usuario:', error);
    console.error('Stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Error al eliminar usuario',
      error: error.message,
      detalles: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

module.exports = router;