// =============================================================================
// 🔐 CAMBIAR CONTRASEÑA DE USUARIO - TU MINA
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

async function cambiarPassword() {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  🔐 CAMBIAR CONTRASEÑA - SISTEMA TU MINA            ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // ========================================
    // 1. LISTAR USUARIOS DISPONIBLES
    // ========================================
    
    console.log('👥 USUARIOS REGISTRADOS:');
    console.log('─'.repeat(60));
    
    const usuarios = await prisma.usuario.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true
      },
      orderBy: {
        nombre: 'asc'
      }
    });

    if (usuarios.length === 0) {
      console.log('❌ No hay usuarios activos en el sistema');
      rl.close();
      process.exit(1);
    }

    usuarios.forEach((u, i) => {
      const emoji = u.rol === 'ADMIN' ? '👑' : u.rol === 'SUPERVISOR' ? '👨‍💼' : '👷';
      console.log(`${i + 1}. ${emoji} ${u.nombre}`);
      console.log(`   Email: ${u.email}`);
      console.log(`   Rol: ${u.rol}\n`);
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
    
    console.log(`\n✅ Usuario seleccionado: ${usuarioSeleccionado.nombre}`);
    console.log(`   Email: ${usuarioSeleccionado.email}`);

    // ========================================
    // 3. SOLICITAR NUEVA CONTRASEÑA
    // ========================================
    
    const nuevaPassword = await pregunta('\n🔑 Nueva contraseña: ');
    const confirmarPassword = await pregunta('🔑 Confirmar contraseña: ');
    
    rl.close();

    if (nuevaPassword !== confirmarPassword) {
      console.log('\n❌ ERROR: Las contraseñas no coinciden');
      process.exit(1);
    }

    if (nuevaPassword.length < 6) {
      console.log('\n❌ ERROR: La contraseña debe tener al menos 6 caracteres');
      process.exit(1);
    }

    // ========================================
    // 4. ACTUALIZAR CONTRASEÑA
    // ========================================
    
    console.log('\n🔐 Cifrando contraseña...');
    const hashedPassword = await bcrypt.hash(nuevaPassword, 10);

    console.log('💾 Actualizando en la base de datos...');
    
    await prisma.usuario.update({
      where: { id: usuarioSeleccionado.id },
      data: { 
        password: hashedPassword,
        updatedAt: new Date()
      }
    });

    // ========================================
    // 5. CONFIRMACIÓN
    // ========================================
    
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  ✅ ¡CONTRASEÑA ACTUALIZADA EXITOSAMENTE!            ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    console.log('📋 INFORMACIÓN DEL USUARIO:');
    console.log('─'.repeat(60));
    console.log(`👤 Usuario:  ${usuarioSeleccionado.nombre}`);
    console.log(`📧 Email:    ${usuarioSeleccionado.email}`);
    console.log(`🔑 Rol:      ${usuarioSeleccionado.rol}`);
    console.log('─'.repeat(60));
    
    console.log('\n🎉 NUEVAS CREDENCIALES PARA LOGIN:');
    console.log(`   Email:      ${usuarioSeleccionado.email}`);
    console.log(`   Contraseña: ${nuevaPassword}`);
    console.log('');
    
    console.log('💡 TIP: Recomienda al usuario cambiar su contraseña después del primer login\n');

  } catch (error) {
    console.error('\n❌ ERROR AL CAMBIAR CONTRASEÑA:');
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

cambiarPassword();
