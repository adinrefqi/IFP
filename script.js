// Data Management
let journals = JSON.parse(localStorage.getItem('ifp_journals')) || [];

// DOM Elements
const journalForm = document.getElementById('journalForm');
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');
const pageTitle = document.getElementById('pageTitle');
const historyTableBody = document.getElementById('historyTableBody');
const recentActivityEl = document.getElementById('recentActivity');

// Stats Elements
const totalUsageEl = document.getElementById('totalUsage');
const totalHoursEl = document.getElementById('totalHours');
const conditionGoodEl = document.getElementById('conditionGood');

// Date Init
document.getElementById('currentDate').textContent = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});
document.getElementById('usageDate').valueAsDate = new Date();

// --- MOBILE MENU TOGGLE ---
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

const toggleSidebar = () => {
    sidebar.classList.toggle('active');
    sidebarOverlay.classList.toggle('active');

    // Change icon
    const icon = menuToggle.querySelector('i');
    if (sidebar.classList.contains('active')) {
        icon.classList.remove('fa-bars');
        icon.classList.add('fa-times');
    } else {
        icon.classList.remove('fa-times');
        icon.classList.add('fa-bars');
    }
};

menuToggle.addEventListener('click', toggleSidebar);
sidebarOverlay.addEventListener('click', toggleSidebar);

// Close sidebar when nav item clicked on mobile
navItems.forEach(item => {
    item.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('active');
            sidebarOverlay.classList.remove('active');
            menuToggle.querySelector('i').classList.remove('fa-times');
            menuToggle.querySelector('i').classList.add('fa-bars');
        }
    });
});


// --- NAVIGATION ---
const switchView = (viewId) => {
    // Update Nav Activity
    navItems.forEach(item => {
        if (item.dataset.view === viewId) item.classList.add('active');
        else item.classList.remove('active');
    });

    // Update View Visibility
    views.forEach(view => {
        view.classList.remove('active');
        if (view.id === `view-${viewId}`) view.classList.add('active');
    });

    // Update Title
    const titles = {
        'dashboard': 'Dashboard Overview',
        'input': 'Input Jurnal Baru',
        'history': 'Riwayat Penggunaan Lengkap',
        'settings': 'Pengaturan Sistem'
    };
    pageTitle.textContent = titles[viewId] || 'IFP Jurnal';

    // Refresh data if needed
    if (viewId === 'history') renderHistoryTable();
    if (viewId === 'dashboard') updateDashboard();
};

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        switchView(item.dataset.view);
    });
});

// expose for html onclick
window.switchView = switchView;

// --- CRUD OPERATIONS ---

// Add Jurnal
journalForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const entry = {
        id: Date.now(),
        userName: document.getElementById('userName').value,
        subject: document.getElementById('subject').value,
        grade: document.getElementById('grade').value,
        date: document.getElementById('usageDate').value,
        startTime: document.getElementById('startTime').value,
        endTime: document.getElementById('endTime').value,
        condition: document.querySelector('input[name="condition"]:checked').value,
        notes: document.getElementById('notes').value
    };

    journals.unshift(entry); // Add to beginning
    saveData();

    alert('Jurnal berhasil disimpan!');
    journalForm.reset();
    document.getElementById('usageDate').valueAsDate = new Date(); // Reset date

    // Auto switch to dashboard
    switchView('dashboard');
});

// Delete Jurnal
const deleteJurnal = (id) => {
    if (confirm('Yakin ingin menghapus data ini?')) {
        journals = journals.filter(j => j.id !== id);
        saveData();
        renderHistoryTable();
        updateDashboard();
    }
};

// Save to LocalStorage
const saveData = () => {
    localStorage.setItem('ifp_journals', JSON.stringify(journals));
    updateDashboard();
};

// --- RENDERING ---

const calculateDuration = (start, end) => {
    if (!start || !end) return 0;
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);

    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diff < 0) diff += 24 * 60; // Handle overnight if needed

    return (diff / 60).toFixed(1); // Return hours
};

const renderHistoryTable = () => {
    historyTableBody.innerHTML = '';

    if (journals.length === 0) {
        historyTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center">Belum ada data jurnal</td></tr>';
        return;
    }

    journals.forEach(j => {
        const row = document.createElement('tr');
        const duration = calculateDuration(j.startTime, j.endTime);
        const conditionBadge = j.condition === 'normal'
            ? '<span class="badge success">Baik</span>'
            : '<span class="badge danger">Kendala</span>';

        row.innerHTML = `
            <td>${new Date(j.date).toLocaleDateString('id-ID')}</td>
            <td>${j.userName}</td>
            <td>${j.subject}</td>
            <td>${j.grade}</td>
            <td>${j.startTime} - ${j.endTime} (${duration} Jam)</td>
            <td>${conditionBadge}</td>
            <td>
                <button class="btn-text" style="color:var(--danger)" onclick="deleteJurnal(${j.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        historyTableBody.appendChild(row);
    });
};

const updateDashboard = () => {
    // 1. Stats
    totalUsageEl.textContent = journals.length;

    const totalHours = journals.reduce((sum, j) => sum + parseFloat(calculateDuration(j.startTime, j.endTime)), 0);
    totalHoursEl.textContent = totalHours.toFixed(1);

    const troubleCount = journals.filter(j => j.condition === 'kendala').length;
    const goodPercent = journals.length > 0
        ? ((journals.length - troubleCount) / journals.length * 100).toFixed(0)
        : 100;
    conditionGoodEl.textContent = `${goodPercent}%`;

    // 2. Recent Activity (Max 5)
    recentActivityEl.innerHTML = '';
    const recent = journals.slice(0, 5);

    if (recent.length === 0) {
        recentActivityEl.innerHTML = '<p style="color:var(--text-muted); text-align:center;">Belum ada aktivitas baru.</p>';
    } else {
        recent.forEach(j => {
            const initials = j.userName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

            recentActivityEl.innerHTML += `
                <div class="activity-item">
                    <div class="activity-avatar">${initials}</div>
                    <div class="activity-details">
                        <h4>${j.userName} <span style="font-weight:400; font-size:0.8rem">menggunakan di kelas ${j.grade}</span></h4>
                        <p>${j.subject} • ${j.startTime} - ${j.endTime}</p>
                    </div>
                    <div class="activity-time">
                        <span class="badge ${j.condition === 'normal' ? 'success' : 'danger'}">
                            ${j.condition === 'normal' ? 'Normal' : 'Kendala'}
                        </span>
                    </div>
                </div>
            `;
        });
    }
};

// Export to CSV
window.exportToCSV = () => {
    if (journals.length === 0) return alert('Tidak ada data untuk diexport');

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Tanggal,Nama Guru,Mata Pelajaran,Kelas,Mulai,Selesai,Kondisi,Catatan\n";

    journals.forEach(j => {
        const row = [
            j.date,
            `"${j.userName}"`, // Quote strings that might contain commas
            `"${j.subject}"`,
            j.grade,
            j.startTime,
            j.endTime,
            j.condition,
            `"${j.notes}"`
        ].join(",");
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ifp_journal_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

// Backup Data (JSON)
window.backupData = () => {
    if (journals.length === 0) return alert('Tidak ada data untuk dibackup.');

    const dataStr = JSON.stringify(journals, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `backup_ifp_journal_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

// Restore Data (JSON)
window.restoreData = () => {
    const fileInput = document.getElementById('restoreFile');
    const file = fileInput.files[0];

    if (!file) return alert('Silakan pilih file backup (.json) terlebih dahulu!');

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (Array.isArray(data)) {
                if (confirm(`Ditemukan ${data.length} data jurnal. Data saat ini akan digantikan. Lanjutkan?`)) {
                    journals = data;
                    saveData();
                    renderHistoryTable();
                    alert('Data berhasil dipulihkan!');
                    fileInput.value = ''; // Reset input
                    switchView('dashboard');
                }
            } else {
                alert('Format file tidak valid!');
            }
        } catch (error) {
            alert('Gagal membaca file backup. Pastikan file adalah JSON yang valid.');
            console.error(error);
        }
    };
    reader.readAsText(file);
};

// Clear Data
window.clearAllData = () => {
    if (confirm('PERINGATAN: Pasword Admin diperlukan (Konsep). Lanjutkan penghapusan seluruh data?')) {
        journals = [];
        saveData();
        renderHistoryTable();
        alert('Data berhasil direset.');
    }
};

// Init
window.deleteJurnal = deleteJurnal; // Expose global
updateDashboard();
