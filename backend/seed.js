const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de la base de datos TU MINA...');
  console.log('='.repeat(60));

  // Limpiar datos existentes
  console.log('\n🗑️  Limpiando datos existentes...');
  await prisma.registroCicloProduccion.deleteMany({});
  await prisma.puntoReferencia.deleteMany({});
  await prisma.fRIProduccion.deleteMany({});
  await prisma.fRIInventarios.deleteMany({});
  await prisma.fRIParadas.deleteMany({});
  await prisma.fRIEjecucion.deleteMany({});
  await prisma.fRIMaquinaria.deleteMany({});
  await prisma.fRIRegalias.deleteMany({});
  await prisma.fRIInventarioMaquinaria.deleteMany({});
  await prisma.fRICapacidad.deleteMany({});
  await prisma.fRIProyecciones.deleteMany({});
  await prisma.usuario.deleteMany({});
  await prisma.tituloMinero.deleteMany({});
  console.log('✅ Datos limpiados');

  // Hashear contraseña
  const hashedPassword = await bcrypt.hash('password123', 10);

  // =========================================
  // 1. CREAR TÍTULOS MINEROS
  // =========================================
  console.log('\n📜 Creando títulos mineros...');
  
  const titulo1 = await prisma.tituloMinero.create({
    data: {
      numeroTitulo: 'HKJ-08051',
      municipio: 'Sogamoso',
      codigoMunicipio: '15759',
      estado: 'ACTIVO',
      fechaInicio: new Date('2020-01-15'),
      fechaVencimiento: new Date('2050-01-15'),
      observaciones: 'Título para extracción de oro - Zona norte'
    }
  });

  const titulo2 = await prisma.tituloMinero.create({
    data: {
      numeroTitulo: 'FGH-15421',
      municipio: 'La Jagua de Ibirico',
      codigoMunicipio: '20400',
      estado: 'ACTIVO',
      fechaInicio: new Date('2019-06-20'),
      fechaVencimiento: new Date('2049-06-20'),
      observaciones: 'Título para extracción de carbón - Sector sur'
    }
  });

  const titulo3 = await prisma.tituloMinero.create({
    data: {
      numeroTitulo: 'ABC-12345',
      municipio: 'Muzo',
      codigoMunicipio: '15455',
      estado: 'ACTIVO',
      fechaInicio: new Date('2021-03-10'),
      fechaVencimiento: new Date('2051-03-10'),
      observaciones: 'Título para extracción de esmeralda'
    }
  });

  console.log('✅ 3 títulos mineros creados');

  // =========================================
  // 2. CREAR USUARIOS
  // =========================================
  console.log('\n👥 Creando usuarios...');

  // ADMIN - Carlos Fajardo
  const admin = await prisma.usuario.create({
    data: {
      nombre: 'Carlos Fajardo',
      email: 'cfajardo@anm.gov.co',
      password: hashedPassword,
      rol: 'ADMIN',
      activo: true
    }
  });

  // SUPERVISOR
  const supervisor = await prisma.usuario.create({
    data: {
      nombre: 'Ana López Supervisor',
      email: 'alopez@mineria.com',
      password: hashedPassword,
      rol: 'SUPERVISOR',
      tituloMineroId: titulo1.id,
      activo: true
    }
  });

  // OPERADOR - Maria Rodriguez
  const operador1 = await prisma.usuario.create({
    data: {
      nombre: 'Maria Rodriguez',
      email: 'mrodriguez@mineria.com',
      password: hashedPassword,
      rol: 'OPERADOR',
      tituloMineroId: titulo1.id,
      activo: true
    }
  });

  // OPERADOR 2
  const operador2 = await prisma.usuario.create({
    data: {
      nombre: 'Pedro Gómez',
      email: 'pgomez@mineria.com',
      password: hashedPassword,
      rol: 'OPERADOR',
      tituloMineroId: titulo2.id,
      activo: true
    }
  });

  // OPERADOR 3
  const operador3 = await prisma.usuario.create({
    data: {
      nombre: 'Laura Martínez',
      email: 'lmartinez@mineria.com',
      password: hashedPassword,
      rol: 'OPERADOR',
      tituloMineroId: titulo3.id,
      activo: true
    }
  });

  console.log('✅ 5 usuarios creados');

  // =========================================
  // 3. CREAR PUNTOS DE REFERENCIA (GPS)
  // =========================================
  console.log('\n📍 Creando puntos de referencia GPS...');

  // Puntos para título 1 (Sogamoso - Oro)
  const puntoRecoleccion1 = await prisma.puntoReferencia.create({
    data: {
      nombre: 'Zona de Extracción Principal',
      tipo: 'RECOLECCION',
      tituloMineroId: titulo1.id,
      latitud: 5.7167,
      longitud: -72.9342,
      radioInfluenciaM: 100,
      descripcion: 'Punto principal de recolección de material',
      activo: true,
      orden: 1
    }
  });

  const puntoAcopio1 = await prisma.puntoReferencia.create({
    data: {
      nombre: 'Acopio Central',
      tipo: 'ACOPIO',
      tituloMineroId: titulo1.id,
      latitud: 5.7200,
      longitud: -72.9300,
      radioInfluenciaM: 150,
      descripcion: 'Zona de almacenamiento temporal',
      activo: true,
      orden: 2
    }
  });

  // Puntos para título 2 (La Jagua - Carbón)
  await prisma.puntoReferencia.create({
    data: {
      nombre: 'Frente de Carbón A',
      tipo: 'RECOLECCION',
      tituloMineroId: titulo2.id,
      latitud: 9.5598,
      longitud: -73.3333,
      radioInfluenciaM: 80,
      descripcion: 'Frente de explotación A',
      activo: true,
      orden: 1
    }
  });

  await prisma.puntoReferencia.create({
    data: {
      nombre: 'Patio de Acopio Principal',
      tipo: 'ACOPIO',
      tituloMineroId: titulo2.id,
      latitud: 9.5650,
      longitud: -73.3280,
      radioInfluenciaM: 200,
      descripcion: 'Patio principal de almacenamiento',
      activo: true,
      orden: 2
    }
  });

  console.log('✅ 4 puntos de referencia creados');

  // =========================================
  // 4. CREAR FORMULARIOS FRI
  // =========================================
  console.log('\n📝 Creando formularios FRI...');

  // FRI-01: PRODUCCIÓN
  await prisma.fRIProduccion.create({
    data: {
      fechaCorte: new Date('2024-12-31'),
      mineral: 'Oro',
      horasOperativas: 180.5,
      unidadMedida: 'kilogramos',
      cantidadProduccion: 125.75,
      masaUnitaria: 19.32,
      materialEntraPlanta: 1500.00,
      materialSalePlanta: 125.75,
      estado: 'APROBADO',
      observaciones: 'Producción del mes de diciembre 2024',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  await prisma.fRIProduccion.create({
    data: {
      fechaCorte: new Date('2025-01-15'),
      mineral: 'Oro',
      horasOperativas: 85.25,
      unidadMedida: 'kilogramos',
      cantidadProduccion: 52.30,
      masaUnitaria: 19.32,
      estado: 'ENVIADO',
      observaciones: 'Producción primera quincena enero 2025',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-02: INVENTARIOS
  await prisma.fRIInventarios.create({
    data: {
      fechaCorte: new Date('2024-12-31'),
      mineral: 'Oro',
      unidadMedida: 'kilogramos',
      inventarioInicialAcopio: 45.50,
      inventarioFinalAcopio: 38.25,
      ingresoAcopio: 125.75,
      salidaAcopio: 133.00,
      estado: 'APROBADO',
      observaciones: 'Inventario de cierre diciembre',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  await prisma.fRIInventarios.create({
    data: {
      fechaCorte: new Date('2025-01-15'),
      mineral: 'Carbón',
      unidadMedida: 'toneladas',
      inventarioInicialAcopio: 150.00,
      inventarioFinalAcopio: 125.50,
      ingresoAcopio: 500.00,
      salidaAcopio: 524.50,
      estado: 'BORRADOR',
      observaciones: 'Inventario en proceso',
      usuarioId: operador2.id,
      tituloMineroId: titulo2.id
    }
  });

  // FRI-03: PARADAS
  await prisma.fRIParadas.create({
    data: {
      fechaCorte: new Date('2025-01-10'),
      tipoParada: 'MANTENIMIENTO',
      fechaInicio: new Date('2025-01-08T08:00:00'),
      fechaFin: new Date('2025-01-10T17:00:00'),
      horasParadas: 57.0,
      motivo: 'Mantenimiento preventivo de maquinaria',
      observaciones: 'Cambio de aceites y revisión general',
      estado: 'APROBADO',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-04: EJECUCIÓN
  await prisma.fRIEjecucion.create({
    data: {
      fechaCorte: new Date('2025-01-15'),
      mineral: 'Oro',
      denominacionFrente: 'Frente Norte A',
      latitud: 5.71670000,
      longitud: -72.93420000,
      metodoExplotacion: 'Cielo Abierto',
      avanceEjecutado: 25.50,
      unidadMedidaAvance: 'metros',
      volumenEjecutado: 1250.75,
      estado: 'ENVIADO',
      observaciones: 'Avance según cronograma',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-05: MAQUINARIA
  await prisma.fRIMaquinaria.create({
    data: {
      fechaCorte: new Date('2025-01-15'),
      tipoMaquinaria: 'Retroexcavadora',
      cantidad: 3,
      horasOperacion: 240.0,
      capacidadTransporte: 1.5,
      unidadCapacidad: 'm³',
      estado: 'APROBADO',
      observaciones: 'Operación normal',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-06: REGALÍAS
  await prisma.fRIRegalias.create({
    data: {
      fechaCorte: new Date('2024-12-31'),
      mineral: 'Oro',
      cantidadExtraida: 125.75,
      unidadMedida: 'kilogramos',
      valorDeclaracion: 25680000.00,
      valorContraprestaciones: 1284000.00,
      resolucionUPME: 'UPME-2024-001',
      estado: 'APROBADO',
      observaciones: 'Declaración mensual diciembre',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-07: INVENTARIO MAQUINARIA
  await prisma.fRIInventarioMaquinaria.create({
    data: {
      fechaCorte: new Date('2025-01-01'),
      tipoMaquinaria: 'Retroexcavadora',
      marca: 'Caterpillar',
      modelo: '320D',
      a_oFabricacion: 2020,
      capacidad: 1.5,
      estadoOperativo: 'OPERATIVO',
      observaciones: 'En buen estado',
      estado: 'APROBADO',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-08: CAPACIDAD
  await prisma.fRICapacidad.create({
    data: {
      fechaCorte: new Date('2025-01-01'),
      areaProduccion: 'Zona Norte',
      tecnologiaUtilizada: 'Excavación hidráulica',
      capacidadInstalada: 500.0,
      unidadMedida: 'toneladas/mes',
      personalCapacitado: 25,
      certificaciones: 'ISO 9001, ISO 14001',
      observaciones: 'Capacidad operativa al 85%',
      estado: 'APROBADO',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  // FRI-09: PROYECCIONES
  await prisma.fRIProyecciones.create({
    data: {
      fechaCorte: new Date('2025-01-31'),
      metodoExplotacion: 'Cielo Abierto',
      mineral: 'Oro',
      capacidadExtraccion: 2000.0,
      capacidadTransporte: 1800.0,
      capacidadBeneficio: 1500.0,
      proyeccionTopografia: 'Avance norte 50m',
      densidadManto: 2.65,
      cantidadProyectada: 150.0,
      observaciones: 'Proyección trimestre 1 - 2025',
      estado: 'BORRADOR',
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id
    }
  });

  console.log('✅ 10 formularios FRI creados (uno de cada tipo)');

  // =========================================
  // 5. CREAR REGISTROS DE CICLOS GPS
  // =========================================
  console.log('\n🚛 Creando registros de ciclos de producción...');

  await prisma.registroCicloProduccion.create({
    data: {
      fecha: new Date('2025-01-15T08:30:00'),
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id,
      tipoMaquina: 'Volqueta',
      capacidadMaxM3: 8.0,
      numeroCiclo: 1,
      horaInicioCiclo: new Date('2025-01-15T08:30:00'),
      horaFinCiclo: new Date('2025-01-15T09:15:00'),
      duracionMinutos: 45.0,
      latitudInicio: 5.71670000,
      longitudInicio: -72.93420000,
      latitudFin: 5.72000000,
      longitudFin: -72.93000000,
      puntoRecoleccion: 'Zona de Extracción Principal',
      puntoAcopio: 'Acopio Central',
      distanciaRecorrida: 3.5,
      estadoCiclo: 'COMPLETADO',
      observaciones: 'Ciclo completado sin novedades'
    }
  });

  await prisma.registroCicloProduccion.create({
    data: {
      fecha: new Date('2025-01-15T09:30:00'),
      usuarioId: operador1.id,
      tituloMineroId: titulo1.id,
      tipoMaquina: 'Volqueta',
      capacidadMaxM3: 8.0,
      numeroCiclo: 2,
      horaInicioCiclo: new Date('2025-01-15T09:30:00'),
      horaFinCiclo: new Date('2025-01-15T10:10:00'),
      duracionMinutos: 40.0,
      latitudInicio: 5.71670000,
      longitudInicio: -72.93420000,
      latitudFin: 5.72000000,
      longitudFin: -72.93000000,
      puntoRecoleccion: 'Zona de Extracción Principal',
      puntoAcopio: 'Acopio Central',
      distanciaRecorrida: 3.5,
      estadoCiclo: 'COMPLETADO',
      observaciones: 'Segundo viaje del día'
    }
  });

  console.log('✅ 2 registros de ciclos creados');

  // =========================================
  // RESUMEN FINAL
  // =========================================
  console.log('\n' + '='.repeat(60));
  console.log('📊 RESUMEN DEL SEED:');
  console.log('='.repeat(60));
  console.log(`✅ Títulos Mineros: ${await prisma.tituloMinero.count()}`);
  console.log(`✅ Usuarios: ${await prisma.usuario.count()}`);
  console.log(`✅ Puntos de Referencia: ${await prisma.puntoReferencia.count()}`);
  console.log(`✅ FRI Producción: ${await prisma.fRIProduccion.count()}`);
  console.log(`✅ FRI Inventarios: ${await prisma.fRIInventarios.count()}`);
  console.log(`✅ FRI Paradas: ${await prisma.fRIParadas.count()}`);
  console.log(`✅ FRI Ejecución: ${await prisma.fRIEjecucion.count()}`);
  console.log(`✅ FRI Maquinaria: ${await prisma.fRIMaquinaria.count()}`);
  console.log(`✅ FRI Regalías: ${await prisma.fRIRegalias.count()}`);
  console.log(`✅ FRI Inv. Maquinaria: ${await prisma.fRIInventarioMaquinaria.count()}`);
  console.log(`✅ FRI Capacidad: ${await prisma.fRICapacidad.count()}`);
  console.log(`✅ FRI Proyecciones: ${await prisma.fRIProyecciones.count()}`);
  console.log(`✅ Registros de Ciclos: ${await prisma.registroCicloProduccion.count()}`);
  console.log('='.repeat(60));

  console.log('\n👥 USUARIOS DE PRUEBA:');
  console.log('='.repeat(60));
  console.log('🔑 ADMIN:');
  console.log('   Email: cfajardo@anm.gov.co');
  console.log('   Contraseña: password123');
  console.log('   Rol: ADMIN (acceso total)');
  console.log('');
  console.log('🔑 SUPERVISOR:');
  console.log('   Email: alopez@mineria.com');
  console.log('   Contraseña: password123');
  console.log('   Rol: SUPERVISOR (validación)');
  console.log('   Título: HKJ-08051 (Sogamoso)');
  console.log('');
  console.log('🔑 OPERADORES:');
  console.log('   Email: mrodriguez@mineria.com');
  console.log('   Contraseña: password123');
  console.log('   Rol: OPERADOR (captura)');
  console.log('   Título: HKJ-08051 (Sogamoso - Oro)');
  console.log('');
  console.log('   Email: pgomez@mineria.com');
  console.log('   Contraseña: password123');
  console.log('   Rol: OPERADOR');
  console.log('   Título: FGH-15421 (La Jagua - Carbón)');
  console.log('');
  console.log('   Email: lmartinez@mineria.com');
  console.log('   Contraseña: password123');
  console.log('   Rol: OPERADOR');
  console.log('   Título: ABC-12345 (Muzo - Esmeralda)');
  console.log('='.repeat(60));
  console.log('\n✨ Seed completado exitosamente! Base de datos lista para usar.\n');
}

main()
  .catch((e) => {
    console.error('\n❌ ERROR durante el seed:');
    console.error('='.repeat(60));
    console.error(e);
    console.error('='.repeat(60));
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
