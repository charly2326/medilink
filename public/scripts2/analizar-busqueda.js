
// analizar-busqueda.js
// Ejecutar: node analizar-busqueda.js

const fs = require('fs');
const path = require('path');

// Leer el archivo index.html
const htmlPath = path.join(__dirname, 'index.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');

console.log('🔍 ANALIZANDO SISTEMA DE BÚSQUEDA Y MODAL DE PERFIL\n');
console.log('=' .repeat(60));

// 1. Verificar existencia de elementos clave
console.log('\n📌 1. ELEMENTOS DEL MODAL DE PERFIL:');

const modalExists = htmlContent.includes('id="profileModal"');
console.log(`   - Modal de perfil: ${modalExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const profileNameExists = htmlContent.includes('class="profile-name"');
console.log(`   - .profile-name: ${profileNameExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const profileBioExists = htmlContent.includes('class="profile-bio"');
console.log(`   - .profile-bio: ${profileNameExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const profileAvatarExists = htmlContent.includes('class="profile-avatar-img"');
console.log(`   - .profile-avatar-img: ${profileAvatarExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

// 2. Verificar funciones de apertura de modal
console.log('\n📌 2. FUNCIONES DE APERTURA DE MODAL:');

const unifiedDragExists = htmlContent.includes('unifiedDragSystem');
console.log(`   - unifiedDragSystem: ${unifiedDragExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const openModalExists = htmlContent.includes('openModal');
console.log(`   - openModal function: ${openModalExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const closeModalExists = htmlContent.includes('closeModal');
console.log(`   - closeModal function: ${closeModalExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

// 3. Buscar la función openUserProfileModal
console.log('\n📌 3. FUNCIÓN openUserProfileModal:');

const openUserProfileModalExists = htmlContent.includes('function openUserProfileModal');
console.log(`   - Definición: ${openUserProfileModalExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

if (openUserProfileModalExists) {
  // Extraer la función
  const funcMatch = htmlContent.match(/function openUserProfileModal\([^)]*\)\s*\{([^}]+)\}/s);
  if (funcMatch) {
    console.log('   - Contenido de la función:');
    console.log(funcMatch[1].trim().substring(0, 300) + '...');
  }
}

// 4. Buscar la función handleUserClick
console.log('\n📌 4. FUNCIÓN handleUserClick:');

const handleUserClickExists = htmlContent.includes('function handleUserClick');
console.log(`   - Definición: ${handleUserClickExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

if (handleUserClickExists) {
  const funcMatch = htmlContent.match(/function handleUserClick\([^)]*\)\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}/s);
  if (funcMatch) {
    console.log('   - Contenido de la función:');
    console.log(funcMatch[1].trim().substring(0, 300) + '...');
    
    // Verificar si llama a openUserProfileModal
    const callsOpenProfile = funcMatch[1].includes('openUserProfileModal');
    console.log(`   - Llama a openUserProfileModal: ${callsOpenProfile ? '✅ SÍ' : '❌ NO'}`);
    
    const callsLoadAndOpen = funcMatch[1].includes('loadAndOpenUserProfile');
    console.log(`   - Llama a loadAndOpenUserProfile: ${callsLoadAndOpen ? '✅ SÍ' : '❌ NO'}`);
  }
}

// 5. Buscar la función renderSearchResults
console.log('\n📌 5. FUNCIÓN renderSearchResults:');

const renderSearchResultsExists = htmlContent.includes('function renderSearchResults');
console.log(`   - Definición: ${renderSearchResultsExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

if (renderSearchResultsExists) {
  const funcMatch = htmlContent.match(/function renderSearchResults\([^)]*\)\s*\{([\s\S]*?)(?=\nfunction|\n\/\*|\nconst|\nlet|\nvar|\nwindow\.|$)/);
  if (funcMatch) {
    const content = funcMatch[1];
    
    // Verificar si guarda los datos del usuario
    const savesUserData = content.includes('data-user=') || content.includes('item.userData');
    console.log(`   - Guarda datos de usuario en el elemento: ${savesUserData ? '✅ SÍ' : '❌ NO'}`);
    
    // Verificar el evento click
    const hasClickListener = content.includes('addEventListener') && content.includes('click');
    console.log(`   - Tiene event listener de click: ${hasClickListener ? '✅ SÍ' : '❌ NO'}`);
    
    // Verificar si pasa userData a handleUserClick
    const passesUserData = content.includes('handleUserClick') && content.includes('item.userData');
    console.log(`   - Pasa userData a handleUserClick: ${passesUserData ? '✅ SÍ' : '❌ NO'}`);
  }
}

// 6. Verificar si hay errores comunes
console.log('\n📌 6. POSIBLES ERRORES COMUNES:');

// Verificar si hay conflictos con el modal
const modalConflict = htmlContent.includes('profileModal') && !htmlContent.includes('unifiedDragSystem.openModal');
if (modalConflict) {
  console.log('   ⚠️ POSIBLE CONFLICTO: Modal existe pero no se usa unifiedDragSystem.openModal');
}

// Verificar si la función está definida pero no se usa
if (openUserProfileModalExists && !htmlContent.includes('openUserProfileModal(')) {
  console.log('   ⚠️ POSIBLE CONFLICTO: openUserProfileModal definida pero nunca llamada');
}

// Verificar si hay errores de sintaxis
const syntaxErrors = htmlContent.match(/catch\s*\([^)]*\)\s*\{[^}]*\}/g);
if (syntaxErrors && syntaxErrors.length > 10) {
  console.log(`   ⚠️ Hay ${syntaxErrors.length} bloques catch, revisar manejo de errores`);
}

// 7. Buscar el código de inicialización de búsqueda
console.log('\n📌 7. INICIALIZACIÓN:');

const searchInitialized = htmlContent.includes('initializeSearch()') || htmlContent.includes('searchSystem.initializeSearch');
console.log(`   - Búsqueda inicializada: ${searchInitialized ? '✅ SÍ' : '❌ NO'}`);

// 8. Extraer el HTML del modal de perfil
console.log('\n📌 8. ESTRUCTURA DEL MODAL DE PERFIL:');

const modalMatch = htmlContent.match(/<div id="profileModal"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<!--?.*profile-modal.*-->/);
if (modalMatch) {
  const modalHTML = modalMatch[0];
  console.log('   - Modal encontrado, primeros 500 caracteres:');
  console.log(modalHTML.substring(0, 500));
  
  // Verificar selectores dentro del modal
  const hasProfileName = modalHTML.includes('class="profile-name"');
  const hasProfileBio = modalHTML.includes('class="profile-bio"');
  const hasProfileAvatar = modalHTML.includes('class="profile-avatar-img"');
  
  console.log(`\n   - Dentro del modal:`);
  console.log(`     .profile-name: ${hasProfileName ? '✅' : '❌'}`);
  console.log(`     .profile-bio: ${hasProfileBio ? '✅' : '❌'}`);
  console.log(`     .profile-avatar-img: ${hasProfileAvatar ? '✅' : '❌'}`);
} else {
  console.log('   ❌ NO se encontró el modal de perfil en el HTML');
}

// 9. Verificar funciones de carga de datos
console.log('\n📌 9. FUNCIONES DE CARGA DE DATOS:');

const loadAndOpenExists = htmlContent.includes('function loadAndOpenUserProfile');
console.log(`   - loadAndOpenUserProfile: ${loadAndOpenExists ? '✅ EXISTE' : '❌ NO EXISTE'}`);

const firestoreImport = htmlContent.includes('collection(db, "users")') || htmlContent.includes('getDoc');
console.log(`   - Firestore functions disponibles: ${firestoreImport ? '✅ SÍ' : '❌ NO'}`);

// 10. Recomendaciones finales
console.log('\n' + '='.repeat(60));
console.log('\n📋 RECOMENDACIONES:');

if (!profileNameExists || !profileBioExists || !profileAvatarExists) {
  console.log('❌ 1. El modal de perfil NO tiene los selectores esperados:');
  console.log('   - Asegúrate de que el modal tenga: .profile-name, .profile-bio, .profile-avatar-img');
  console.log('   - O actualiza la función openUserProfileModal con los selectores correctos');
}

if (!openUserProfileModalExists) {
  console.log('❌ 2. La función openUserProfileModal NO está definida en el código');
  console.log('   - Agrega la función al archivo');
}

if (openUserProfileModalExists && !htmlContent.includes('unifiedDragSystem.openModal')) {
  console.log('⚠️ 3. La función openUserProfileModal no usa unifiedDragSystem.openModal');
  console.log('   - Actualiza la función para usar: window.unifiedDragSystem.openModal("profileModal")');
}

if (!loadAndOpenExists) {
  console.log('⚠️ 4. La función loadAndOpenUserProfile NO está definida');
  console.log('   - Agrega esta función para cargar usuarios cuando solo se tiene el UID');
}

if (handleUserClickExists && !htmlContent.includes('openUserProfileModal(')) {
  console.log('⚠️ 5. handleUserClick no llama a openUserProfileModal');
  console.log('   - Actualiza handleUserClick para que abra el modal correctamente');
}

console.log('\n✅ Para depurar en navegador, ejecuta en consola:');
console.log('   // Verificar si la función existe');
console.log('   console.log(window.searchSystem?.openUserProfileModal);');
console.log('   console.log(typeof window.searchSystem?.openUserProfileModal);');
console.log('   ');
console.log('   // Probar abrir modal manualmente');
console.log('   window.unifiedDragSystem?.openModal("profileModal");');
console.log('   ');
console.log('   // Simular clic en usuario');
console.log('   window.searchSystem?.openUserProfileModal({');
console.log('     name: "Test User",');
console.log('     photoURL: "https://ui-avatars.com/api/?name=Test",');
console.log('     bio: "Bio de prueba"');
console.log('   });');

console.log('\n' + '='.repeat(60));

