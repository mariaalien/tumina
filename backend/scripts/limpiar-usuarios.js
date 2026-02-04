// backend/scripts/limpiar-usuarios.js
const { PrismaClient } = require('@prisma/client');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function limpiarUsuarios() {
  console.log('\n🗑️  Este script eliminará:');
  console.log('   • Todos los usuarios');
  console.log('   • Todos los formularios FRI\n');

  rl.question('¿Continuar? (escribe "SI" para confirmar): ', async (respuesta) => {
    if (respuesta.toUpperCase() !== 'SI') {
      console.log('\n✅ Operación cancelada.\n');
      rl.close();
      process.exit(0);
    }

    try {
      console.log('\n🗑️  Eliminando usuarios y formularios...\n');

      const resultado = await prisma.$transaction([
        prisma.fRIProduccion.deleteMany(),
        prisma.fRIInventarios.deleteMany(),
        prisma.fRIParadas.deleteMany(),
        prisma.fRIEjecucion.deleteMany(),
        prisma.fRIMaquinaria.deleteMany(),
        prisma.fRIRegalias.deleteMany(),
        prisma.fRICapacidad.deleteMany(),
        prisma.fRIProyecciones.deleteMany(),
        prisma.fRIInventarioMaquinaria.deleteMany(),
        prisma.usuario.deleteMany()
      ]);

      console.log('✅ Usuarios y formularios eliminados!\n');

    } catch (error) {
      console.error('\n❌ Error:', error);
    } finally {
      await prisma.$disconnect();
      rl.close();
    }
  });
}

limpiarUsuarios();