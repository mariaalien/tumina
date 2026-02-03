// =============================================================================
// 👥 API DE GESTIÓN DE USUARIOS - BACKEND TU MINA (VERSIÓN CORREGIDA)
// Guardar como: backend/src/routes/gestionUsuarios.js
// =============================================================================

const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// =============================================================================
// MIDDLEWARE: Solo ADMIN puede acceder
// =============================================================================

const soloAdmin = (req, res, next) => {
  if (req.usuario.rol !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado. Solo administradores pueden gestionar usuarios.'
    });
  }
  next();
};

// =============================================================================
// 1. LISTAR TODOS LOS USUARIOS
// GET /api/gestion-usuarios
// =============================================================================

router.get('/', soloAdmin, async (req, res) => {
  try {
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

    // No enviar contraseñas al frontend
    const usuariosSinPassword = usuarios.map(u => {
      const { password, ...usuario } = u;
      return usuario;
    });

    // Estadísticas
    const estadisticas = usuarios.reduce((acc, u) => {
      acc[u.rol] = (acc[u.rol] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      usuarios: usuariosSinPassword,
      estadisticas,
      total: usuarios.length
    });

  } catch (error) {
    console.error('Error al listar usuarios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuarios',
      error: error.message
    });
  }
});

// =============================================================================
// 2. OBTENER UN USUARIO POR ID
// GET /api/gestion-usuarios/:id
// =============================================================================

router.get('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;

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

    // Contar formularios del usuario
    const formularios = {
      produccion: await prisma.fRIProduccion.count({ where: { usuarioId: id } }),
      inventarios: await prisma.fRIInventarios.count({ where: { usuarioId: id } }),
      paradas: await prisma.fRIParadas.count({ where: { usuarioId: id } }),
      ejecucion: await prisma.fRIEjecucion.count({ where: { usuarioId: id } }),
      maquinaria: await prisma.fRIMaquinaria.count({ where: { usuarioId: id } }),
      regalias: await prisma.fRIRegalias.count({ where: { usuarioId: id } })
    };

    const totalFormularios = Object.values(formularios).reduce((sum, count) => sum + count, 0);

    const { password, ...usuarioSinPassword } = usuario;

    res.json({
      success: true,
      usuario: usuarioSinPassword,
      formularios,
      totalFormularios
    });

  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuario',
      error: error.message
    });
  }
});

// =============================================================================
// 3. CREAR NUEVO USUARIO
// POST /api/gestion-usuarios
// =============================================================================

router.post('/', soloAdmin, async (req, res) => {
  try {
    const { nombre, email, password, rol, tituloMineroId } = req.body;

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
        message: 'Rol inválido. Debe ser ADMIN, SUPERVISOR u OPERADOR'
      });
    }

    // Verificar email único
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email }
    });

    if (usuarioExistente) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    // Validar título minero si no es ADMIN
    if (rol !== 'ADMIN' && tituloMineroId) {
      const tituloExiste = await prisma.tituloMinero.findUnique({
        where: { id: tituloMineroId }
      });

      if (!tituloExiste) {
        return res.status(400).json({
          success: false,
          message: 'El título minero especificado no existe'
        });
      }
    }

    // Cifrar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear usuario
    const nuevoUsuario = await prisma.usuario.create({
      data: {
        nombre,
        email,
        password: hashedPassword,
        rol,
        activo: true,
        tituloMineroId: rol === 'ADMIN' ? null : tituloMineroId
      },
      include: {
        tituloMinero: true
      }
    });

    const { password: _, ...usuarioSinPassword } = nuevoUsuario;

    res.status(201).json({
      success: true,
      message: 'Usuario creado exitosamente',
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('Error al crear usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear usuario',
      error: error.message
    });
  }
});

// =============================================================================
// 4. ACTUALIZAR USUARIO
// PUT /api/gestion-usuarios/:id
// =============================================================================

router.put('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, email, rol, activo, tituloMineroId } = req.body;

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

    // Validar rol
    if (rol) {
      const rolesValidos = ['ADMIN', 'SUPERVISOR', 'OPERADOR'];
      if (!rolesValidos.includes(rol)) {
        return res.status(400).json({
          success: false,
          message: 'Rol inválido'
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

    res.json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar usuario',
      error: error.message
    });
  }
});

// =============================================================================
// 5. CAMBIAR CONTRASEÑA
// PUT /api/gestion-usuarios/:id/password
// =============================================================================

router.put('/:id/password', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nuevaPassword } = req.body;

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

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente'
    });

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar contraseña',
      error: error.message
    });
  }
});

// =============================================================================
// 6. ACTIVAR/DESACTIVAR USUARIO
// PUT /api/gestion-usuarios/:id/toggle-estado
// =============================================================================

router.put('/:id/toggle-estado', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;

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

    res.json({
      success: true,
      message: `Usuario ${usuarioActualizado.activo ? 'activado' : 'desactivado'} exitosamente`,
      usuario: usuarioSinPassword
    });

  } catch (error) {
    console.error('Error al cambiar estado:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estado del usuario',
      error: error.message
    });
  }
});

// =============================================================================
// 7. ELIMINAR USUARIO
// DELETE /api/gestion-usuarios/:id
// =============================================================================

router.delete('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;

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

    // Eliminar usuario
    await prisma.usuario.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar usuario',
      error: error.message
    });
  }
});

// =============================================================================
// 8. OBTENER TÍTULOS MINEROS DISPONIBLES
// GET /api/gestion-usuarios/titulos/disponibles
// =============================================================================

router.get('/titulos/disponibles', soloAdmin, async (req, res) => {
  try {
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

    res.json({
      success: true,
      titulos
    });

  } catch (error) {
    console.error('Error al obtener títulos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener títulos mineros',
      error: error.message
    });
  }
});

module.exports = router;
