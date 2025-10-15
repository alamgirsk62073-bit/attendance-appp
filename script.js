/* Simple Attendance App JS */
/* Data is stored in localStorage under keys:
  - 'attendance_roster' : JSON array of student names
  - 'attendance_<YYYY-MM-DD>' : object with name->'Present'|'Absent'
*/
function $(id){return document.getElementById(id);}

const rosterKey = 'attendance_roster';

// UI tabs
const tabs = {home: $('homeTab'), teacher: $('teacherTab'), student: $('studentTab'), summary: $('summaryTab')};
const sections = {home: $('home'), teacher: $('teacher'), student: $('student'), summary: $('summary')};
Object.values(tabs).forEach(btn=>btn.addEventListener('click',()=>switchTab(btn)));

function switchTab(btn){
  Object.values(tabs).forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  // hide all sections
  Object.values(sections).forEach(s=>s.classList.add('hidden'));
  if(btn.id==='homeTab') sections.home.classList.remove('hidden');
  if(btn.id==='teacherTab') sections.teacher.classList.remove('hidden');
  if(btn.id==='studentTab') sections.student.classList.remove('hidden');
  if(btn.id==='summaryTab') sections.summary.classList.remove('hidden');
  refreshAll();
}

// Roster management
function loadRoster(){ return JSON.parse(localStorage.getItem(rosterKey) || '[]'); }
function saveRoster(arr){ localStorage.setItem(rosterKey, JSON.stringify(arr)); }

function renderRoster(){
  const list = $('rosterList');
  list.innerHTML='';
  const arr = loadRoster();
  arr.forEach((name,idx)=>{
    const li = document.createElement('li');
    li.className='roster-item';
    li.innerHTML = `<span>${name}</span> <button data-idx="${idx}" class="small danger">Remove</button>`;
    list.appendChild(li);
  });
  // add remove handlers
  Array.from(list.querySelectorAll('button')).forEach(b=>b.addEventListener('click', (e)=>{
    const i = Number(e.target.dataset.idx);
    arr.splice(i,1);
    saveRoster(arr);
    renderRoster();
  }));
  populateStudentSelect();
  renderAttendanceList();
}

$('addStudentBtn').addEventListener('click', ()=>{
  const name = $('newStudentName').value.trim();
  if(!name){ alert('Enter a student name'); return; }
  const arr = loadRoster();
  arr.push(name);
  saveRoster(arr);
  $('newStudentName').value='';
  renderRoster();
});

// Attendance marking (teacher)
function renderAttendanceList(){
  const container = $('attendanceList');
  container.innerHTML='';
  const arr = loadRoster();
  const dateInput = $('attDate').value || todayDate();
  arr.forEach(name=>{
    const div = document.createElement('div');
    div.className='attendance-item';
    const checked = getAttendanceForDate(dateInput)[name] === 'Present' ? 'checked' : '';
    div.innerHTML = `<label><input type="checkbox" data-name="${name}" ${checked}/> ${name}</label>`;
    container.appendChild(div);
  });
}

$('attDate').addEventListener('change', renderAttendanceList);

function todayDate(){ const d = new Date(); return d.toISOString().slice(0,10); }

function getAttendanceForDate(dateStr){
  return JSON.parse(localStorage.getItem('attendance_' + dateStr) || '{}');
}

function saveAttendanceForDate(dateStr, obj){
  localStorage.setItem('attendance_' + dateStr, JSON.stringify(obj));
}

$('saveAttendanceBtn').addEventListener('click', ()=>{
  const date = $('attDate').value || todayDate();
  const checks = Array.from($('attendanceList').querySelectorAll('input[type="checkbox"]'));
  const obj = {};
  checks.forEach(c=> obj[c.dataset.name] = c.checked ? 'Present' : 'Absent');
  saveAttendanceForDate(date, obj);
  alert('Attendance saved for ' + date);
});

$('clearAttendanceBtn').addEventListener('click', ()=>{
  const date = $('attDate').value || todayDate();
  if(confirm('Clear marks for ' + date + '?')){
    // set all to Absent
    const arr = loadRoster();
    const obj = {};
    arr.forEach(n=> obj[n]='Absent');
    saveAttendanceForDate(date, obj);
    renderAttendanceList();
    alert('Cleared');
  }
});

// Student side
function populateStudentSelect(){
  const sel = $('studentSelect');
  sel.innerHTML='';
  const arr = loadRoster();
  sel.appendChild(new Option('-- choose --', ''));
  arr.forEach(n=> sel.appendChild(new Option(n,n)));
}

$('markPresentBtn').addEventListener('click', ()=>{
  const name = $('studentSelect').value;
  if(!name){ $('studentMsg').textContent = 'Choose your name from the roster.'; return; }
  const date = $('studentDate').value || todayDate();
  const obj = getAttendanceForDate(date);
  obj[name] = 'Present';
  saveAttendanceForDate(date, obj);
  $('studentMsg').textContent = `Marked Present for ${date}.`;
  renderAttendanceList();
});

// Summary
$('showSummaryBtn').addEventListener('click', ()=>{
  const date = $('summaryDate').value || todayDate();
  const obj = getAttendanceForDate(date);
  const roster = loadRoster();
  const area = $('summaryArea');
  area.innerHTML = `<h3>Summary for ${date}</h3>`;
  if(roster.length===0){ area.innerHTML += '<p>No students in roster.</p>'; return; }
  const table = document.createElement('table');
  table.innerHTML = '<tr><th>Name</th><th>Status</th></tr>';
  roster.forEach(n=>{
    const status = obj[n] || 'Absent';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${n}</td><td>${status}</td>`;
    table.appendChild(tr);
  });
  area.appendChild(table);
});

// Export CSV
$('exportCsvBtn').addEventListener('click', ()=>{
  const date = $('exportDate').value || todayDate();
  const obj = getAttendanceForDate(date);
  const roster = loadRoster();
  let csv = 'Name,Status\n';
  roster.forEach(n=> csv += `${escapeCsv(n)},${obj[n] || 'Absent'}\n`);
  downloadFile(`attendance_${date}.csv`, csv);
});

function escapeCsv(s){ return ('"' + (s || '').replace(/"/g,'""') + '"'); }

function downloadFile(filename, content){
  const blob = new Blob([content], {type: 'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 1000);
}

// Sample roster loader for demo
$('importSample').addEventListener('click', ()=>{
  const sample = ['Alice','Bob','Charlie','Deepa','Esha','Faiz'];
  saveRoster(sample);
  renderRoster();
});

// Utilities
function refreshAll(){
  renderRoster();
  if(!$('attDate').value) $('attDate').value = todayDate();
  if(!$('studentDate').value) $('studentDate').value = todayDate();
  if(!$('exportDate').value) $('exportDate').value = todayDate();
  if(!$('summaryDate').value) $('summaryDate').value = todayDate();
}

// initialize app
window.addEventListener('load', ()=>{
  if(!localStorage.getItem(rosterKey)){ saveRoster(['Alice','Bob','Charlie']); }
  switchTab($('homeTab'));
});