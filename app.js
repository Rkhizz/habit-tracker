// =============================================
//  HABIT TRACKER - app.js
//  All the logic: saving data, building the UI,
//  handling clicks — everything runs from here.
// =============================================

// -----------------------------------------------
// SECTION 1: UNDERSTANDING localStorage
// -----------------------------------------------
// localStorage is a built-in browser feature.
// It lets you SAVE data that stays even after
// you close the tab or restart the phone.
//
// It works like a dictionary:
//   localStorage.setItem('key', 'value')  — save
//   localStorage.getItem('key')           — load
//   localStorage.removeItem('key')        — delete
//
// But it can only store TEXT (strings), so we
// use JSON.stringify() to convert objects/arrays
// to text before saving, and JSON.parse() to
// convert them back when loading.
// -----------------------------------------------


// -----------------------------------------------
// SECTION 2: APP STATE
// Variables that hold the current app data
// -----------------------------------------------

// weekOffset = 0 means "current week"
// weekOffset = -1 means "last week"
// weekOffset = 1 means "next week"
let weekOffset = 0;

// This will hold all habits as an array of objects.
// Example: [ { id: 1, name: "Morning walk" }, ... ]
let habits = [];

// This holds all check data.
// Structure: { "habitId_weekKey_dayIndex": true/false }
// Example key: "1_2024-W20_0" = habit 1, week 20, Monday
let checks = {};


// -----------------------------------------------
// SECTION 3: LOAD SAVED DATA on page start
// -----------------------------------------------
// This runs once when the page first loads.
// It loads any previously saved data from localStorage.

function loadData() {
  // Try to load habits. If nothing saved yet, use empty array []
  const savedHabits = localStorage.getItem('ht_habits');
  habits = savedHabits ? JSON.parse(savedHabits) : [];

  // Try to load check data. If nothing saved, use empty object {}
  const savedChecks = localStorage.getItem('ht_checks');
  checks = savedChecks ? JSON.parse(savedChecks) : {};

  // Load the motivation text
  const savedMotivation = localStorage.getItem('ht_motivation');
  if (savedMotivation) {
    document.getElementById('motivation-text').value = savedMotivation;
  }

  // Load the goals
  const savedGoals = localStorage.getItem('ht_goals');
  if (savedGoals) {
    const goals = JSON.parse(savedGoals);
    document.getElementById('goal-1').value = goals[0] || '';
    document.getElementById('goal-2').value = goals[1] || '';
    document.getElementById('goal-3').value = goals[2] || '';
  }
}


// -----------------------------------------------
// SECTION 4: SAVE FUNCTIONS
// Call these whenever data changes
// -----------------------------------------------

function saveHabits() {
  // JSON.stringify converts array → text string for storage
  localStorage.setItem('ht_habits', JSON.stringify(habits));
}

function saveChecks() {
  localStorage.setItem('ht_checks', JSON.stringify(checks));
}

function saveMotivation() {
  // Read the textarea value and save it
  const text = document.getElementById('motivation-text').value;
  localStorage.setItem('ht_motivation', text);
}

function saveGoals() {
  // Read all three goal textareas and save as an array
  const goals = [
    document.getElementById('goal-1').value,
    document.getElementById('goal-2').value,
    document.getElementById('goal-3').value,
  ];
  localStorage.setItem('ht_goals', JSON.stringify(goals));
}


// -----------------------------------------------
// SECTION 5: WEEK HELPERS
// Functions to calculate dates for the current week
// -----------------------------------------------

// Returns the Monday date of the week based on weekOffset.
// weekOffset=0 → this week's Monday
// weekOffset=-1 → last week's Monday
function getWeekMonday(offset) {
  const today = new Date();
  // getDay() returns 0=Sunday, 1=Monday ... 6=Saturday
  // We adjust so Monday is day 0
  const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0, Tue=1...Sun=6
  const monday = new Date(today);
  // Move back to Monday of this week, then add offset weeks
  monday.setDate(today.getDate() - dayOfWeek + (offset * 7));
  monday.setHours(0, 0, 0, 0); // reset time to midnight
  return monday;
}

// Returns a unique key for a week, like "2024-W20"
// Used as part of the localStorage key for checks
function getWeekKey(monday) {
  const year = monday.getFullYear();
  // Calculate week number of the year
  const startOfYear = new Date(year, 0, 1);
  const weekNum = Math.ceil(((monday - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  return `${year}-W${weekNum}`;
}

// Formats a date object as "Apr 28" for display
function formatDate(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Returns array of 7 Date objects for Mon-Sun of the given week
function getWeekDays(monday) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }
  return days;
}

// Returns the unique key for a specific habit+week+day combo
// e.g. "3_2024-W20_2" = habit id 3, week 20 of 2024, Wednesday
function getCheckKey(habitId, weekKey, dayIndex) {
  return `${habitId}_${weekKey}_${dayIndex}`;
}


// -----------------------------------------------
// SECTION 6: RENDER (BUILD THE UI)
// This function reads the data and draws the table
// -----------------------------------------------

function render() {
  // --- Calculate which week we're showing ---
  const monday = getWeekMonday(weekOffset);
  const weekDays = getWeekDays(monday);
  const weekKey = getWeekKey(monday);
  const sunday = weekDays[6];

  // Update the week label text in the nav
  document.getElementById('week-label').textContent =
    `Week of ${formatDate(monday)} – ${formatDate(sunday)}`;

  // --- Build the day column headers (Mo, Tu, We...) ---
  const DAY_NAMES = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const headersEl = document.getElementById('day-headers');
  headersEl.innerHTML = ''; // clear old content

  DAY_NAMES.forEach(name => {
    const div = document.createElement('div');
    div.className = 'day-col-header';
    div.textContent = name;
    headersEl.appendChild(div);
  });

  // --- Build the habits list ---
  const listEl = document.getElementById('habits-list');
  listEl.innerHTML = ''; // clear old content

  if (habits.length === 0) {
    // Show a friendly message when no habits exist yet
    listEl.innerHTML = '<div class="empty-state">No habits yet. Add one above!</div>';
  } else {
    // Loop through each habit and create a row
    habits.forEach(habit => {
      const row = document.createElement('div');
      row.className = 'habit-row';

      // Habit name label
      const label = document.createElement('div');
      label.className = 'habit-label';
      label.textContent = habit.name;
      row.appendChild(label);

      // 7 checkboxes for each day
      const checksDiv = document.createElement('div');
      checksDiv.className = 'day-checks';

      for (let d = 0; d < 7; d++) {
        const key = getCheckKey(habit.id, weekKey, d);
        const isDone = checks[key] === true;

        const box = document.createElement('div');
        box.className = 'check-box' + (isDone ? ' done' : '');
        // Show a checkmark ✓ if done, empty if not
        box.textContent = isDone ? '✓' : '';

        // When clicked, toggle the check on/off
        // We use a closure to capture the correct 'key' and 'box'
        box.addEventListener('click', () => {
          // Toggle: if true → delete it, if false → set to true
          if (checks[key]) {
            delete checks[key];
            box.classList.remove('done');
            box.textContent = '';
          } else {
            checks[key] = true;
            box.classList.add('done');
            box.textContent = '✓';
          }
          // Save to localStorage immediately after each click
          saveChecks();
          // Update the progress bars below
          renderProgress(weekKey);
        });

        checksDiv.appendChild(box);
      }

      row.appendChild(checksDiv);

      // Delete button (×) to remove a habit
      const delBtn = document.createElement('button');
      delBtn.className = 'delete-btn';
      delBtn.textContent = '×';
      delBtn.title = 'Delete this habit';
      delBtn.addEventListener('click', () => {
        // Confirm before deleting
        if (confirm(`Delete "${habit.name}"? This removes all its data.`)) {
          deleteHabit(habit.id);
        }
      });

      row.appendChild(delBtn);
      listEl.appendChild(row);
    });
  }

  // Update the progress bars
  renderProgress(weekKey);
}


// -----------------------------------------------
// SECTION 7: PROGRESS BARS
// -----------------------------------------------

function renderProgress(weekKey) {
  const progressEl = document.getElementById('progress-list');
  progressEl.innerHTML = '';

  if (habits.length === 0) {
    progressEl.innerHTML = '<p style="font-size:13px;color:var(--text-hint)">Add habits to see progress.</p>';
    return;
  }

  habits.forEach(habit => {
    // Count how many days this week are checked
    let doneDays = 0;
    for (let d = 0; d < 7; d++) {
      const key = getCheckKey(habit.id, weekKey, d);
      if (checks[key]) doneDays++;
    }

    // Calculate percentage: doneDays out of 7
    const pct = Math.round((doneDays / 7) * 100);

    // Build the progress row HTML
    const row = document.createElement('div');
    row.className = 'progress-row';
    row.innerHTML = `
      <div class="progress-meta">
        <span class="progress-name">${habit.name}</span>
        <span class="progress-pct">${pct}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${pct}%"></div>
      </div>
    `;
    progressEl.appendChild(row);
  });
}


// -----------------------------------------------
// SECTION 8: ADD & DELETE HABITS
// -----------------------------------------------

function addHabit() {
  const input = document.getElementById('new-habit-input');
  const name = input.value.trim(); // .trim() removes spaces from start/end

  // Don't add if empty
  if (!name) {
    input.focus();
    return;
  }

  // Don't add if already exists (case-insensitive check)
  const alreadyExists = habits.some(h => h.name.toLowerCase() === name.toLowerCase());
  if (alreadyExists) {
    alert('This habit already exists!');
    return;
  }

  // Create a new habit object with a unique ID
  // Date.now() returns milliseconds since 1970 — always unique
  const newHabit = {
    id: Date.now(),
    name: name,
  };

  // Add to our habits array
  habits.push(newHabit);

  // Save to localStorage
  saveHabits();

  // Clear the input field
  input.value = '';

  // Rebuild the UI to show the new habit
  render();
}

function deleteHabit(habitId) {
  // Remove from habits array using filter
  // filter() keeps only items where the condition is TRUE
  habits = habits.filter(h => h.id !== habitId);

  // Also remove all check data for this habit
  // Loop through all check keys and delete ones belonging to this habit
  Object.keys(checks).forEach(key => {
    if (key.startsWith(habitId + '_')) {
      delete checks[key];
    }
  });

  // Save both updates
  saveHabits();
  saveChecks();

  // Rebuild the UI
  render();
}


// -----------------------------------------------
// SECTION 9: WEEK NAVIGATION
// -----------------------------------------------

// Called by the < and > buttons in the week nav
// direction is -1 (go back) or +1 (go forward)
function changeWeek(direction) {
  weekOffset += direction;
  render(); // Rebuild the table for the new week
}


// -----------------------------------------------
// SECTION 10: PAGE SWITCHING
// -----------------------------------------------

// Called by the tab buttons — switches between Habits and Goals pages
function showPage(pageId, clickedTab) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
  });

  // Remove active class from all tabs
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.remove('active');
  });

  // Show the selected page
  document.getElementById('page-' + pageId).classList.add('active');

  // Mark the clicked tab as active
  clickedTab.classList.add('active');
}


// -----------------------------------------------
// SECTION 11: KEYBOARD SHORTCUT
// -----------------------------------------------

// Allow pressing Enter in the add-habit input to add the habit
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('new-habit-input');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      addHabit();
    }
  });
});


// -----------------------------------------------
// SECTION 12: START THE APP
// -----------------------------------------------

// These two lines run when the page first loads:
loadData();   // 1. Load saved data from localStorage
render();     // 2. Build the UI with that data