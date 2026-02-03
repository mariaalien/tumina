// =============================================================================
// 🗺️ RUTAS DE PUNTOS DE ACTIVIDAD - BACKEND TU MINA
// =============================================================================

const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// =============================================================================
// MIDDLEWARE: Verificar autenticación
// =============================================================================
const authMiddleware = (req, res, next) => {
  // Este middleware debería estar definido en tu proyecto
  // Por ahora asumimos que req.usuario ya está disponible
  next();
};

// =============================================================================
// 1. REGISTRAR PUNTO DE ACTIVIDAD
// POST /api/actividad/punto
// =============================================================================
router.post('/punto', authMiddleware, async (req, res) => {
  try {
    console.log('📍 Registrando punto de actividad:', req.body);

    const {
      usuarioId,
      tituloMineroId,
      latitud,
      longitud,
      categoria,
      volumenM3,
      maquinaria,
      descripcion
    } = req.body;

    // Validaciones
    if (!usuarioId || !tituloMineroId || !latitud || !longitud || !categoria) {
      return res.status(400).json({
        success: false,
        message: 'Faltan campos obligatorios: usuarioId, tituloMineroId, latitud, longitud, categoria'
      });
    }

    // Crear punto usando Prisma
    const punto = await prisma.puntoActividad.create({
      data: {
        usuarioId,
        tituloMineroId,
        latitud: parseFloat(latitud),
        longitud: parseFloat(longitud),
        categoria,
        volumenM3: volumenM3 ? parseFloat(volumenM3) : null,
        maquinaria: maquinaria || null,
        descripcion: descripcion || null,
        fechaRegistro: new Date(),
      },
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            email: true
          }
        },
        tituloMinero: {
          select: {
            id: true,
            numeroTitulo: true,
            municipio: true
          }
        }
      }
    });

    console.log('✅ Punto registrado exitosamente:', punto);

    res.status(201).json({
      success: true,
      message: 'Punto registrado exitosamente',
      punto
    });

  } catch (error) {
    console.error('❌ Error registrando punto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar punto',
      error: error.message
    });
  }
});

// =============================================================================
// 2. OBTENER PUNTOS DE ACTIVIDAD
// GET /api/actividad/puntos/:tituloMineroId
// =============================================================================
router.get('/puntos/:tituloMineroId', authMiddleware, async (req, res) => {
  try {
    const { tituloMineroId } = req.params;
    const { fechaInicio, fechaFin, categoria, usuarioId } = req.query;

    console.log('📊 Obteniendo puntos para título:', tituloMineroId);

    const filtros = {
      tituloMineroId
    };

    if (fechaInicio && fechaFin) {
      filtros.fechaRegistro = {
        gte: new Date(fechaInicio),
        lte: new Date(fechaFin)
      };
    }

    if (categoria) {
      filtros.categoria = categoria;
    }

    if (usuarioId) {
      filtros.usuarioId = usuarioId;
    }

    const puntos = await prisma.puntoActividad.findMany({
      where: filtros,
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            email: true
          }
        }
      },
      orderBy: {
        fechaRegistro: 'desc'
      }
    });

    console.log(`✅ Encontrados ${puntos.length} puntos`);

    res.json({
      success: true,
      total: puntos.length,
      puntos
    });

  } catch (error) {
    console.error('❌ Error obteniendo puntos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener puntos',
      error: error.message
    });
  }
});

// =============================================================================
// 3. OBTENER ESTADÍSTICAS DE ACTIVIDAD
// GET /api/actividad/puntos/:tituloMineroId/estadisticas
// =============================================================================
router.get('/estadisticas/:tituloMineroId', async (req, res) => {
  try {
    const { tituloMineroId } = req.params;

    const puntos = await prisma.puntoActividad.findMany({
      where: { tituloMineroId },
      select: {
        categoria: true,
        volumenM3: true,
      }
    });

    const stats = {
      total: puntos.length,
      porCategoria: {
        extraccion: { cantidad: 0, volumen: 0 },
        acopio: { cantidad: 0, volumen: 0 },
        procesamiento: { cantidad: 0, volumen: 0 },
        inspeccion: { cantidad: 0, volumen: 0 },
      }
    };

    puntos.forEach(p => {
      if (stats.porCategoria[p.categoria]) {
        stats.porCategoria[p.categoria].cantidad += 1;
        stats.porCategoria[p.categoria].volumen += Number(p.volumenM3 || 0);
      }
    });

    res.json({ success: true, estadisticas: stats });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error calculando estadísticas',
      error: error.message
    });
  }
});

// =============================================================================
// 4. ELIMINAR PUNTO DE ACTIVIDAD
// DELETE /api/actividad/punto/:id
// =============================================================================
router.delete('/punto/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🗑️ Eliminando punto:', id);

    await prisma.puntoActividad.delete({
      where: { id }
    });

    console.log('✅ Punto eliminado');

    res.json({
      success: true,
      message: 'Punto eliminado exitosamente'
    });

  } catch (error) {
    console.error('❌ Error eliminando punto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar punto',
      error: error.message
    });
  }
});

module.exports = router;