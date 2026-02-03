// =============================================================================
// 🆕 CREAR USUARIO INTERACTIVO - TU MINA (VERSIÓN CORREGIDA)
// =============================================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const prisma = new PrismaClient();

// Crear interfaz para leer input del usuario
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Función auxiliar para hacer preguntas
const pregunta = (prompt) => {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
};

async function crearUsuarioInteractivo() {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  🆕 CREAR NUEVO USUARIO - SISTEMA TU MINA            ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // ========================================
    // 1. LISTAR TÍTULOS MINEROS DISPONIBLES
    // ========================================
    
    console.log('📜 TÍTULOS MINEROS DISPONIBLES:');
    console.log('─'.repeat(60));
    
    const titulos = await prisma.tituloMinero.findMany({
      select: {
        id: true,
        numeroTitulo: true,
        municipio: true,
        estado: true
      }
    });

    if (titulos.length === 0) {
      console.log('⚠️  No hay títulos mineros registrados');
    } else {
      titulos.forEach((t, i) => {
        console.log(`${i + 1}. ${t.numeroTitulo}`);
        console.log(`   ${t.municipio} (${t.estado})`);
      });
    }
    console.log('─'.repeat(60));
    console.log('');

    // ========================================
    // 2. SOLICITAR DATOS DEL USUARIO
    // ========================================
    
    const nombre = await pregunta('👤 Nombre completo: ');
    const email = await pregunta('📧 Email: ');
    const password = await pregunta('🔑 Contraseña: ');
    
    console.log('\n🔐 ROLES DISPONIBLES:');
    console.log('  1. ADMIN      - Control total del sistema');
    console.log('  2. SUPERVISOR - Aprobar/rechazar formularios');
    console.log('  3. OPERADOR   - Crear y editar formularios');
    
    const rolOpcion = await pregunta('\nSelecciona rol (1-3): ');
    
    const roles = {
      '1': 'ADMIN',
      '2': 'SUPERVISOR',
      '3': 'OPERADOR'
    };
    
    const rol = roles[rolOpcion];
    
    if (!rol) {
      console.log('❌ Opción inválida');
      rl.close();
      process.exit(1);
    }

    let tituloMineroId = null;
    
    if (rol !== 'ADMIN') {
      if (titulos.length > 0) {
        const tituloOpcion = await pregunta(`\n📜 Selecciona título minero (1-${titulos.length}): `);
        const tituloIndex = parseInt(tituloOpcion) - 1;
        
        if (tituloIndex >= 0 && tituloIndex < titulos.length) {
          tituloMineroId = titulos[tituloIndex].id;
        } else {
          console.log('⚠️  Opción inválida, continuando sin título');
        }
      } else {
        console.log('⚠️  No hay títulos disponibles, el usuario no tendrá título asignado');
      }
    }

    rl.close();

    // ========================================
    // 3. VALIDACIONES
    // ========================================
    
    console.log('\n🔍 Validando datos...');
    
    // Verificar email único
    const existente = await prisma.usuario.findUnique({
      where: { email }
    });

    if (existente) {
      console.log('❌ ERROR: El email ya está registrado');
      process.exit(1);
    }

    // ========================================
    // 4. CREAR USUARIO
    // ========================================
    
    console.log('🔐 Cifrando contraseña...');
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('💾 Guardando en la base de datos...');
    
    const usuario = await prisma.usuario.create({
      data: {
        nombre,
        email,
        password: hashedPassword,
        rol,
        activo: true,
        tituloMineroId
      },
      include: {
        tituloMinero: true
      }
    });

    // ========================================
    // 5. CONFIRMACIÓN
    // ========================================
    
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  ✅ ¡USUARIO CREADO EXITOSAMENTE!                    ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    console.log('📋 DATOS DEL USUARIO:');
    console.log('─'.repeat(60));
    console.log(`👤 Nombre:   ${usuario.nombre}`);
    console.log(`📧 Email:    ${usuario.email}`);
    console.log(`🔑 Rol:      ${usuario.rol}`);
    console.log(`✅ Activo:   ${usuario.activo ? 'Sí' : 'No'}`);
    
    if (usuario.tituloMinero) {
      console.log(`📜 Título:   ${usuario.tituloMinero.numeroTitulo}`);
      console.log(`   Ubicación: ${usuario.tituloMinero.municipio}`);
    } else {
      console.log(`📜 Título:   N/A (${rol === 'ADMIN' ? 'ADMIN sin título' : 'Sin asignar'})`);
    }
    
    console.log('─'.repeat(60));
    
    console.log('\n🎉 CREDENCIALES PARA LOGIN:');
    console.log(`   Email:      ${email}`);
    console.log(`   Contraseña: ${password}`);
    console.log('');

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

crearUsuarioInteractivo();
