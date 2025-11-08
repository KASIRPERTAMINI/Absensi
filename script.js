// Data Initialization
class AttendanceApp {
    constructor() {
        this.currentPage = 'dashboard';
        this.init();
    }

    init() {
        this.initializeData();
        this.setupEventListeners();
        this.loadInitialData();
        this.showToast('Aplikasi Absensi Guru siap digunakan!', 'success');
    }

    // Data Structure
    initializeData() {
        if (!localStorage.getItem('classes')) {
            const classes = [];
            for (let i = 1; i <= 15; i++) {
                classes.push({
                    id: i,
                    name: `XII-${i}`
                });
            }
            localStorage.setItem('classes', JSON.stringify(classes));
        }
        
        if (!localStorage.getItem('students')) {
            localStorage.setItem('students', JSON.stringify([]));
        }
        
        if (!localStorage.getItem('attendance')) {
            localStorage.setItem('attendance', JSON.stringify([]));
        }

        if (!localStorage.getItem('settings')) {
            localStorage.setItem('settings', JSON.stringify({
                schoolName: 'SMA Negeri 1 Contoh',
                semester: 'ganjil',
                academicYear: '2024/2025'
            }));
        }
    }

    // Navigation
    setupEventListeners() {
        // Navigation links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.getAttribute('data-page');
                this.showPage(page);
                
                // Update active nav link
                document.querySelectorAll('.nav-link').forEach(item => {
                    item.classList.remove('active');
                });
                e.currentTarget.classList.add('active');
            });
        });
        
        // Quick actions
        document.querySelectorAll('.quick-actions .btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.currentTarget.getAttribute('data-page');
                this.showPage(page);
                
                // Update active nav link
                document.querySelectorAll('.nav-link').forEach(item => {
                    item.classList.remove('active');
                    if (item.getAttribute('data-page') === page) {
                        item.classList.add('active');
                    }
                });
            });
        });
        
        // Student management
        document.getElementById('addStudentBtn').addEventListener('click', () => this.showStudentModal());
        document.getElementById('importCsvBtn').addEventListener('click', () => this.importCSV());
        document.getElementById('classFilter').addEventListener('change', () => this.loadStudents());
        document.getElementById('saveStudentBtn').addEventListener('click', () => this.saveStudent());
        document.getElementById('cancelStudentBtn').addEventListener('click', () => this.hideStudentModal());
        document.getElementById('closeStudentModal').addEventListener('click', () => this.hideStudentModal());
        
        // Attendance
        document.getElementById('attendanceClass').addEventListener('change', () => this.loadAttendanceForm());
        document.getElementById('saveAttendanceBtn').addEventListener('click', () => this.saveAttendance());
        
        // Reports
        document.getElementById('generateReportBtn').addEventListener('click', () => this.generateReport());
        document.getElementById('exportReportBtn').addEventListener('click', () => this.exportReport());
        
        // Reset data
        document.getElementById('resetDataBtn').addEventListener('click', () => this.showResetModal());
        document.getElementById('cancelResetBtn').addEventListener('click', () => this.hideResetModal());
        document.getElementById('closeResetModal').addEventListener('click', () => this.hideResetModal());
        document.getElementById('confirmResetBtn').addEventListener('click', () => this.showFinalResetModal());
        document.getElementById('cancelFinalResetBtn').addEventListener('click', () => this.hideFinalResetModal());
        document.getElementById('closeFinalResetModal').addEventListener('click', () => this.hideFinalResetModal());
        document.getElementById('resetConfirmationInput').addEventListener('input', () => this.toggleFinalResetBtn());
        document.getElementById('finalResetBtn').addEventListener('click', () => this.resetAllData());

        // Update current date
        this.updateCurrentDate();
    }

    showPage(page) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => {
            p.classList.remove('active');
        });
        
        // Show selected page
        document.getElementById(page).classList.add('active');
        
        // Update page title
        const titles = {
            dashboard: 'Dashboard',
            students: 'Manajemen Siswa',
            attendance: 'Ambil Absensi',
            reports: 'Rekapan Absensi',
            settings: 'Pengaturan'
        };
        document.getElementById('pageTitle').textContent = titles[page];
        
        // Load page-specific data
        if (page === 'dashboard') {
            this.loadDashboardData();
        } else if (page === 'students') {
            this.loadStudents();
        } else if (page === 'reports') {
            document.getElementById('exportReportBtn').style.display = 'none';
        } else if (page === 'attendance') {
            this.updateCurrentDate();
        }

        this.currentPage = page;
    }

    loadInitialData() {
        this.loadDashboardData();
        this.loadClasses();
        this.loadStudents();
    }

    // Dashboard Functions
    loadDashboardData() {
        const students = this.getStudents();
        const attendance = this.getAttendance();
        
        // Today's date in YYYY-MM-DD format
        const today = new Date().toISOString().split('T')[0];
        
        // Filter today's attendance
        const todayAttendance = attendance.filter(a => a.date === today);
        
        // Count present and absent today
        const presentToday = todayAttendance.filter(a => a.status === 'Hadir').length;
        const absentToday = todayAttendance.filter(a => a.status !== 'Hadir').length;
        
        // Update dashboard stats
        document.getElementById('totalStudents').textContent = students.length;
        document.getElementById('presentToday').textContent = presentToday;
        document.getElementById('absentToday').textContent = absentToday;
        
        // Load recent activity
        this.loadRecentActivity();
    }

    loadRecentActivity() {
        const attendance = this.getAttendance();
        const students = this.getStudents();
        
        // Sort by date (newest first) and take latest 5
        const recent = attendance
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
        
        const activityContainer = document.getElementById('recentActivity');
        
        if (recent.length === 0) {
            activityContainer.innerHTML = '<p class="no-data">Tidak ada aktivitas terbaru.</p>';
            return;
        }
        
        let html = '';
        recent.forEach(item => {
            const student = students.find(s => s.id == item.studentId);
            if (student) {
                const date = new Date(item.date).toLocaleDateString('id-ID', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
                const statusClass = {
                    'Hadir': 'badge-success',
                    'Sakit': 'badge-warning',
                    'Izin': 'badge-info',
                    'Alfa': 'badge-danger'
                }[item.status];
                
                html += `
                    <div class="activity-item">
                        <div class="activity-info">
                            <strong>${student.name}</strong> - ${student.class}
                            <div class="activity-meta">${date}</div>
                        </div>
                        <span class="status-badge ${statusClass}">
                            ${this.getStatusIcon(item.status)} ${item.status}
                        </span>
                    </div>
                `;
            }
        });
        
        activityContainer.innerHTML = html;
    }

    getStatusIcon(status) {
        const icons = {
            'Hadir': '✅',
            'Sakit': '🤒',
            'Izin': '📝',
            'Alfa': '❌'
        };
        return icons[status] || '❓';
    }

    // Class Management
    loadClasses() {
        const classes = this.getClasses();
        
        // Populate class dropdowns
        const classSelectors = [
            'classFilter',
            'attendanceClass',
            'reportClass',
            'studentClass'
        ];
        
        classSelectors.forEach(selector => {
            const element = document.getElementById(selector);
            element.innerHTML = '<option value="">Pilih Kelas</option>';
            
            classes.forEach(cls => {
                const option = document.createElement('option');
                option.value = cls.id;
                option.textContent = cls.name;
                element.appendChild(option);
            });
        });
    }

    // Student Management
    loadStudents() {
        const students = this.getStudents();
        const classFilter = document.getElementById('classFilter').value;
        
        // Filter students by class if selected
        let filteredStudents = students;
        if (classFilter) {
            const className = this.getClassName(parseInt(classFilter));
            filteredStudents = students.filter(s => s.class === className);
        }
        
        const tbody = document.getElementById('studentsTableBody');
        
        if (filteredStudents.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--gray);">Tidak ada data siswa</td></tr>';
            return;
        }
        
        let html = '';
        filteredStudents.forEach((student, index) => {
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td><strong>${student.nis}</strong></td>
                    <td>${student.name}</td>
                    <td><span class="status-badge badge-info">${student.class}</span></td>
                    <td class="action-buttons">
                        <button class="btn btn-outline btn-sm" onclick="app.editStudent(${student.id})">✏️ Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="app.deleteStudent(${student.id})">🗑️ Hapus</button>
                    </td>
                </tr>
            `;
        });
        
        tbody.innerHTML = html;
    }

    showStudentModal() {
        document.getElementById('studentModalTitle').textContent = 'Tambah Siswa';
        document.getElementById('studentForm').reset();
        document.getElementById('studentId').value = '';
        document.getElementById('studentModal').classList.add('show');
    }

    hideStudentModal() {
        document.getElementById('studentModal').classList.remove('show');
    }

    editStudent(id) {
        const students = this.getStudents();
        const student = students.find(s => s.id == id);
        
        if (student) {
            document.getElementById('studentModalTitle').textContent = 'Edit Siswa';
            document.getElementById('studentId').value = student.id;
            document.getElementById('studentNIS').value = student.nis;
            document.getElementById('studentName').value = student.name;
            
            // Set class selection
            const classes = this.getClasses();
            const classOption = classes.find(c => c.name === student.class);
            if (classOption) {
                document.getElementById('studentClass').value = classOption.id;
            }
            
            document.getElementById('studentModal').classList.add('show');
        }
    }

    saveStudent() {
        const id = document.getElementById('studentId').value;
        const nis = document.getElementById('studentNIS').value.trim();
        const name = document.getElementById('studentName').value.trim();
        const classId = document.getElementById('studentClass').value;
        
        if (!nis || !name || !classId) {
            this.showToast('Harap lengkapi semua field!', 'error');
            return;
        }

        // Validate NIS format (numeric)
        if (!/^\d+$/.test(nis)) {
            this.showToast('NIS harus berupa angka!', 'error');
            return;
        }
        
        const className = this.getClassName(parseInt(classId));
        const students = this.getStudents();
        
        // Check for duplicate NIS
        if (students.some(s => s.nis === nis && s.id != id)) {
            this.showToast('NIS sudah terdaftar!', 'error');
            return;
        }
        
        if (id) {
            // Edit existing student
            const index = students.findIndex(s => s.id == id);
            if (index !== -1) {
                students[index] = {
                    ...students[index],
                    nis,
                    name,
                    class: className,
                    updatedAt: new Date().toISOString()
                };
            }
        } else {
            // Add new student
            const newId = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;
            students.push({
                id: newId,
                nis,
                name,
                class: className,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }
        
        this.saveStudents(students);
        this.hideStudentModal();
        this.loadStudents();
        this.loadDashboardData();
        
        this.showToast('Data siswa berhasil disimpan!', 'success');
    }

    deleteStudent(id) {
        if (confirm('Apakah Anda yakin ingin menghapus siswa ini?')) {
            let students = this.getStudents();
            const student = students.find(s => s.id == id);
            
            students = students.filter(s => s.id != id);
            this.saveStudents(students);
            
            // Also remove attendance records for this student
            let attendance = this.getAttendance();
            attendance = attendance.filter(a => a.studentId != id);
            this.saveAttendance(attendance);
            
            this.loadStudents();
            this.loadDashboardData();
            
            this.showToast(`Siswa ${student.name} berhasil dihapus!`, 'success');
        }
    }

    importCSV() {
        this.showToast('Fitur import CSV akan segera hadir!', 'warning');
    }

    getClassName(classId) {
        const classes = this.getClasses();
        const cls = classes.find(c => c.id == classId);
        return cls ? cls.name : '';
    }

    // Attendance Functions
    loadAttendanceForm() {
        const classId = document.getElementById('attendanceClass').value;
        
        if (!classId) {
            document.getElementById('attendanceForm').style.display = 'none';
            return;
        }
        
        const className = this.getClassName(parseInt(classId));
        const students = this.getStudents();
        const classStudents = students.filter(s => s.class === className);
        
        if (classStudents.length === 0) {
            document.getElementById('attendanceForm').style.display = 'none';
            this.showToast('Tidak ada siswa di kelas ini!', 'warning');
            return;
        }
        
        // Today's date in YYYY-MM-DD format
        const today = new Date().toISOString().split('T')[0];
        
        // Get today's attendance for this class
        const attendance = this.getAttendance();
        
        let html = '';
        classStudents.forEach(student => {
            // Check if attendance already exists for today
            const existing = attendance.find(a => a.studentId == student.id && a.date === today);
            const status = existing ? existing.status : 'Hadir';
            
            html += `
                <div class="attendance-item">
                    <div class="student-info">
                        <div class="student-name">${student.name}</div>
                        <div class="student-nis">NIS: ${student.nis} | Kelas: ${student.class}</div>
                    </div>
                    <div class="attendance-options">
                        <label class="attendance-option">
                            <input type="radio" name="attendance-${student.id}" value="Hadir" ${status === 'Hadir' ? 'checked' : ''}>
                            <span class="option-label hadir">Hadir</span>
                        </label>
                        <label class="attendance-option">
                            <input type="radio" name="attendance-${student.id}" value="Sakit" ${status === 'Sakit' ? 'checked' : ''}>
                            <span class="option-label sakit">Sakit</span>
                        </label>
                        <label class="attendance-option">
                            <input type="radio" name="attendance-${student.id}" value="Izin" ${status === 'Izin' ? 'checked' : ''}>
                            <span class="option-label izin">Izin</span>
                        </label>
                        <label class="attendance-option">
                            <input type="radio" name="attendance-${student.id}" value="Alfa" ${status === 'Alfa' ? 'checked' : ''}>
                            <span class="option-label alfa">Alfa</span>
                        </label>
                    </div>
                </div>
            `;
        });
        
        document.getElementById('attendanceList').innerHTML = html;
        document.getElementById('attendanceForm').style.display = 'block';
    }

    saveAttendance() {
        const classId = document.getElementById('attendanceClass').value;
        const className = this.getClassName(parseInt(classId));
        const students = this.getStudents();
        const classStudents = students.filter(s => s.class === className);
        
        // Today's date in YYYY-MM-DD format
        const today = new Date().toISOString().split('T')[0];
        
        let attendance = this.getAttendance();
        
        // Remove existing attendance for today for these students
        attendance = attendance.filter(a => !(a.date === today && classStudents.some(s => s.id == a.studentId)));
        
        // Add new attendance records
        classStudents.forEach(student => {
            const radio = document.querySelector(`input[name="attendance-${student.id}"]:checked`);
            if (radio) {
                const status = radio.value;
                
                attendance.push({
                    id: Date.now() + student.id, // Simple unique ID
                    studentId: student.id,
                    date: today,
                    status: status,
                    class: className,
                    timestamp: new Date().toISOString()
                });
            }
        });
        
        this.saveAttendance(attendance);
        
        this.showToast('Absensi berhasil disimpan!', 'success');
        this.loadDashboardData();
    }

    // Report Functions
    generateReport() {
        const classId = document.getElementById('reportClass').value;
        const period = document.getElementById('reportPeriod').value;
        
        if (!classId) {
            this.showToast('Pilih kelas terlebih dahulu!', 'warning');
            return;
        }
        
        const className = this.getClassName(parseInt(classId));
        const students = this.getStudents();
        const classStudents = students.filter(s => s.class === className);
        const attendance = this.getAttendance();
        
        // Filter by semester (for demo, we'll use all data)
        // In real implementation, filter by date range based on semester
        
        let html = `
            <div class="report-header">
                <h3>Rekapan Kelas ${className}</h3>
                <p>Semester ${period === 'ganjil' ? 'Ganjil' : 'Genap'} - Tahun Ajaran 2024/2025</p>
            </div>
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>Nama Siswa</th>
                            <th>Total Hadir</th>
                            <th>Total Sakit</th>
                            <th>Total Izin</th>
                            <th>Total Alfa</th>
                            <th>Persentase Kehadiran</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        classStudents.forEach((student, index) => {
            const studentAttendance = attendance.filter(a => a.studentId == student.id);
            
            const hadir = studentAttendance.filter(a => a.status === 'Hadir').length;
            const sakit = studentAttendance.filter(a => a.status === 'Sakit').length;
            const izin = studentAttendance.filter(a => a.status === 'Izin').length;
            const alfa = studentAttendance.filter(a => a.status === 'Alfa').length;
            
            const total = hadir + sakit + izin + alfa;
            const percentage = total > 0 ? Math.round((hadir / total) * 100) : 0;
            
            const percentageClass = percentage >= 80 ? 'badge-success' : 
                                  percentage >= 60 ? 'badge-warning' : 'badge-danger';
            
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td><strong>${student.name}</strong><br><small>NIS: ${student.nis}</small></td>
                    <td>${hadir}</td>
                    <td>${sakit}</td>
                    <td>${izin}</td>
                    <td>${alfa}</td>
                    <td><span class="status-badge ${percentageClass}">${percentage}%</span></td>
                </tr>
            `;
        });
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        document.getElementById('reportResults').innerHTML = html;
        document.getElementById('exportReportBtn').style.display = 'inline-block';
    }

    exportReport() {
        this.showToast('Fitur ekspor akan segera hadir!', 'warning');
        // In real implementation, generate and download Excel file
    }

    // Reset Data Functions
    showResetModal() {
        document.getElementById('resetModal').classList.add('show');
    }

    hideResetModal() {
        document.getElementById('resetModal').classList.remove('show');
    }

    showFinalResetModal() {
        this.hideResetModal();
        document.getElementById('finalResetModal').classList.add('show');
    }

    hideFinalResetModal() {
        document.getElementById('finalResetModal').classList.remove('show');
        document.getElementById('resetConfirmationInput').value = '';
        document.getElementById('finalResetBtn').disabled = true;
    }

    toggleFinalResetBtn() {
        const input = document.getElementById('resetConfirmationInput');
        const btn = document.getElementById('finalResetBtn');
        btn.disabled = input.value !== 'HAPUS';
    }

    resetAllData() {
        // Clear all data except classes and settings
        this.saveStudents([]);
        this.saveAttendance([]);
        
        this.hideFinalResetModal();
        
        // Reload data
        this.loadDashboardData();
        this.loadStudents();
        
        this.showToast('Semua data telah berhasil direset.', 'success');
    }

    // Utility Functions
    getStudents() {
        return JSON.parse(localStorage.getItem('students') || '[]');
    }

    saveStudents(students) {
        localStorage.setItem('students', JSON.stringify(students));
    }

    getAttendance() {
        return JSON.parse(localStorage.getItem('attendance') || '[]');
    }

    saveAttendance(attendance) {
        localStorage.setItem('attendance', JSON.stringify(attendance));
    }

    getClasses() {
        return JSON.parse(localStorage.getItem('classes') || '[]');
    }

    updateCurrentDate() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        document.getElementById('currentDate').textContent = 
            now.toLocaleDateString('id-ID', options);
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Data Getters
function getStudents() {
    return JSON.parse(localStorage.getItem('students') || '[]');
}

function saveStudents(students) {
    localStorage.setItem('students', JSON.stringify(students));
}

function getAttendance() {
    return JSON.parse(localStorage.getItem('attendance') || '[]');
}

function saveAttendance(attendance) {
    localStorage.setItem('attendance', JSON.stringify(attendance));
}

function getClasses() {
    return JSON.parse(localStorage.getItem('classes') || '[]');
}

// Initialize app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', function() {
    app = new AttendanceApp();
});

// Global functions for onclick events
function editStudent(id) {
    app.editStudent(id);
}

function deleteStudent(id) {
    app.deleteStudent(id);
}