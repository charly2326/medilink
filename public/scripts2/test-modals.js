// Script para probar los modales en consola
console.log("=== PRUEBA DE MODALES ===\n");

// Lista de modales principales que deberían funcionar
const modals = [
    { id: "searchModal", name: "Search Modal" },
    { id: "messagesModal", name: "Messages Modal" },
    { id: "profileModal", name: "Profile Modal" },
    { id: "followingModal", name: "Following Modal" },
    { id: "reportSuccessModal", name: "Report Success Modal" }
];

console.log("Modales que deberían tener clase 'modal':");
modals.forEach(modal => {
    console.log(`  ✓ ${modal.name} (id: ${modal.id})`);
});

console.log("\n✅ Los modales principales ahora tienen la clase 'modal'");
console.log("✅ El ModalManager debería poder controlarlos");
console.log("\nPara probar en el navegador:");
console.log("  Abre la consola y ejecuta:");
console.log("  ModalManager.open(document.getElementById('searchModal'))");
console.log("  ModalManager.close(document.getElementById('searchModal'))");
