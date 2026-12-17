const loginBox = document.querySelector('#login-box');
const loginForm = document.querySelector('#login-form');
const loginBtn = document.querySelector('#login-btn');
const userInput = document.querySelector('#admin-user');
const passInput = document.querySelector('#admin-pass');
const loginError = document.querySelector('#login-error');
const adminPanel = document.querySelector('#admin-panel');
const adminRows = document.querySelector('#admin-rows');
const adminEmpty = document.querySelector('#admin-empty');
const adminStatus = document.querySelector('#admin-status');
const logoutBtn = document.querySelector('#logout-btn');
const tabs = document.querySelectorAll('.lb-tabs button');

let level = 'Normal';


// show the login box, or the admin panel
function showPanel(isAdmin){
    loginBox.hidden = isAdmin;
    adminPanel.hidden = !isAdmin;
    if (isAdmin) {
        loadScores();
    } else {
        userInput.focus();
    }
}

// the session ran out (e.g. server restarted): go back to the login box
function sessionEnded(){
    showPanel(false);
    loginError.textContent = 'Your session ended. Please log in again.';
}


// is the admin already logged in? (runs when the page opens)
function checkLogin(){
    fetch('/api/admin/check')
        .then(function (response){
            return response.json();
        })
        .then(function (data){
            showPanel(data.admin === true);
        });
}


// fill the table with this level's scores
function loadScores(){
    for (let i = 0; i < tabs.length; i++){
        tabs[i].setAttribute('aria-pressed', tabs[i].dataset.level === level);
    }

    fetch('/api/leaderboard?difficulty=' + level + '&limit=100')
        .then(function (response){
            return response.json();
        })
        .then(function (data){
            adminRows.textContent = '';

            if (data.error) {
                adminEmpty.hidden = true;
                adminStatus.textContent = data.error;
                return;
            }

            adminEmpty.hidden = data.length > 0;
            for (let i = 0; i < data.length; i++){
                adminRows.appendChild(makeRow(data[i], i + 1));
            }
        });
}


// build one table row: place, name box, score box, Save and Delete buttons
function makeRow(s, place){
    const row = document.createElement('tr');

    const placeCell = document.createElement('td');
    placeCell.textContent = place;

    const nameCell = document.createElement('td');
    const nameBox = document.createElement('input');
    nameBox.value = s.name;
    nameBox.maxLength = 15;
    nameBox.setAttribute('aria-label', 'Name for place ' + place);
    nameCell.appendChild(nameBox);

    const scoreCell = document.createElement('td');
    const scoreBox = document.createElement('input');
    scoreBox.type = 'number';
    scoreBox.min = 0;
    scoreBox.step = 1;
    scoreBox.value = s.score;
    scoreBox.setAttribute('aria-label', 'Score for place ' + place);
    scoreCell.appendChild(scoreBox);

    const buttonCell = document.createElement('td');
    buttonCell.className = 'actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', function (){
        saveScore(s.id, nameBox.value, scoreBox.value);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'delete-btn';
    deleteBtn.addEventListener('click', function (){
        deleteScore(s.id, s.name);
    });

    buttonCell.appendChild(saveBtn);
    buttonCell.appendChild(deleteBtn);

    row.appendChild(placeCell);
    row.appendChild(nameCell);
    row.appendChild(scoreCell);
    row.appendChild(buttonCell);
    return row;
}


function saveScore(id, name, score){
    const number = Number(score);
    if (score === '' || !Number.isInteger(number) || number < 0) {
        adminStatus.textContent = 'The score must be a whole number, 0 or more.';
        return;
    }

    fetch('/api/scores/' + id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, score: number })
    })
        .then(function (response){
            return response.json();
        })
        .then(function (data){
            if (data.error === 'Admin login required') {
                sessionEnded();
                return;
            }
            if (data.error) {
                adminStatus.textContent = data.error;
            } else {
                adminStatus.textContent = 'Saved.';
            }
            loadScores();
        });
}


function deleteScore(id, name){
    if (!confirm('Delete ' + name + "'s score?")) return;

    fetch('/api/scores/' + id, { method: 'DELETE' })
        .then(function (response){
            return response.json();
        })
        .then(function (data){
            if (data.error === 'Admin login required') {
                sessionEnded();
                return;
            }
            if (data.error) {
                adminStatus.textContent = data.error;
            } else {
                adminStatus.textContent = 'Deleted.';
            }
            loadScores();
        });
}


function login(event){
    event.preventDefault();      
    loginBtn.disabled = true;

    fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userInput.value, password: passInput.value })
    })
        .then(function (response){
            return response.json();
        })
        .then(function (data){
            loginBtn.disabled = false;
            passInput.value = '';

            if (data.ok) {
                loginError.textContent = '';
                adminStatus.textContent = '';
                showPanel(true);
            } else {
                loginError.textContent = data.error;
                passInput.focus();
            }
        });
}


// log out
function logout(){
    fetch('/api/admin/logout', { method: 'POST' })
        .then(function (){
            adminRows.textContent = '';
            adminStatus.textContent = '';
            showPanel(false);
        });
}


// switch difficult
function switchLevel(event){
    level = event.currentTarget.dataset.level;
    adminStatus.textContent = '';
    loadScores();
}


loginForm.addEventListener('submit', login);
logoutBtn.addEventListener('click', logout);
for (let i = 0; i < tabs.length; i++){
    tabs[i].addEventListener('click', switchLevel);
}

checkLogin();
