// =============================================================================
// 👥 LISTAR TODOS LOS USUARIOS - TU MINA (VERSIÓN CORREGIDA)
// =============================================================================

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function listarUsuarios() {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  👥 USUARIOS REGISTRADOS - SISTEMA TU MINA           ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // Obtener todos los usuarios con sus títulos
    const usuarios = await prisma.usuario.findMany({
      include: {
        tituloMinero: {
          select: {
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

    if (usuarios.length === 0) {
      console.log('⚠️  No hay usuarios registrados en el sistema');
      return;
    }

    // Estadísticas por rol
    const estadisticas = usuarios.reduce((acc, u) => {
      acc[u.rol] = (acc[u.rol] || 0) + 1;
      return acc;
    }, {});

    console.log('📊 RESUMEN POR ROL:');
    console.log('─'.repeat(60));
    Object.entries(estadisticas).forEach(([rol, cantidad]) => {
      const emoji = rol === 'ADMIN' ? '👑' : rol === 'SUPERVISOR' ? '👨‍💼' : '👷';
      console.log(`${emoji} ${rol}: ${cantidad} usuario(s)`);
    });
    console.log(`📈 TOTAL: ${usuarios.length} usuario(s)\n`);

    // Listar cada usuario
    console.log('═'.repeat(60));
    
    usuarios.forEach((usuario, index) => {
      console.log(`\n${index + 1}. ${usuario.nombre}`);
      console.log('─'.repeat(60));
      console.log(`📧 Email:    ${usuario.email}`);
      console.log(`🔑 Rol:      ${usuario.rol}`);
      console.log(`✅ Activo:   ${usuario.activo ? 'Sí ✓' : 'No ✗'}`);
      console.log(`🆔 ID:       ${usuario.id}`);
      
      if (usuario.tituloMinero) {
        console.log(`📜 Título:   ${usuario.tituloMinero.numeroTitulo}`);
        console.log(`   Ubicación: ${usuario.tituloMinero.municipio} (${usuario.tituloMinero.estado})`);
      } else {
        console.log(`📜 Título:   ${usuario.rol === 'ADMIN' ? 'N/A (Administrador)' : 'Sin asignar'}`);
      }
      
      const fechaCreacion = new Date(usuario.createdAt).toLocaleString('es-CO');
      console.log(`📅 Creado:   ${fechaCreacion}`);
    });

    console.log('\n' + '═'.repeat(60));
    console.log('');

    // Usuarios inactivos
    const inactivos = usuarios.filter(u => !u.activo);
    if (inactivos.length > 0) {
      console.log(`⚠️  ${inactivos.length} usuario(s) inactivo(s):`);
      inactivos.forEach(u => {
        console.log(`   - ${u.nombre} (${u.email})`);
      });
      console.log('');
    }

  } catch (error) {
    console.error('\n❌ ERROR AL LISTAR USUARIOS:');
    console.error('='.repeat(60));
    console.error(error);
    console.error('='.repeat(60));
  } finally {
    await prisma.$disconnect();
  }
}

// =============================================================================
// EJECUTAR
// =============================================================================

listarUsuarios();
