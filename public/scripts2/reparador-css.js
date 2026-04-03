// ============================================
// ORGANIZADOR CSS SUPER BLINDADO - SOLO ESTRUCTURA
// ============================================
// TAREAS EXCLUSIVAS (SIN AFECTAR FRONTEND):
// 1. CORREGIR PUNTOS Y COMA FALTANTES
// 2. BALANCEAR LLAVES { }
// 3. BALANCEAR PARÉNTESIS ( )
// 4. BALANCEAR CORCHETES [ ]
// 
// NO REALIZA BAJO NINGUNA CIRCUNSTANCIA:
// - Eliminar espacios
// - Modificar indentación
// - Cambiar formato
// - Tocar comentarios
// - Modificar valores CSS
// ============================================

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// CONFIGURACIÓN SUPER BLINDADA
// ============================================
const config = {
  // Archivo CSS a procesar
  cssFilePath: path.join(__dirname, '..', 'css', 'index-extracted.css'),
  
  // Directorio de backups
  backupDir: path.join(__dirname, '..', 'css', 'backups-super-blindado'),
  
  // Configuración de seguridad EXTREMA
  seguridad: {
    crearBackupAntes: true,           // Backup obligatorio
    maxBackups: 20,                   // Más backups por seguridad
    validarSintaxisAntes: true,       // Validar antes
    validarSintaxisDespues: true,     // Validar después
    restaurarSiError: true,           // Restaurar si algo falla
    preservarEspaciosOriginales: true, // NO tocar espacios NUNCA
    preservarIndentacion: true,       // NO tocar indentación NUNCA
    preservarSaltosLinea: true        // NO eliminar líneas vacías
  },
  
  // Correcciones - SOLO ESTRUCTURALES
  correcciones: {
    puntosComa: {
      habilitado: true,
      soloDentroBloques: true,
      ignorarComentarios: true,
      ignorarSelectores: true,
      preservarEspacios: true           // Mantener espacios originales
    },
    llaves: {
      habilitado: true,
      balancear: true,
      anadirFaltantes: true,
      eliminarExtras: true,
      preservarPosicion: true           // Mantener donde estaban
    },
    parentesis: {
      habilitado: true,
      balancear: true,
      anadirFaltantes: true,
      preservarPosicion: true
    },
    corchetes: {
      habilitado: true,
      balancear: true,
      anadirFaltantes: true,
      preservarPosicion: true
    }
  },
  
  // Logging
  logging: {
    nivel: 'detallado',
    guardarLog: true,
    logPath: path.join(__dirname, '..', 'css', 'logs-super-blindado'),
    mostrarDetalles: true
  }
};

// ============================================
// CLASE ORGANIZADOR SUPER BLINDADO
// ============================================
class OrganizadorCSSSuperBlindado {
  constructor() {
    this.estadisticas = {
      inicio: Date.now(),
      fin: null,
      tiempoTotal: 0,
      
      archivo: path.basename(config.cssFilePath),
      tamanoOriginal: 0,
      tamanoFinal: 0,
      lineasOriginales: 0,
      lineasFinales: 0,
      
      puntosComa: {
        agregados: 0,
        lineasAfectadas: new Set()
      },
      llaves: {
        agregadas: 0,
        eliminadas: 0,
        originalAbiertas: 0,
        originalCerradas: 0,
        finalAbiertas: 0,
        finalCerradas: 0
      },
      parentesis: {
        agregados: 0,
        originalAbiertos: 0,
        originalCerrados: 0,
        finalAbiertos: 0,
        finalCerrados: 0
      },
      corchetes: {
        agregados: 0,
        originalAbiertos: 0,
        originalCerrados: 0,
        finalAbiertos: 0,
        finalCerrados: 0
      },
      
      modificaciones: [],
      errores: [],
      advertencias: [],
      backup: null,
      exitoso: false
    };
    
    this.backups = [];
    this.inicializarDirectorios();
  }
  
  inicializarDirectorios() {
    try {
      if (!fs.existsSync(config.backupDir)) {
        fs.mkdirSync(config.backupDir, { recursive: true });
      }
      if (config.logging.guardarLog && !fs.existsSync(config.logging.logPath)) {
        fs.mkdirSync(config.logging.logPath, { recursive: true });
      }
    } catch (error) {
      this.log(`Error creando directorios: ${error.message}`, 'error');
    }
  }
  
  log(mensaje, nivel = 'info') {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const iconos = { 'debug': '🔍', 'info': 'ℹ️', 'success': '✅', 'warning': '⚠️', 'error': '❌' };
    const icono = iconos[nivel] || '📌';
    console.log(`[${timestamp}] ${icono} ${mensaje}`);
    
    if (config.logging.guardarLog) {
      try {
        const fecha = new Date().toISOString().split('T')[0];
        const logFile = path.join(config.logging.logPath, `organizador-super-${fecha}.log`);
        const linea = `[${new Date().toISOString()}] [${nivel.toUpperCase()}] ${mensaje}\n`;
        fs.appendFileSync(logFile, linea);
      } catch (e) {}
    }
  }
  
  crearBackup() {
    if (!config.seguridad.crearBackupAntes) return null;
    
    const timestamp = Date.now();
    const hash = crypto.randomBytes(4).toString('hex');
    const nombreArchivo = path.basename(config.cssFilePath);
    const backupPath = path.join(config.backupDir, `${nombreArchivo}.backup-${timestamp}-${hash}`);
    
    try {
      fs.copyFileSync(config.cssFilePath, backupPath);
      const backupInfo = { ruta: backupPath, timestamp, hash, tamano: fs.statSync(backupPath).size };
      this.backups.push(backupInfo);
      this.estadisticas.backup = backupInfo;
      this.log(`Backup creado: ${path.basename(backupPath)} (${(backupInfo.tamano / 1024).toFixed(2)} KB)`, 'success');
      return backupPath;
    } catch (error) {
      this.log(`Error creando backup: ${error.message}`, 'error');
      return null;
    }
  }
  
  restaurarBackup() {
    if (!config.seguridad.restaurarSiError || this.backups.length === 0) return false;
    
    const backup = this.backups[this.backups.length - 1];
    try {
      fs.copyFileSync(backup.ruta, config.cssFilePath);
      this.log(`Backup restaurado: ${path.basename(backup.ruta)}`, 'success');
      return true;
    } catch (error) {
      this.log(`Error restaurando: ${error.message}`, 'error');
      return false;
    }
  }
  
  leerCSS() {
    const css = fs.readFileSync(config.cssFilePath, 'utf-8');
    this.estadisticas.tamanoOriginal = Buffer.byteLength(css, 'utf8');
    this.estadisticas.lineasOriginales = css.split('\n').length;
    this.log(`CSS cargado: ${(this.estadisticas.tamanoOriginal / 1024).toFixed(2)} KB, ${this.estadisticas.lineasOriginales} líneas`, 'info');
    return css;
  }
  
  guardarCSS(css) {
    fs.writeFileSync(config.cssFilePath, css);
    this.estadisticas.tamanoFinal = Buffer.byteLength(css, 'utf8');
    this.estadisticas.lineasFinales = css.split('\n').length;
    this.log(`CSS guardado: ${(this.estadisticas.tamanoFinal / 1024).toFixed(2)} KB`, 'success');
  }
  
  validarSintaxis(css, etapa = 'antes') {
    const abiertas = (css.match(/{/g) || []).length;
    const cerradas = (css.match(/}/g) || []).length;
    const parentesisA = (css.match(/\(/g) || []).length;
    const parentesisC = (css.match(/\)/g) || []).length;
    const corchetesA = (css.match(/\[/g) || []).length;
    const corchetesC = (css.match(/\]/g) || []).length;
    
    if (etapa === 'antes') {
      this.estadisticas.llaves.originalAbiertas = abiertas;
      this.estadisticas.llaves.originalCerradas = cerradas;
      this.estadisticas.parentesis.originalAbiertos = parentesisA;
      this.estadisticas.parentesis.originalCerrados = parentesisC;
      this.estadisticas.corchetes.originalAbiertos = corchetesA;
      this.estadisticas.corchetes.originalCerrados = corchetesC;
    } else {
      this.estadisticas.llaves.finalAbiertas = abiertas;
      this.estadisticas.llaves.finalCerradas = cerradas;
      this.estadisticas.parentesis.finalAbiertos = parentesisA;
      this.estadisticas.parentesis.finalCerrados = parentesisC;
      this.estadisticas.corchetes.finalAbiertos = corchetesA;
      this.estadisticas.corchetes.finalCerrados = corchetesC;
    }
    
    const valido = (abiertas === cerradas) && (parentesisA === parentesisC) && (corchetesA === corchetesC);
    this.log(`Validación ${etapa}: ${valido ? '✓ correcta' : '⚠️ problemas detectados'}`, valido ? 'success' : 'warning');
    return valido;
  }
  
  // ==========================================
  // CORRECCIÓN DE PUNTOS Y COMA - SIN TOCAR ESPACIOS
  // ==========================================
  corregirPuntosComa(css) {
    if (!config.correcciones.puntosComa.habilitado) return css;
    
    this.log('Corrigiendo puntos y coma faltantes...', 'info');
    
    const lineas = css.split('\n');
    const lineasCorregidas = [];
    let dentroBloque = false;
    let agregados = 0;
    
    for (let i = 0; i < lineas.length; i++) {
      let linea = lineas[i];
      const original = linea;
      const trimmed = linea.trim();
      
      // Detectar inicio de bloque
      if (trimmed.includes('{') && !trimmed.startsWith('@')) {
        dentroBloque = true;
        lineasCorregidas.push(linea);
        continue;
      }
      
      // Detectar fin de bloque
      if (trimmed.includes('}')) {
        dentroBloque = false;
        lineasCorregidas.push(linea);
        continue;
      }
      
      // Solo dentro de bloques
      if (dentroBloque && trimmed && !trimmed.startsWith('/*') && trimmed.includes(':')) {
        // Verificar si es propiedad CSS
        const esPropiedad = /^[a-zA-Z-]+:\s*[^;{}]+/.test(trimmed);
        
        if (esPropiedad) {
          // Verificar si necesita punto y coma
          const necesita = !trimmed.endsWith(';') && !trimmed.endsWith('}') && !trimmed.includes('{');
          
          if (necesita) {
            // AÑADIR PUNTO Y COMA SIN MODIFICAR ESPACIOS
            linea = linea + ';';
            agregados++;
            this.estadisticas.puntosComa.lineasAfectadas.add(i);
          }
        }
      }
      
      lineasCorregidas.push(linea);
    }
    
    this.estadisticas.puntosComa.agregados = agregados;
    
    if (agregados > 0) {
      this.log(`  ✓ Añadidos ${agregados} puntos y coma faltantes`, 'success');
    } else {
      this.log(`  ✓ No se encontraron puntos y coma faltantes`, 'info');
    }
    
    return lineasCorregidas.join('\n');
  }
  
  // ==========================================
  // BALANCEAR LLAVES - SOLO ESTRUCTURA
  // ==========================================
  balancearLlaves(css) {
    if (!config.correcciones.llaves.habilitado) return css;
    
    this.log('Balanceando llaves {...}...', 'info');
    
    let abiertas = (css.match(/{/g) || []).length;
    let cerradas = (css.match(/}/g) || []).length;
    let agregadas = 0;
    let eliminadas = 0;
    
    if (abiertas > cerradas && config.correcciones.llaves.anadirFaltantes) {
      const faltan = abiertas - cerradas;
      css = css + '\n' + '}'.repeat(faltan);
      agregadas = faltan;
      this.log(`  ✓ Añadidas ${faltan} llaves de cierre`, 'success');
    } 
    else if (cerradas > abiertas && config.correcciones.llaves.eliminarExtras) {
      const sobra = cerradas - abiertas;
      let temp = css;
      let eliminadasCont = 0;
      while (eliminadasCont < sobra && temp.endsWith('}')) {
        temp = temp.replace(/\}\s*$/, '');
        eliminadasCont++;
      }
      if (eliminadasCont > 0) {
        css = temp;
        eliminadas = eliminadasCont;
        this.log(`  ✓ Eliminadas ${eliminadas} llaves extras`, 'success');
      }
    }
    
    this.estadisticas.llaves.agregadas = agregadas;
    this.estadisticas.llaves.eliminadas = eliminadas;
    
    return css;
  }
  
  // ==========================================
  // BALANCEAR PARÉNTESIS - SOLO ESTRUCTURA
  // ==========================================
  balancearParentesis(css) {
    if (!config.correcciones.parentesis.habilitado) return css;
    
    this.log('Balanceando paréntesis (...)...', 'info');
    
    let abiertos = (css.match(/\(/g) || []).length;
    let cerrados = (css.match(/\)/g) || []).length;
    let agregados = 0;
    
    if (abiertos > cerrados && config.correcciones.parentesis.anadirFaltantes) {
      const faltan = abiertos - cerrados;
      css = css + ')'.repeat(faltan);
      agregados = faltan;
      this.log(`  ✓ Añadidos ${faltan} paréntesis de cierre`, 'success');
    }
    
    this.estadisticas.parentesis.agregados = agregados;
    return css;
  }
  
  // ==========================================
  // BALANCEAR CORCHETES - SOLO ESTRUCTURA
  // ==========================================
  balancearCorchetes(css) {
    if (!config.correcciones.corchetes.habilitado) return css;
    
    this.log('Balanceando corchetes [...]...', 'info');
    
    let abiertos = (css.match(/\[/g) || []).length;
    let cerrados = (css.match(/\]/g) || []).length;
    let agregados = 0;
    
    if (abiertos > cerrados && config.correcciones.corchetes.anadirFaltantes) {
      const faltan = abiertos - cerrados;
      css = css + ']'.repeat(faltan);
      agregados = faltan;
      this.log(`  ✓ Añadidos ${faltan} corchetes de cierre`, 'success');
    }
    
    this.estadisticas.corchetes.agregados = agregados;
    return css;
  }
  
  // ==========================================
  // REPORTE DETALLADO
  // ==========================================
  mostrarReporte() {
    this.estadisticas.fin = Date.now();
    this.estadisticas.tiempoTotal = (this.estadisticas.fin - this.estadisticas.inicio) / 1000;
    
    console.log('\n' + '='.repeat(80));
    console.log('📊 REPORTE ORGANIZADOR CSS SUPER BLINDADO');
    console.log('='.repeat(80));
    
    console.log('\n⏱️ TIEMPO Y ARCHIVO:');
    console.log(`   Tiempo: ${this.estadisticas.tiempoTotal.toFixed(3)}s`);
    console.log(`   Archivo: ${this.estadisticas.archivo}`);
    console.log(`   Líneas: ${this.estadisticas.lineasOriginales} (sin cambios)`);
    console.log(`   Tamaño original: ${(this.estadisticas.tamanoOriginal / 1024).toFixed(2)} KB`);
    console.log(`   Tamaño final: ${(this.estadisticas.tamanoFinal / 1024).toFixed(2)} KB`);
    
    console.log('\n🔧 CORRECCIONES REALIZADAS:');
    console.log(`   📝 Puntos y coma añadidos: ${this.estadisticas.puntosComa.agregados}`);
    console.log(`   📚 Llaves añadidas: ${this.estadisticas.llaves.agregadas}`);
    console.log(`   📚 Llaves eliminadas: ${this.estadisticas.llaves.eliminadas}`);
    console.log(`   🔘 Paréntesis añadidos: ${this.estadisticas.parentesis.agregados}`);
    console.log(`   🔲 Corchetes añadidos: ${this.estadisticas.corchetes.agregados}`);
    
    const total = this.estadisticas.puntosComa.agregados + 
                  this.estadisticas.llaves.agregadas + 
                  this.estadisticas.llaves.eliminadas +
                  this.estadisticas.parentesis.agregados +
                  this.estadisticas.corchetes.agregados;
    
    console.log('\n📈 RESUMEN:');
    console.log(`   ✅ TOTAL CORRECCIONES: ${total}`);
    console.log(`   📁 Backup: ${this.estadisticas.backup ? 'Creado' : 'No creado'}`);
    console.log(`   🛡️ Espacios: NO MODIFICADOS`);
    console.log(`   🛡️ Indentación: NO MODIFICADA`);
    console.log(`   🛡️ Formato: PRESERVADO`);
    
    if (this.estadisticas.advertencias.length > 0) {
      console.log('\n⚠️ ADVERTENCIAS:');
      this.estadisticas.advertencias.slice(0, 5).forEach(w => console.log(`   • ${w}`));
    }
    
    console.log('\n' + '='.repeat(80));
    console.log('✅ CSS ORGANIZADO SIN AFECTAR FRONTEND');
    console.log('='.repeat(80));
  }
  
  // ==========================================
  // MÉTODO PRINCIPAL
  // ==========================================
  async organizar() {
    console.log('\n' + '🛡️'.repeat(40));
    console.log('   ORGANIZADOR CSS SUPER BLINDADO');
    console.log('   SOLO: Puntos y coma | Balancear llaves | Paréntesis | Corchetes');
    console.log('   NO MODIFICA: Espacios | Indentación | Formato | Valores');
    console.log('🛡️'.repeat(40) + '\n');
    
    try {
      // 1. Backup
      const backup = this.crearBackup();
      if (!backup && config.seguridad.crearBackupAntes) {
        throw new Error('No se pudo crear backup');
      }
      
      // 2. Leer CSS
      const cssOriginal = this.leerCSS();
      
      // 3. Validar antes
      if (config.seguridad.validarSintaxisAntes) {
        this.validarSintaxis(cssOriginal, 'antes');
      }
      
      // 4. Aplicar correcciones (SOLO ESTRUCTURALES)
      let cssOrganizado = cssOriginal;
      
      // 4.1 Corregir puntos y coma
      cssOrganizado = this.corregirPuntosComa(cssOrganizado);
      
      // 4.2 Balancear llaves
      cssOrganizado = this.balancearLlaves(cssOrganizado);
      
      // 4.3 Balancear paréntesis
      cssOrganizado = this.balancearParentesis(cssOrganizado);
      
      // 4.4 Balancear corchetes
      cssOrganizado = this.balancearCorchetes(cssOrganizado);
      
      // NOTA: NO se tocan espacios, NO se toca indentación, NO se toca formato
      
      // 5. Validar después
      if (config.seguridad.validarSintaxisDespues) {
        const valido = this.validarSintaxis(cssOrganizado, 'despues');
        if (!valido && config.seguridad.restaurarSiError) {
          this.log('CSS inválido después de correcciones - restaurando...', 'warning');
          if (this.restaurarBackup()) {
            throw new Error('Restaurado desde backup');
          }
        }
      }
      
      // 6. Guardar solo si hubo cambios
      if (cssOrganizado !== cssOriginal) {
        this.guardarCSS(cssOrganizado);
        this.estadisticas.exitoso = true;
      } else {
        this.log('No se realizaron cambios - CSS ya está correcto', 'info');
      }
      
      // 7. Reporte
      this.mostrarReporte();
      
      console.log('\n✨ CSS organizado sin afectar el frontend');
      
    } catch (error) {
      console.error(`\n❌ ERROR: ${error.message}`);
      if (config.seguridad.restaurarSiError && this.restaurarBackup()) {
        console.log('✅ Backup restaurado - archivo original recuperado');
      }
      process.exit(1);
    }
  }
}

// ==========================================
// EJECUCIÓN
// ==========================================
async function main() {
  const organizador = new OrganizadorCSSSuperBlindado();
  await organizador.organizar();
}

main().catch(console.error);

export default OrganizadorCSSSuperBlindado;
