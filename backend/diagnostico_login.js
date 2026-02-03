// =============================================================================
// 🔍 DIAGNÓSTICO DE LOGIN - TU MINA
// =============================================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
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

async function diagnosticarLogin() {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  🔍 DIAGNÓSTICO DE LOGIN - SISTEMA TU MINA          ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    const email = await pregunta('📧 Email del usuario: ');
    const password = await pregunta('🔑 Contraseña: ');
    
    rl.close();

    console.log('\n─'.repeat(60));
    console.log('🔍 Buscando usuario...\n');

    // Buscar usuario
    const usuario = await prisma.usuario.findUnique({
      where: { email }
    });

    if (!usuario) {
      console.log('❌ ERROR: Usuario no encontrado');
      console.log(`   Email buscado: ${email}`);
      console.log('\n💡 SOLUCIÓN:');
      console.log('   1. Verifica que el email esté escrito correctamente');
      console.log('   2. Ejecuta: node listar_usuarios.js');
      console.log('   3. Crea el usuario con: node crear_usuario_interactivo.js\n');
      return;
    }

    console.log('✅ Usuario encontrado:');
    console.log(`   Nombre: ${usuario.nombre}`);
    console.log(`   Email: ${usuario.email}`);
    console.log(`   Rol: ${usuario.rol}`);
    console.log(`   Activo: ${usuario.activo ? 'Sí ✓' : 'No ✗'}`);

    // Verificar estado
    if (!usuario.activo) {
      console.log('\n❌ ERROR: Usuario DESACTIVADO');
      console.log('   El usuario existe pero está inactivo');
      console.log('\n💡 SOLUCIÓN:');
      console.log('   Ejecuta: node eliminar_usuario.js');
      console.log('   Y selecciona la opción de REACTIVAR\n');
      return;
    }

    console.log('\n─'.repeat(60));
    console.log('🔐 Verificando contraseña...\n');

    // Verificar contraseña
    const passwordCorrecta = await bcrypt.compare(password, usuario.password);

    if (!passwordCorrecta) {
      console.log('❌ ERROR: Contraseña INCORRECTA');
      console.log('   El usuario existe pero la contraseña no coincide');
      console.log('\n💡 SOLUCIÓN:');
      console.log('   1. Verifica que escribiste bien la contraseña');
      console.log('   2. Si olvidaste la contraseña, cámbiala con:');
      console.log('      node cambiar_password.js\n');
      return;
    }

    console.log('✅ Contraseña CORRECTA\n');
    console.log('─'.repeat(60));
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  ✅ LOGIN DEBERÍA FUNCIONAR                          ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log('📊 RESUMEN:');
    console.log('─'.repeat(60));
    console.log('✅ Usuario existe en la base de datos');
    console.log('✅ Usuario está activo');
    console.log('✅ Contraseña es correcta');
    console.log('─'.repeat(60));

    console.log('\n🔍 SI AÚN ASÍ NO PUEDES HACER LOGIN, verifica:');
    console.log('');
    console.log('1. ¿El BACKEND está corriendo?');
    console.log('   → Debe estar en: http://localhost:5001 (o 5000)');
    console.log('   → Ejecuta: npm run dev (en la carpeta backend)');
    console.log('');
    console.log('2. ¿El FRONTEND está corriendo?');
    console.log('   → Debe estar en: http://localhost:3000');
    console.log('   → Ejecuta: npm run dev (en la carpeta frontend)');
    console.log('');
    console.log('3. ¿Hay errores en la CONSOLA del navegador?');
    console.log('   → Abre DevTools (F12) → Console');
    console.log('   → Intenta hacer login y copia el error');
    console.log('');
    console.log('4. ¿El puerto del backend es correcto?');
    console.log('   → Verifica en frontend que apunte al puerto correcto');
    console.log('');

  } catch (error) {
    console.error('\n❌ ERROR INESPERADO:');
    console.error('='.repeat(60));
    console.error(error);
    console.error('='.repeat(60));
  } finally {
    await prisma.$disconnect();
  }
}

diagnosticarLogin();
