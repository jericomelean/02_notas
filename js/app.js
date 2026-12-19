// --- ESTADO GLOBAL ---
let notes = [];
let currentFilter = 'all';
let selectedColor = COLORS[0].bg;
let isModalPinned = false;
let toastTimer;

// --- INICIALIZACIÓN ---
window.onload = function() {
    notes = loadNotesFromStorage();
    initEmojiPicker();
    initColorPicker();
    renderNotes();
};

// --- SELECTORES DEL MODAL ---
function initEmojiPicker() {
    const container = document.getElementById('emojiPicker');
    container.innerHTML = EMOJIS.map(emoji => `
        <button type="button" onclick="insertEmoji('${emoji}')" 
                class="w-8 h-8 rounded-lg hover:bg-white hover:shadow-sm flex items-center justify-center text-lg transition active:scale-90">
            ${emoji}
        </button>
    `).join('');
}

function initColorPicker() {
    const container = document.getElementById('colorPicker');
    container.innerHTML = COLORS.map(c => `
        <button type="button" onclick="selectColor('${c.bg}')" title="${c.name}"
                data-color="${c.bg}"
                class="color-dot w-6 h-6 rounded-full border-2 border-slate-300 shadow-sm transition hover:scale-110"
                style="background-color: ${c.hex};">
        </button>
    `).join('');
}

function insertEmoji(emoji) {
    const textarea = document.getElementById('noteText');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    textarea.value = text.substring(0, start) + emoji + text.substring(end);
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
}

function selectColor(bgClass) {
    selectedColor = bgClass;
    const modalContent = document.getElementById('modalContent');
    COLORS.forEach(c => modalContent.classList.remove(c.bg));
    modalContent.classList.add(bgClass);

    document.querySelectorAll('.color-dot').forEach(dot => {
        if (dot.dataset.color === bgClass) {
            dot.classList.add('ring-2', 'ring-indigo-500', 'ring-offset-1', 'scale-110');
        } else {
            dot.classList.remove('ring-2', 'ring-indigo-500', 'ring-offset-1', 'scale-110');
        }
    });
}

function toggleModalPin() {
    isModalPinned = !isModalPinned;
    updateModalPinUI();
}

function updateModalPinUI() {
    const btn = document.getElementById('pinToggleBtn');
    if (isModalPinned) {
        btn.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-100 text-amber-800 transition flex items-center gap-1.5';
        btn.innerHTML = '<i class="fa-solid fa-thumbtack"></i> Fijada';
    } else {
        btn.className = 'text-xs font-medium px-3 py-1.5 rounded-lg border border-black/10 hover:bg-black/5 transition flex items-center gap-1.5 text-slate-600';
        btn.innerHTML = '<i class="fa-solid fa-thumbtack"></i> Fijar';
    }
}

// --- RENDERIZADO ---
function setFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.className = 'filter-btn px-4 py-1.5 rounded-full text-sm font-medium bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition whitespace-nowrap';
    });
    const activeBtn = document.getElementById(`filter-${filter}`);
    activeBtn.className = 'filter-btn active px-4 py-1.5 rounded-full text-sm font-medium bg-slate-800 text-white shadow-sm transition whitespace-nowrap';
    renderNotes();
}

function renderNotes() {
    const grid = document.getElementById('notesGrid');
    const emptyState = document.getElementById('emptyState');
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    let filtered = notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchTerm) || note.text.toLowerCase().includes(searchTerm);
        const matchesFilter = currentFilter === 'all' || (currentFilter === 'pinned' && note.pinned);
        return matchesSearch && matchesFilter;
    });

    filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    document.getElementById('notesCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'nota' : 'notas'}`;

    if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        emptyState.classList.add('flex');
        return;
    }

    emptyState.classList.add('hidden');
    emptyState.classList.remove('flex');

    grid.innerHTML = filtered.map(note => {
        const colorObj = COLORS.find(c => c.bg === note.color) || COLORS[0];
        return `
        <article onclick="openModal('${note.id}')" 
                 class="note-card cursor-pointer rounded-2xl p-5 border ${colorObj.border} ${colorObj.bg} flex flex-col justify-between min-h-[180px] shadow-sm relative group">
            
            <div>
                <div class="flex items-start justify-between gap-2 mb-2">
                    <h3 class="font-bold text-slate-900 text-base leading-snug break-words flex-1">${escapeHtml(note.title) || '<span class="text-slate-400 italic font-normal">Sin título</span>'}</h3>
                    <button onclick="event.stopPropagation(); togglePin('${note.id}')" title="${note.pinned ? 'Desfijar' : 'Fijar nota'}"
                            class="w-7 h-7 rounded-full flex items-center justify-center transition ${note.pinned ? 'text-amber-500 bg-amber-100/80' : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-black/5'}">
                        <i class="fa-solid fa-thumbtack text-xs ${note.pinned ? 'rotate-45' : ''}"></i>
                    </button>
                </div>
                <p class="text-slate-700 text-sm whitespace-pre-wrap break-words leading-relaxed line-clamp-6">${escapeHtml(note.text)}</p>
            </div>

            <div class="flex items-center justify-between mt-5 pt-3 border-t border-black/5">
                <span class="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <i class="fa-regular fa-clock"></i> ${note.updatedAt}
                </span>
                <div class="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                    <button onclick="event.stopPropagation(); copyNote('${note.id}')" title="Copiar texto"
                            class="w-7 h-7 rounded-lg hover:bg-black/5 text-slate-500 hover:text-indigo-600 flex items-center justify-center transition">
                        <i class="fa-regular fa-copy text-xs"></i>
                    </button>
                    <button onclick="event.stopPropagation(); deleteNote('${note.id}')" title="Eliminar nota"
                            class="w-7 h-7 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition">
                        <i class="fa-regular fa-trash-can text-xs"></i>
                    </button>
                </div>
            </div>
        </article>
        `;
    }).join('');
}

// --- ACCIONES CRUD ---
function openModal(id = null) {
    const modal = document.getElementById('noteModal');
    const titleHeader = document.getElementById('modalTitle');
    const noteIdInput = document.getElementById('noteId');
    const noteTitleInput = document.getElementById('noteTitle');
    const noteTextInput = document.getElementById('noteText');

    if (id) {
        const note = notes.find(n => n.id === id);
        if (!note) return;
        titleHeader.innerHTML = '<i class="fa-solid fa-pen-to-square text-indigo-600"></i> Editar Nota';
        noteIdInput.value = note.id;
        noteTitleInput.value = note.title;
        noteTextInput.value = note.text;
        isModalPinned = note.pinned;
        selectColor(note.color || COLORS[0].bg);
    } else {
        titleHeader.innerHTML = '<i class="fa-solid fa-plus-circle text-indigo-600"></i> Nueva Nota';
        noteIdInput.value = '';
        noteTitleInput.value = '';
        noteTextInput.value = '';
        isModalPinned = false;
        selectColor(COLORS[0].bg);
    }

    updateModalPinUI();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => noteTitleInput.focus(), 100);
}

function closeModal() {
    const modal = document.getElementById('noteModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function saveNote() {
    const id = document.getElementById('noteId').value;
    const title = document.getElementById('noteTitle').value.trim();
    const text = document.getElementById('noteText').value.trim();

    if (!title && !text) {
        showToast('Escribe algo antes de guardar 😅', 'fa-circle-exclamation text-amber-400');
        return;
    }

    const nowStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

    if (id) {
        const index = notes.findIndex(n => n.id === id);
        if (index !== -1) {
            notes[index] = { ...notes[index], title, text, color: selectedColor, pinned: isModalPinned, updatedAt: nowStr };
            showToast('Nota actualizada ✨');
        }
    } else {
        notes.unshift({
            id: Date.now().toString(),
            title,
            text,
            color: selectedColor,
            pinned: isModalPinned,
            updatedAt: nowStr
        });
        showToast('¡Nota creada con éxito! 🎉');
    }

    saveNotesToStorage(notes);
    renderNotes();
    closeModal();
}

function deleteNote(id) {
    notes = notes.filter(n => n.id !== id);
    saveNotesToStorage(notes);
    renderNotes();
    showToast('Nota eliminada 🗑️', 'fa-trash-can text-rose-400');
}

function togglePin(id) {
    const note = notes.find(n => n.id === id);
    if (note) {
        note.pinned = !note.pinned;
        saveNotesToStorage(notes);
        renderNotes();
        showToast(note.pinned ? 'Nota fijada 📌' : 'Nota desfijada');
    }
}

function copyNote(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    const fullText = `${note.title ? note.title + '\n' : ''}${note.text}`;
    
    const temp = document.createElement('textarea');
    temp.value = fullText;
    document.body.appendChild(temp);
    temp.select();
    try {
        document.execCommand('copy');
        showToast('Texto copiado al portapapeles 📋');
    } catch (err) {
        showToast('No se pudo copiar', 'fa-circle-exclamation text-amber-400');
    }
    document.body.removeChild(temp);
}

// --- UTILIDADES ---
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, iconClass = 'fa-circle-check text-emerald-400') {
    const toast = document.getElementById('toast');
    document.getElementById('toastMessage').textContent = message;
    document.getElementById('toastIcon').className = `fa-solid ${iconClass}`;
    
    toast.classList.remove('hidden');
    toast.classList.add('flex');
    
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
        toast.classList.remove('flex');
    }, 2500);
}

// Cerrar modal haciendo clic fuera
document.getElementById('noteModal').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});