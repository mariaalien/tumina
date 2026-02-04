// backend/src/routes/titulosMineros.js
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { verificarToken, soloAdmin } = require('../middlewares/authMiddleware');

const prisma = new PrismaClient();

// Aplicar verificación de token
router.use(verificarToken);

// LISTAR títulos
router.get('/', soloAdmin, async (req, res) => {
  try {
    const titulos = await prisma.tituloMinero.findMany({
      orderBy: { numeroTitulo: 'asc' }
    });

    res.json({
      success: true,
      titulos,
      total: titulos.length
    });
  } catch (error) {
    console.error('Error al listar títulos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener títulos',
      error: error.message
    });
  }
});

// CREAR título
router.post('/', soloAdmin, async (req, res) => {
  try {
    const { numeroTitulo, municipio, codigoMunicipio, estado } = req.body;

    if (!numeroTitulo || !municipio) {
      return res.status(400).json({
        success: false,
        message: 'Número de título y municipio son obligatorios'
      });
    }

    // Verificar que no exista
    const existe = await prisma.tituloMinero.findUnique({
      where: { numeroTitulo }
    });

    if (existe) {
      return res.status(400).json({
        success: false,
        message: 'El número de título ya existe'
      });
    }

    const titulo = await prisma.tituloMinero.create({
      data: {
        numeroTitulo,
        municipio,
        codigoMunicipio: codigoMunicipio || null,
        estado: estado || 'ACTIVO'
      }
    });

    console.log('✅ Título minero creado:', titulo.numeroTitulo);

    res.status(201).json({
      success: true,
      message: 'Título minero creado exitosamente',
      titulo
    });
  } catch (error) {
    console.error('Error al crear título:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear título',
      error: error.message
    });
  }
});

// ELIMINAR título
router.delete('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const isDevelopment = process.env.NODE_ENV === 'development';

    // Contar usuarios asociados
    const usuariosAsociados = await prisma.usuario.count({
      where: { tituloMineroId: id }
    });

    if (usuariosAsociados > 0 && !isDevelopment) {
      return res.status(400).json({
        success: false,
        message: `No se puede eliminar: ${usuariosAsociados} usuario(s) asociado(s). En producción, no se permiten eliminaciones con dependencias.`
      });
    }

    // En desarrollo, eliminar en cascada
    if (isDevelopment && usuariosAsociados > 0) {
      console.log(`🛠️ DESARROLLO: Eliminando título y ${usuariosAsociados} usuarios asociados...`);
      
      // Primero eliminar usuarios (que a su vez eliminará formularios)
      const usuarios = await prisma.usuario.findMany({
        where: { tituloMineroId: id },
        select: { id: true }
      });

      for (const usuario of usuarios) {
        await prisma.$transaction([
          prisma.fRIProduccion.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIInventarios.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIParadas.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIEjecucion.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIMaquinaria.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIRegalias.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRICapacidad.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIProyecciones.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.fRIInventarioMaquinaria.deleteMany({ where: { usuarioId: usuario.id } }),
          prisma.usuario.delete({ where: { id: usuario.id } })
        ]);
      }
    }

    // Eliminar el título
    await prisma.tituloMinero.delete({ where: { id } });

    console.log('✅ Título minero eliminado');

    res.json({
      success: true,
      message: 'Título minero eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar título:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar título',
      error: error.message
    });
  }
});

module.exports = router;