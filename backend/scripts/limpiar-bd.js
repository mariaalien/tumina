// backend/scripts/limpiar-bd.js
const { PrismaClient } = require('@prisma/client');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function limpiarBaseDeDatos() {
  console.log('\n⚠️  ═══════════════════════════════════════════════════════');
  console.log('⚠️  ADVERTENCIA: Este script eliminará TODOS los datos');
  console.log('⚠️  ═══════════════════════════════════════════════════════\n');

  rl.question('¿Estás SEGURA de que quieres eliminar TODOS los datos? (escribe "SI" para confirmar): ', async (respuesta) => {
    if (respuesta.toUpperCase() !== 'SI') {
      console.log('\n✅ Operación cancelada. No se eliminó nada.\n');
      rl.close();
      process.exit(0);
    }

    try {
      console.log('\n🗑️  Eliminando todos los datos...\n');

      // Eliminar en orden correcto (por dependencias)
      const resultado = await prisma.$transaction([
        // 1. Formularios (dependen de usuarios y títulos)
        prisma.fRIProduccion.deleteMany(),
        prisma.fRIInventarios.deleteMany(),
        prisma.fRIParadas.deleteMany(),
        prisma.fRIEjecucion.deleteMany(),
        prisma.fRIMaquinaria.deleteMany(),
        prisma.fRIRegalias.deleteMany(),
        prisma.fRICapacidad.deleteMany(),
        prisma.fRIProyecciones.deleteMany(),
        prisma.fRIInventarioMaquinaria.deleteMany(),
        
        // 2. Puntos de actividad y referencias
        prisma.puntoReferencia.deleteMany(),
        
        // 3. Usuarios (dependen de títulos)
        prisma.usuario.deleteMany(),
        
        // 4. Títulos mineros (base)
        prisma.tituloMinero.deleteMany()
      ]);

      console.log('✅ Base de datos limpiada exitosamente!\n');
      console.log('📊 Registros eliminados:');
      resultado.forEach((res, index) => {
        const tablas = [
          'Producción', 'Inventarios', 'Paradas', 'Ejecución',
          'Maquinaria', 'Regalías', 'Capacidad', 'Proyecciones',
          'Inventario Maquinaria', 'Puntos Referencia', 'Usuarios', 'Títulos Mineros'
        ];
        console.log(`   ${tablas[index]}: ${res.count} registros`);
      });

      console.log('\n🎉 Base de datos completamente limpia!\n');

    } catch (error) {
      console.error('\n❌ Error al limpiar base de datos:', error);
    } finally {
      await prisma.$disconnect();
      rl.close();
    }
  });
}

limpiarBaseDeDatos();