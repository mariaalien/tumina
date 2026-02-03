// =============================================================================
// 🗑️ ELIMINAR O DESACTIVAR USUARIO - TU MINA (VERSIÓN CORREGIDA)
// =============================================================================

const { PrismaClient } = require('@prisma/client');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const pregunta = (prompt) => {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
};

async function eliminarUsuario() {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  🗑️  ELIMINAR/DESACTIVAR USUARIO - TU MINA          ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // ========================================
    // 1. LISTAR USUARIOS ACTIVOS
    // ========================================
    
    console.log('👥 USUARIOS REGISTRADOS:');
    console.log('─'.repeat(60));
    
    const usuarios = await prisma.usuario.findMany({
      include: {
        tituloMinero: {
          select: {
            numeroTitulo: true,
            municipio: true
          }
        }
      },
      orderBy: {
        nombre: 'asc'
      }
    });

    if (usuarios.length === 0) {
      console.log('❌ No hay usuarios en el sistema');
      rl.close();
      process.exit(1);
    }

    usuarios.forEach((u, i) => {
      const emoji = u.rol === 'ADMIN' ? '👑' : u.rol === 'SUPERVISOR' ? '👨‍💼' : '👷';
      const estado = u.activo ? '✅' : '❌';
      console.log(`${i + 1}. ${emoji} ${estado} ${u.nombre}`);
      console.log(`   Email: ${u.email}`);
      console.log(`   Rol: ${u.rol}`);
      if (u.tituloMinero) {
        console.log(`   Título: ${u.tituloMinero.numeroTitulo} (${u.tituloMinero.municipio})`);
      }
      console.log('');
    });
    console.log('─'.repeat(60));

    // ========================================
    // 2. SELECCIONAR USUARIO
    // ========================================
    
    const seleccion = await pregunta(`\n👤 Selecciona usuario (1-${usuarios.length}): `);
    const usuarioIndex = parseInt(seleccion) - 1;
    
    if (usuarioIndex < 0 || usuarioIndex >= usuarios.length) {
      console.log('❌ Selección inválida');
      rl.close();
      process.exit(1);
    }
    
    const usuarioSeleccionado = usuarios[usuarioIndex];
    
    console.log(`\n⚠️  Usuario seleccionado: ${usuarioSeleccionado.nombre}`);
    console.log(`   Email: ${usuarioSeleccionado.email}`);
    console.log(`   Rol: ${usuarioSeleccionado.rol}`);

    // ========================================
    // 3. VERIFICAR DATOS RELACIONADOS
    // ========================================
    
    console.log('\n🔍 Verificando datos relacionados...');
    
    // Contar formularios del usuario
    const contadores = await Promise.all([
      prisma.fRIProduccion.count({ where: { usuarioId: usuarioSeleccionado.id } }),
      prisma.fRIInventarios.count({ where: { usuarioId: usuarioSeleccionado.id } }),
      prisma.fRIParadas.count({ where: { usuarioId: usuarioSeleccionado.id } }),
      prisma.fRIEjecucion.count({ where: { usuarioId: usuarioSeleccionado.id } }),
      prisma.fRIMaquinaria.count({ where: { usuarioId: usuarioSeleccionado.id } }),
      prisma.fRIRegalias.count({ where: { usuarioId: usuarioSeleccionado.id } }),
    ]);

    const totalFormularios = contadores.reduce((sum, count) => sum + count, 0);
    
    if (totalFormularios > 0) {
      console.log(`📊 El usuario tiene ${totalFormularios} formulario(s) registrado(s)`);
      console.log('   - FRI Producción: ' + contadores[0]);
      console.log('   - FRI Inventarios: ' + contadores[1]);
      console.log('   - FRI Paradas: ' + contadores[2]);
      console.log('   - FRI Ejecución: ' + contadores[3]);
      console.log('   - FRI Maquinaria: ' + contadores[4]);
      console.log('   - FRI Regalías: ' + contadores[5]);
    } else {
      console.log('✅ El usuario no tiene formularios registrados');
    }

    // ========================================
    // 4. OPCIONES DE ELIMINACIÓN
    // ========================================
    
    console.log('\n🎯 OPCIONES:');
    console.log('─'.repeat(60));
    console.log('1. DESACTIVAR usuario (RECOMENDADO)');
    console.log('   - El usuario no podrá hacer login');
    console.log('   - Se conservan todos sus datos');
    console.log('   - Se puede reactivar después');
    console.log('');
    console.log('2. ELIMINAR usuario DEFINITIVAMENTE (PELIGROSO)');
    console.log('   - Se elimina el usuario completamente');
    console.log('   - Sus formularios quedarán sin usuario asignado');
    console.log('   - NO SE PUEDE DESHACER');
    console.log('');
    console.log('0. CANCELAR y salir');
    console.log('─'.repeat(60));

    const opcion = await pregunta('\nSelecciona opción (0-2): ');

    // ========================================
    // 5. PROCESAR OPCIÓN
    // ========================================

    if (opcion === '0') {
      console.log('\n✅ Operación cancelada');
      rl.close();
      process.exit(0);
    }

    if (opcion === '1') {
      // DESACTIVAR
      if (!usuarioSeleccionado.activo) {
        console.log('\n⚠️  El usuario ya está desactivado');
        const reactivar = await pregunta('¿Deseas REACTIVARLO? (s/n): ');
        
        if (reactivar.toLowerCase() === 's') {
          await prisma.usuario.update({
            where: { id: usuarioSeleccionado.id },
            data: { activo: true, updatedAt: new Date() }
          });
          
          console.log('\n✅ Usuario REACTIVADO exitosamente');
          console.log(`   ${usuarioSeleccionado.nombre} puede hacer login nuevamente\n`);
        } else {
          console.log('\n✅ Operación cancelada\n');
        }
      } else {
        const confirmar = await pregunta('¿Confirmas DESACTIVAR este usuario? (s/n): ');
        
        if (confirmar.toLowerCase() === 's') {
          await prisma.usuario.update({
            where: { id: usuarioSeleccionado.id },
            data: { activo: false, updatedAt: new Date() }
          });
          
          console.log('\n╔════════════════════════════════════════════════════════╗');
          console.log('║  ✅ USUARIO DESACTIVADO EXITOSAMENTE                 ║');
          console.log('╚════════════════════════════════════════════════════════╝\n');
          console.log(`👤 ${usuarioSeleccionado.nombre} no podrá hacer login`);
          console.log('📊 Todos sus datos se conservan');
          console.log('🔄 Puedes reactivarlo ejecutando este script de nuevo\n');
        } else {
          console.log('\n✅ Operación cancelada\n');
        }
      }
      
    } else if (opcion === '2') {
      // ELIMINAR DEFINITIVAMENTE
      console.log('\n⚠️  ⚠️  ⚠️  ADVERTENCIA ⚠️  ⚠️  ⚠️');
      console.log('Esta acción NO SE PUEDE DESHACER');
      console.log('El usuario será eliminado PERMANENTEMENTE');
      
      if (totalFormularios > 0) {
        console.log(`\n⚠️  El usuario tiene ${totalFormularios} formulario(s)`);
        console.log('Sus formularios quedarán sin usuario asignado');
      }
      
      const confirmar1 = await pregunta('\n¿Estás SEGURA de eliminar este usuario? (escribe "ELIMINAR" para confirmar): ');
      
      if (confirmar1 === 'ELIMINAR') {
        const confirmar2 = await pregunta('¿Realmente deseas ELIMINAR PERMANENTEMENTE? (s/n): ');
        
        if (confirmar2.toLowerCase() === 's') {
          console.log('\n🗑️  Eliminando usuario...');
          
          await prisma.usuario.delete({
            where: { id: usuarioSeleccionado.id }
          });
          
          console.log('\n╔════════════════════════════════════════════════════════╗');
          console.log('║  ✅ USUARIO ELIMINADO PERMANENTEMENTE                ║');
          console.log('╚════════════════════════════════════════════════════════╝\n');
          console.log(`🗑️  ${usuarioSeleccionado.nombre} ha sido eliminado de la base de datos`);
          console.log('⚠️  Esta acción no se puede deshacer\n');
        } else {
          console.log('\n✅ Operación cancelada\n');
        }
      } else {
        console.log('\n✅ Operación cancelada (debes escribir exactamente "ELIMINAR")\n');
      }
      
    } else {
      console.log('\n❌ Opción inválida\n');
    }

    rl.close();

  } catch (error) {
    console.error('\n❌ ERROR:');
    console.error('='.repeat(60));
    console.error(error);
    console.error('='.repeat(60));
    rl.close();
  } finally {
    await prisma.$disconnect();
  }
}

// =============================================================================
// EJECUTAR
// =============================================================================

eliminarUsuario();
