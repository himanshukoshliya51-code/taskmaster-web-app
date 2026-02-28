// State variables
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');
const statTotal = document.getElementById('stat-total');
const dateDisplay = document.getElementById('date-display');

// Modal Elements
const modal = document.getElementById('task-modal');
const addTaskBtn = document.getElementById('add-task-btn');
const closeModalBtn = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');
const taskForm = document.getElementById('task-form');
const modalTitle = document.getElementById('modal-title');

// Inputs
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title');
const taskDateInput = document.getElementById('task-date');
const taskPriorityInput = document.getElementById('task-priority');

// Controls
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');

// Initialize App
function init() {
    updateDateDisplay();
    renderTasks();
    setupEventListeners();
}

function updateDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date().toLocaleDateString('en-US', options);
    dateDisplay.textContent = today;
}

// Event Listeners
function setupEventListeners() {
    // Modal controls
    addTaskBtn.addEventListener('click', openAddModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    
    // Close modal on outside click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Form submit
    taskForm.addEventListener('submit', handleFormSubmit);

    // Search
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });

    // Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });
}

// Modal Functions
function openAddModal() {
    modalTitle.textContent = 'Add New Task';
    taskForm.reset();
    taskIdInput.value = '';
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    taskDateInput.value = today;
    
    modal.classList.remove('hidden');
    setTimeout(() => taskTitleInput.focus(), 100);
}

function openEditModal(task) {
    modalTitle.textContent = 'Edit Task';
    taskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    taskDateInput.value = task.dueDate;
    taskPriorityInput.value = task.priority;
    
    modal.classList.remove('hidden');
    setTimeout(() => taskTitleInput.focus(), 100);
}

function closeModal() {
    modal.classList.add('hidden');
}

// CRUD Operations
function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = taskIdInput.value;
    const title = taskTitleInput.value.trim();
    const dueDate = taskDateInput.value;
    const priority = taskPriorityInput.value;
    
    if (!title || !dueDate) return;

    if (id) {
        // Edit existing
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], title, dueDate, priority };
        }
    } else {
        // Add new
        const newTask = {
            id: Date.now().toString(),
            title,
            dueDate,
            priority,
            completed: false,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }

    saveTasks();
    renderTasks();
    closeModal();
}

function toggleTaskStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    }
}

window.editTaskWrapper = function(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        openEditModal(task);
    }
}

window.deleteTaskWrapper = function(id) {
    deleteTask(id);
}

window.toggleTaskWrapper = function(id) {
    toggleTaskStatus(id);
}

// Data Management
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    updateStats();
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;

    statTotal.textContent = total;
    statCompleted.textContent = completed;
    statPending.textContent = pending;
}

// Helper: Check if date is today
function isToday(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

// Helper: Check if date is past
function isOverdue(dateString) {
    const date = new Date(dateString);
    date.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);
    return date < today;
}

// Helper: Format date for display
function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

// Rendering
function renderTasks() {
    updateStats();
    
    // Filter tasks
    let filteredTasks = tasks.filter(task => {
        // Search filter
        const matchesSearch = task.title.toLowerCase().includes(searchQuery);
        if (!matchesSearch) return false;

        // Category filter
        switch (currentFilter) {
            case 'today':
                return isToday(task.dueDate);
            case 'pending':
                return !task.completed;
            case 'completed':
                return task.completed;
            default:
                return true;
        }
    });

    // Sort tasks (pending first, then by date)
    filteredTasks.sort((a, b) => {
        if (a.completed === b.completed) {
            return new Date(a.dueDate) - new Date(b.dueDate);
        }
        return a.completed ? 1 : -1;
    });

    // Update UI
    if (filteredTasks.length === 0) {
        taskList.innerHTML = '';
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        taskList.innerHTML = filteredTasks.map(task => {
            const overdueClass = (!task.completed && isOverdue(task.dueDate)) ? 'overdue' : '';
            const overdueIcon = overdueClass ? '<i class="fas fa-exclamation-circle"></i>' : '<i class="far fa-calendar-alt"></i>';
            
            return `
                <li class="task-item ${task.completed ? 'completed' : ''}">
                    <label class="checkbox-wrapper">
                        <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskWrapper('${task.id}')">
                        <span class="checkmark"></span>
                    </label>
                    
                    <div class="task-content">
                        <div class="task-title" title="${task.title}">${task.title}</div>
                        <div class="task-meta">
                            <span class="task-date ${overdueClass}">
                                ${overdueIcon} ${formatDate(task.dueDate)}
                            </span>
                            <span class="priority-badge priority-${task.priority}">
                                ${task.priority}
                            </span>
                        </div>
                    </div>
                    
                    <div class="task-actions">
                        <button class="icon-btn edit" onclick="editTaskWrapper('${task.id}')" title="Edit Task">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="icon-btn delete" onclick="deleteTaskWrapper('${task.id}')" title="Delete Task">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </li>
            `;
        }).join('');
    }
}

// Run app
document.addEventListener('DOMContentLoaded', init);
