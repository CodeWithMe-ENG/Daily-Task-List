const taskForm = document.querySelector('#taskForm');
const taskTitle = document.querySelector('#taskTitle');
const taskDate = document.querySelector('#taskDate');
const taskPriority = document.querySelector('#taskPriority');
const taskNotes = document.querySelector('#taskNotes');
const taskSearch = document.querySelector('#taskSearch');
const filterPriority = document.querySelector('#filterPriority');
const taskList = document.querySelector('#taskList');
const scheduleList = document.querySelector('#scheduleList');
const archiveList = document.querySelector('#archiveList');
const noteInput = document.querySelector('#quickNote');
const noteForm = document.querySelector('#noteForm');
const noteList = document.querySelector('#noteList');
const completedCount = document.querySelector('#completedCount');
const pendingCount = document.querySelector('#pendingCount');
const waterCount = document.querySelector('#waterCount');
const waterReset = document.querySelector('#waterReset');
const waterAdd = document.querySelector('#waterAdd');
const waterRemove = document.querySelector('#waterRemove');
const themeToggle = document.querySelector('#themeToggle');
const alertBanner = document.querySelector('#alertBanner');
const clearCompletedBtn = document.querySelector('#clearCompleted');
const timerDisplay = document.querySelector('#timerDisplay');
const timerStart = document.querySelector('#timerStart');
const timerPause = document.querySelector('#timerPause');
const timerReset = document.querySelector('#timerReset');
const timerAdd5 = document.querySelector('#timerAdd5');
const timerAdd10 = document.querySelector('#timerAdd10');

let tasks = JSON.parse(localStorage.getItem('dailyHelperTasks') || '[]');
let notes = JSON.parse(localStorage.getItem('dailyHelperNotes') || '[]');
let waterGlasses = Number(localStorage.getItem('dailyHelperWater') || '0');
let currentTheme = localStorage.getItem('dailyHelperTheme') || 'light';
let tempAlertTimeout = null;
let tempAlertActive = false;
let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;

function ensureTaskDefaults(task) {
  return {
    priority: 'Medium',
    completed: false,
    createdAt: Date.now(),
    ...task,
  };
}

tasks = tasks.map(ensureTaskDefaults);

function saveState() {
  localStorage.setItem('dailyHelperTasks', JSON.stringify(tasks));
  localStorage.setItem('dailyHelperNotes', JSON.stringify(notes));
  localStorage.setItem('dailyHelperWater', String(waterGlasses));
  localStorage.setItem('dailyHelperTheme', currentTheme);
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getDueClass(dueDate) {
  const today = new Date().toISOString().slice(0, 10);
  if (!dueDate) return 'pill-later';
  if (dueDate < today) return 'pill-overdue';
  if (dueDate === today) return 'pill-today';
  return 'pill-later';
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showTemporaryAlert(message) {
  clearTimeout(tempAlertTimeout);
  tempAlertActive = true;
  alertBanner.textContent = message;
  alertBanner.classList.remove('hidden');
  tempAlertTimeout = setTimeout(() => {
    tempAlertActive = false;
    renderAlert();
  }, 8000);
}

function renderAlert() {
  if (tempAlertActive) return;
  const today = new Date().toISOString().slice(0, 10);
  const overdueCount = tasks.filter((task) => !task.completed && task.dueDate && task.dueDate < today).length;
  const todayCount = tasks.filter((task) => !task.completed && task.dueDate === today).length;

  if (overdueCount || todayCount) {
    const messages = [];
    if (overdueCount) messages.push(`${overdueCount} overdue task${overdueCount > 1 ? 's' : ''}`);
    if (todayCount) messages.push(`${todayCount} task${todayCount > 1 ? 's' : ''} due today`);
    alertBanner.textContent = `Reminder: ${messages.join(' and ')}.`;
    alertBanner.classList.remove('hidden');
  } else {
    alertBanner.classList.add('hidden');
  }
}

function renderTaskItem(task) {
  const item = document.createElement('li');
  item.className = 'task-item';
  if (task.completed) item.classList.add('completed');

  const details = document.createElement('div');
  details.className = 'task-details';

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const priorityPill = document.createElement('span');
  priorityPill.className = `pill pill-${task.priority.toLowerCase()}`;
  priorityPill.textContent = task.priority;
  meta.append(priorityPill);

  if (task.dueDate) {
    const duePill = document.createElement('span');
    duePill.className = `pill ${getDueClass(task.dueDate)}`;
    duePill.textContent = formatDate(task.dueDate);
    meta.append(duePill);
  }

  const subtitle = document.createElement('div');
  subtitle.className = 'task-subtitle';
  subtitle.textContent = task.notes || 'No notes';

  details.append(title, meta, subtitle);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const completeBtn = document.createElement('button');
  completeBtn.className = 'secondary';
  completeBtn.type = 'button';
  completeBtn.textContent = task.completed ? 'Undo' : 'Done';
  completeBtn.addEventListener('click', () => toggleTask(task.id));

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'danger';
  deleteBtn.type = 'button';
  deleteBtn.textContent = 'Del';
  deleteBtn.addEventListener('click', () => removeTask(task.id));

  actions.append(completeBtn, deleteBtn);
  item.append(details, actions);
  return item;
}

function renderTasks() {
  const query = taskSearch.value.trim().toLowerCase();
  const priorityFilter = filterPriority.value;
  const activeTasks = tasks
    .filter((task) => !task.completed)
    .filter((task) => {
      const matchesSearch = task.title.toLowerCase().includes(query) || task.notes.toLowerCase().includes(query);
      const matchesPriority = !priorityFilter || task.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    })
    .sort((a, b) => {
      const dateA = a.dueDate || '9999-12-31';
      const dateB = b.dueDate || '9999-12-31';
      return dateA.localeCompare(dateB) || b.priority.localeCompare(a.priority);
    });

  taskList.innerHTML = '';
  if (!activeTasks.length) {
    const message = query ? 'No matching active tasks.' : 'No active tasks yet. Add one to stay on track.';
    taskList.innerHTML = `<li class="note-item">${message}</li>`;
    return;
  }
  activeTasks.forEach((task) => taskList.appendChild(renderTaskItem(task)));
}

function renderArchive() {
  const completedTasks = tasks.filter((task) => task.completed).sort((a, b) => b.createdAt - a.createdAt);
  archiveList.innerHTML = '';
  if (!completedTasks.length) {
    archiveList.innerHTML = '<li class="note-item">No completed tasks archived yet.</li>';
    return;
  }
  completedTasks.forEach((task) => archiveList.appendChild(renderTaskItem(task)));
}

function renderSchedule() {
  const upcomingTasks = tasks
    .filter((task) => !task.completed && task.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  scheduleList.innerHTML = '';
  if (!upcomingTasks.length) {
    scheduleList.innerHTML = '<li class="note-item">No scheduled tasks. Add a due date to see your agenda.</li>';
    return;
  }

  upcomingTasks.forEach((task) => {
    const item = document.createElement('li');
    item.className = 'task-item';

    const details = document.createElement('div');
    details.className = 'task-details';

    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const subtitle = document.createElement('div');
    subtitle.className = 'task-subtitle';
    subtitle.textContent = `${formatDate(task.dueDate)} · ${task.priority} priority`;

    details.append(title, subtitle);
    item.append(details);
    scheduleList.appendChild(item);
  });
}

function renderNotes() {
  noteList.innerHTML = '';
  if (!notes.length) {
    noteList.innerHTML = '<li class="note-item">No quick notes yet. Capture an idea or reminder.</li>';
    return;
  }

  notes.forEach((note) => {
    const item = document.createElement('li');
    item.className = 'note-item';

    const text = document.createElement('div');
    text.textContent = note.text;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'danger';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Del';
    deleteBtn.addEventListener('click', () => removeNote(note.id));

    item.append(text, deleteBtn);
    noteList.appendChild(item);
  });
}

function updateStatus() {
  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.filter((task) => !task.completed).length;
  completedCount.textContent = String(completed);
  pendingCount.textContent = String(pending);
  waterCount.textContent = `${waterGlasses} / 8`;
  renderAlert();
}

function renderAll() {
  renderTasks();
  renderArchive();
  renderSchedule();
  renderNotes();
  updateStatus();
}

function addTask(title, dueDate, priority, notesText) {
  tasks.unshift({
    id: Date.now(),
    title,
    dueDate,
    priority,
    notes: notesText,
    completed: false,
    createdAt: Date.now(),
  });
  saveState();
  renderAll();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveState();
  renderAll();
}

function removeTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveState();
  renderAll();
}

function addNote(text) {
  notes.unshift({ id: Date.now(), text });
  saveState();
  renderNotes();
}

function removeNote(id) {
  notes = notes.filter((note) => note.id !== id);
  saveState();
  renderNotes();
}

function updateWater(amount) {
  waterGlasses = Math.max(0, Math.min(8, waterGlasses + amount));
  saveState();
  updateStatus();
}

function resetWater() {
  waterGlasses = 0;
  saveState();
  updateStatus();
}

function setTheme(mode) {
  currentTheme = mode;
  document.body.classList.toggle('dark-mode', mode === 'dark');
  themeToggle.textContent = mode === 'dark' ? 'Light mode' : 'Dark mode';
  saveState();
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerInterval = setInterval(() => {
    if (timerSeconds <= 0) {
      completeTimer();
      return;
    }
    timerSeconds -= 1;
    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  timerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer() {
  pauseTimer();
  timerSeconds = 25 * 60;
  updateTimerDisplay();
}

function completeTimer() {
  pauseTimer();
  showTemporaryAlert('Focus timer complete! Take a short break.');
  timerSeconds = 25 * 60;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(timerSeconds);
}

function addTimerMinutes(minutes) {
  timerSeconds = Math.max(0, timerSeconds + minutes * 60);
  updateTimerDisplay();
  showTemporaryAlert(`Added ${minutes} minutes to the timer.`);
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = taskTitle.value.trim();
  if (!title) return;
  addTask(title, taskDate.value, taskPriority.value, taskNotes.value.trim());
  taskTitle.value = '';
  taskDate.value = '';
  taskPriority.value = 'Medium';
  taskNotes.value = '';
});

noteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = noteInput.value.trim();
  if (!text) return;
  addNote(text);
  noteInput.value = '';
});

taskSearch.addEventListener('input', renderTasks);
filterPriority.addEventListener('change', renderTasks);
clearCompletedBtn.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.completed);
  saveState();
  renderAll();
});
waterAdd.addEventListener('click', () => updateWater(1));
waterRemove.addEventListener('click', () => updateWater(-1));
waterReset.addEventListener('click', resetWater);
themeToggle.addEventListener('click', () => setTheme(currentTheme === 'dark' ? 'light' : 'dark'));
timerStart.addEventListener('click', startTimer);
timerPause.addEventListener('click', pauseTimer);
timerReset.addEventListener('click', resetTimer);
timerAdd5.addEventListener('click', () => addTimerMinutes(5));
timerAdd10.addEventListener('click', () => addTimerMinutes(10));

setTheme(currentTheme);
updateTimerDisplay();
renderAll();
