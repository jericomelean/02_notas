// --- PERSISTENCIA EN LOCALSTORAGE ---
function loadNotesFromStorage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            return [];
        }
    }

    // Notas de bienvenida para que se vea increíble desde el primer momento
    const defaultNotes = [
        {
            id: Date.now().toString(),
            title: '¡Bienvenido a Notas.app! 🎉',
            text: 'Aquí puedes escribir tus ideas, listas de compras 🛒 o recordatorios.\n\n• Haz clic en cualquier nota para editarla\n• Usa el botón de chincheta 📌 para fijar las importantes\n• ¡Diviértete agregando emojis y colores! ✨',
            color: 'bg-amber-50',
            pinned: true,
            updatedAt: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        },
        {
            id: (Date.now() + 1).toString(),
            title: 'Ideas para el fin de semana ☕',
            text: '1. Ver una buena película 🎬\n2. Salir a caminar un rato 🌳\n3. Probar una receta nueva 🍝\n4. Leer un capítulo del libro pendiente 📚',
            color: 'bg-sky-50',
            pinned: false,
            updatedAt: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        }
    ];

    saveNotesToStorage(defaultNotes);
    return defaultNotes;
}

function saveNotesToStorage(notesList) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notesList));
}