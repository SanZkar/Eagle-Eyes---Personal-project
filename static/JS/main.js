const arena = document.querySelector('#arena');
const centerBtn = document.querySelector('#center');
const overlay = document.querySelector('#overlay');
const intro = document.querySelector('#intro');
const results = document.querySelector('#results');
const scoreEl = document.querySelector('#score');
const timeEl = document.querySelector('#time');
const levelEl = document.querySelector('#level');
const startBtn = document.querySelector('#start');
const againBtn = document.querySelector('#again');
const resultsHomeBtn = document.querySelector('#results-home-btn');
const diffButtons = document.querySelectorAll('.diff button');
const titleScreen = document.querySelector('#title-screen');
const openBtn = document.querySelector('#open-game');
const music = document.querySelector('#bgm');
const volumeSlider = document.querySelector('#volume');
const missedSound = document.querySelector('#missed-sound');
const clickSound = document.querySelector('#click-sound');
const startSound = document.querySelector('#start-sound');
const starSound = document.querySelector('#star-sound');
const pauseBtn = document.querySelector('#pause-btn');
const pauseCard = document.querySelector('#pause-card');
const resumeBtn = document.querySelector('#resume-btn');
const homeBtn = document.querySelector('#home-btn');
const miniLbRows = document.querySelector('#miniLb-rows');
const miniLbTitle = document.querySelector('#miniLb-title');
const miniLbEmpty = document.querySelector('#miniLb-empty');
const leaderboard = document.querySelector('#leaderboard');
const lbRows = document.querySelector('#lb-rows');
const lbEmpty = document.querySelector('#lb-empty');
const lbTabs = document.querySelectorAll('.lb-tabs button');
const lbClose = document.querySelector('#lb-close');
const openLbBtn = document.querySelector('#open-lb');
const resultsLbBtn = document.querySelector('#results-lb-btn');
const rankNote = document.querySelector('#rank-note');
const nameInput = document.querySelector('#player-name');
const openAdminBtn = document.querySelector('#open-admin');
const adminPopup = document.querySelector('#admin-popup');
const adminForm = document.querySelector('#admin-form');
const adminUser = document.querySelector('#admin-user');
const adminPass = document.querySelector('#admin-pass');
const adminError = document.querySelector('#admin-error');
const adminLoginBtn = document.querySelector('#admin-login-btn');
const adminClose = document.querySelector('#admin-close');




const round_seconds = 60;
const seconds_per_level = 10;
const letters =['A','E','I','O','U','X','Y','Z'];

const star = '★';

const difficulties = {
    Rookie:   { life: 1500, gap: 1000, redChance: 0.15, starChance: 0.2 },
    Normal: { life: 1150, gap: 800,  redChance: 0.25, starChance: 0.25 },
    Veteran:   { life: 850,  gap: 620,  redChance: 0.3,  starChance: 0.3 }
}

const zones = {
    near: { min: 0.22, max: 0.40, bonus: 0 },
    mid:  { min: 0.46, max: 0.63, bonus: 5 },
    far:  { min: 0.70, max: 0.86, bonus: 10 }
}

let difficulty = 'Normal'

let game = {running: false}

let lastEntry = null;
let playerName = 'Player';

const savedName = localStorage.getItem('eagle-eye-name');
if (savedName) nameInput.value = savedName;

const savedVolume = localStorage.getItem('eagle-eye-volume');
if (savedVolume) volumeSlider.value = savedVolume;

function random(min, max) {
    return min + Math.random() * (max - min);
}

function pick(list){
    return list[Math.floor(Math.random() * list.length)];
}

function average(list){
    let total = 0
    for(let i = 0; i < list.length; i++){
        total += list[i];
    }
    return total / list.length;
}
function playSound(audio){
    audio.currentTime = 0;
    audio.play();
}

function playStart(){ playSound(startSound); }
function playMissedSound(){ playSound(missedSound); }
function playClick(){ playSound(clickSound); }
function playStarSound(){ playSound(starSound); }

function chooseZone(){
    const farChance = Math.min(0.15 + game.level * 0.07, 0.55);
    const roll = Math.random();
    if(roll < farChance) return 'far';
    if(roll < farChance + 0.35) return 'mid';
    return 'near';
}

function currentSpeed(){
    const settings = difficulties[difficulty];
    const factor = Math.pow(0.9, game.level - 1);

    return {
        life: settings.life * factor,
        gap: settings.gap * factor,
    }
}

function updateHud(){
    scoreEl.textContent = game.score
    timeEl.textContent = game.timeLeft
    levelEl.textContent = game.level
}


function startGame(){
    if (game.running) return;   

    game = {
        running: true,
        score: 0,
        level: 1,
        timeLeft: round_seconds,
        hits: 0,
        misses: 0,
        wrongHits: 0,
        times: [],

        zones:{
            near: { shown: 0, hit: 0 },
            mid:  { shown: 0, hit: 0 },
            far:  { shown: 0, hit: 0 }
        },

        stars: {shown: 0, caught: 0},
        starOn: false,
        clock: null,
        spawnTimer: null,
        centerTimer: null
    }

    updateHud();
    overlay.hidden = true;

    game.clock = setInterval(tick, 1000);
    game.spawnTimer = setTimeout(spawnTarget, 700);
    game.centerTimer = setTimeout(changeCenter, 400);


}

function tick(){
     game.timeLeft--;

  if (game.timeLeft <= 0) {
    updateHud();
    endGame();
    return;
  }

  const elapsed = round_seconds - game.timeLeft;
  game.level = 1 + Math.floor(elapsed / seconds_per_level);
  updateHud();
}

function spawnTarget(){
    if(!game.running) return;

    const speed = currentSpeed();
    const isRed = Math.random() < difficulties[difficulty].redChance;
    const zone = chooseZone();

    const angle = random(0, Math.PI * 2)
    const distance = random(zones[zone].min, zones[zone].max)

    const x = 50 + Math.cos(angle) * distance * 50;
    const y = 50 + Math.sin(angle) * distance * 50;

    const target = document.createElement('div')
        target.className = isRed ? 'target red' : 'target';
        target.dataset.zone = zone;
        target.style.left = x + '%';
        target.style.top = y + '%';
        target.style.animationDuration = speed.life + 'ms';

        arena.appendChild(target);
    
    const info = {
        isRed: isRed,
        zone: zone,
        x: x,
        y: y,
        life: speed.life,
        born: performance.now()
    }

    if(!isRed){
        game.zones[zone].shown++;
    }


    target.addEventListener('pointerdown', function (event) {
        event.preventDefault();
        hitTarget(target, info);
    })

    setTimeout(function () {
    if (!target.isConnected) return;   // if target is already hit.
    target.remove();
    if (game.running && !isRed) {
      game.misses++;
      showPop('miss', x, y, true);
    }
  }, speed.life);

  game.spawnTimer = setTimeout(spawnTarget, speed.gap * random(0.7, 1.3))
}

function hitTarget(target, info){
    if(!game.running) return;
    target.remove();

    if(info.isRed){
        game.wrongHits++;
        playMissedSound();
        changeScore(-15, info.x, info.y)
        flash()

        return;
    }

    const reaction = performance.now() - info.born;

    game.times.push(reaction);
    game.hits++;
    game.zones[info.zone].hit++;

    const speedBonus = Math.max(0, Math.round((info.life - reaction) / 60));

    changeScore(10 + zones[info.zone].bonus + speedBonus, info.x, info.y)
}


function changeCenter(){
    if(!game.running) return;

    if (game.starOn){
        changeScore(-5,50,40)
    }

    if(Math.random() < difficulties[difficulty].starChance){
        game.starOn = true;
        game.stars.shown++;
        centerBtn.textContent = star;
        centerBtn.classList.add('star');

    } else{
        game.starOn = false;
        centerBtn.textContent = pick(letters);
        centerBtn.classList.remove('star');
    }

    game.centerTimer = setTimeout(changeCenter, random(900, 1600))

}

function pressCenter(){
    if(!game.running) return;

    if(game.starOn){

        game.starOn = false;
        game.stars.caught++;
        centerBtn.classList.remove('star');
        centerBtn.textContent = "✓";
        playStarSound();

        changeScore(15, 50, 40)

    }else{
        playMissedSound();
        changeScore(-5, 50, 40)

        flash()
    }
}

function changeScore(points, x, y){
    game.score = Math.max(0, game.score + points)

    updateHud()

    const text = points > 0 ? '+' + points : String(points);

    showPop(text, x, y, points < 0)
}

function showPop(text, x, y, isBad){
    const pop = document.createElement('span');

    pop.className = isBad ? 'pop bad' : 'pop';
    pop.textContent = text;
    pop.style.left = x + '%';
    pop.style.top = y + '%';
    arena.appendChild(pop);

    setTimeout(function(){
        pop.remove();
    }, 800)
}

function flash(){
    arena.classList.add('hurt');

    setTimeout(function(){
        arena.classList.remove('hurt');
    }, 200)
}

function stopTimers(){
    clearInterval(game.clock);
    clearTimeout(game.spawnTimer);
    clearTimeout(game.centerTimer);
}

function clearField(){
    const leftOvers = arena.querySelectorAll('.target, .pop');
    leftOvers.forEach(function (el){
        if (el.classList.contains('target') && !el.classList.contains('red')) {
            game.zones[el.dataset.zone].shown--;
        }
        el.remove();
    });

    if (game.starOn) {
        game.stars.shown--;
        game.starOn = false;
    }
    centerBtn.textContent = '+';
    centerBtn.classList.remove('star');
}



function pauseGame(){
    if (!game.running) return;   
    game.running = false;        
    game.paused = true;
    stopTimers();
    clearField();

    intro.hidden = true;
    results.hidden = true;
    pauseCard.hidden = false;
    overlay.hidden = false;
    resumeBtn.focus();
}

function resumeGame(){
    if (!game.paused) return;
    game.paused = false;
    game.running = true;

    pauseCard.hidden = true;
    overlay.hidden = true;

    game.clock = setInterval(tick, 1000);
    game.spawnTimer = setTimeout(spawnTarget, 700);
    game.centerTimer = setTimeout(changeCenter, 400);
}

function backToStart(){
    game.paused = false;
    game.running = false;

    pauseCard.hidden = true;
    results.hidden = true;
    intro.hidden = false;        

    titleScreen.classList.remove('leaving');   
    titleScreen.hidden = false;
    openBtn.focus();
}

// This checks the server for the top scores on one difficulty
async function fetchLeaderboard(level, limit){
    const response = await fetch('/api/leaderboard?difficulty=' + level + '&limit=' + limit);
    if (!response.ok) return [];
    return await response.json();
}

// This sends one score to the server; it answers with { id, rank }, or it will show null
async function submitScore(entry){
    const response = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
    });
    if (!response.ok) return null;
    return await response.json();
}

async function saveRoundScore(){
    const level = difficulty;
    lastEntry = null;    // reset last entry highlight for new round

    if (game.score <= 0) {
        rankNote.textContent = '';
        showMiniBoard();
        return;
    }

    rankNote.textContent = 'Saving your score...';
    const result = await submitScore({
        name: playerName,
        score: game.score,
        difficulty: level
    });

    if (result) {
        lastEntry = { id: result.id };
        rankNote.textContent = 'You placed #' + result.rank + ' on ' + level + '.';
    } else {
        rankNote.textContent = "Couldn't reach the server, so this score wasn't saved.";
    }
    showMiniBoard();
}

async function showMiniBoard(){
    const scores = await fetchLeaderboard(difficulty, 5);

    miniLbTitle.textContent = 'Top 5 on ' + difficulty;
    miniLbEmpty.hidden = scores.length > 0;
    fillRows(miniLbRows, scores, false);
}

function fillRows(tbody, scores, showDate){
    tbody.textContent = '';

    for (let i = 0; i < scores.length; i++){
        const s = scores[i];

        const row = document.createElement('tr');
        if (i < 3) row.classList.add('top');
        if (lastEntry && s.id === lastEntry.id) row.classList.add('you');

        const rank = document.createElement('td');
        rank.textContent = i + 1;

        const name = document.createElement('td');
        name.textContent = s.name;

        const score = document.createElement('td');
        score.textContent = s.score;

        row.appendChild(rank);
        row.appendChild(name);
        row.appendChild(score);

        if (showDate) {
            const date = document.createElement('td');
            date.textContent = new Date(s.date).toLocaleDateString();
            row.appendChild(date);
        }

        tbody.appendChild(row);
    }
}

async function showLeaderboard(level){
    lbTabs.forEach(function (tab){
        tab.setAttribute('aria-pressed', tab.dataset.level === level);
    });

    const scores = await fetchLeaderboard(level, 10);

    lbEmpty.hidden = scores.length > 0;
    fillRows(lbRows, scores, true);      

    leaderboard.hidden = false;
    lbClose.focus();
}

function endGame(){
    game.running = false;
    stopTimers();
    clearField();   // clears the game field of any remaining orbs

    showResults()
}

function showResults(){
    if(game.times.length > 0){
        document.querySelector('#avg').textContent = Math.round(average(game.times)) + ' ms';
        document.querySelector('#fastest').textContent = Math.round(Math.min(...game.times)) + ' ms';

}   else{
    document.querySelector('#avg').textContent = '-';
    document.querySelector('#fastest').textContent = '-';
    }

    const attempts = game.hits + game.misses + game.wrongHits;
    const accuracy = attempts > 0 ? Math.round((game.hits / attempts) * 100) : 0;

    document.querySelector('#accuracy').textContent = accuracy + '%';
    document.querySelector('#stars').textContent = game.stars.caught + ' of ' + game.stars.shown;

    document.querySelector('#final-score').textContent = game.score;


    const avg = game.times.length ? average(game.times) : 9999;

    let verdict = 'Warming up';

    if(avg < 600) verdict = 'Steady Eyes';
    if(avg < 480) verdict = 'Sharp';
    if(avg < 380) verdict = 'Eagle Eye';

    document.querySelector('#verdict').textContent = verdict + ', ' + playerName + '!';


    const names = ['near', 'mid', 'far']

    let weakest = 'near'

    let weakestRate = 101

    const zonesBox = document.querySelector('#zones');
    zonesBox.textContent = '';

    for(let i = 0; i < names.length; i++){
        const zone = game.zones[names[i]];
        const rate = zone.shown > 0 ? Math.round(zone.hit / zone.shown * 100) : 0;

        if(zone.shown > 0 && rate < weakestRate){
            weakest = names[i];
            weakestRate = rate;
        }

        const row = document.createElement('div');
        row.className = 'row'
        row.dataset.zone = names[i];

        const label = document.createElement('span');
        label.textContent = names[i];

        const track = document.createElement('div');
        track.className = 'track';

        const fill =  document.createElement('div');
        fill.className = 'fill';
        fill.style.width = rate + '%';

        const percent = document.createElement('span');
        percent.textContent = rate + '%';

        track.appendChild(fill);
        row.appendChild(label);
        row.appendChild(track);
        row.appendChild(percent);
        zonesBox.appendChild(row);
    }

    const advice = {
        near : 'Your near zone slipped. Relax your shoulders and let your hand react before you think.',
        mid : 'The mid ring is your gap. Keep your gaze locked on the centre and widen your attention.',
        far : 'The far edge is the hardest part of vision to train. Keep staring at the centre and let the far orbs come to you.'
    }

    if(weakestRate < 90){
        zonesBox.querySelector('[data-zone="' + weakest + '"]').classList.add('weak');
        document.querySelector('#advice').textContent = advice[weakest];
    } else {
        document.querySelector('#advice').textContent = 'Every zone held up. Time to try a harder level';
    }

    const key = 'eagle-eye-best-' + difficulty;
    const best = Number(localStorage.getItem(key)) || 0;

    if(game.score > best){
        localStorage.setItem(key, game.score);
    }

    const note =  document.querySelector('#best-note');
    note.textContent = game.score > best ? 'New best!' : 'Best: ' + best;

    saveRoundScore();

    intro.hidden = true;
    results.hidden = false;
    overlay.hidden = false;
    
    againBtn.focus()


}


openBtn.addEventListener('click', function (){
    playerName = nameInput.value.trim() || 'Player';
    localStorage.setItem('eagle-eye-name', playerName);

    music.volume = 0.5;
    music.play();
    playClick();

    titleScreen.classList.add('leaving');

    setTimeout(function(){
        titleScreen.hidden = true;
        startBtn.focus()
    }, 400);
})


startBtn.addEventListener('click', function(){
    playStart();
    startGame();
})
againBtn.addEventListener('click', function(){
    playStart();
    startGame();
});


centerBtn.addEventListener('pointerdown', function (event){
    event.preventDefault();
    pressCenter();

});


document.addEventListener('keydown', function (event){
    if (event.code === 'Escape' && !leaderboard.hidden) {
        leaderboard.hidden = true;
        return;
    }

    if (event.code === 'Escape' && !adminPopup.hidden) {
        closeAdminPopup();
        return;
    }

    if(event.code === 'Space' && game.running){
        event.preventDefault();
        pressCenter();
    }

    if(event.code ==='Escape'){
        if(game.running){
            pauseGame();
        }else if(game.paused){
            resumeGame();
        }
    }

})

pauseBtn.addEventListener('click', pauseGame);
resumeBtn.addEventListener('click', resumeGame);
homeBtn.addEventListener('click', function(){
    playClick();
    backToStart();
});

resultsHomeBtn.addEventListener('click', function(){
    playClick();
    backToStart();
});



nameInput.addEventListener('keydown', function (event){
    if (event.key === 'Enter') {
        openBtn.click();
    }
});

openLbBtn.addEventListener('click', function (){
    playClick();
    showLeaderboard(difficulty);
});

resultsLbBtn.addEventListener('click', function (){
    playClick();
    showLeaderboard(difficulty);
});

lbTabs.forEach(function (tab){
    tab.addEventListener('click', function (){
        playClick();
        showLeaderboard(tab.dataset.level);
    });
});

lbClose.addEventListener('click', function (){
    playClick();
    leaderboard.hidden = true;
});


// ===== Admin login pop-up =====
function closeAdminPopup(){
    adminPopup.hidden = true;
    adminPass.value = '';
    adminError.textContent = '';
    openAdminBtn.focus();
}

openAdminBtn.addEventListener('click', function (){
    playClick();
    adminError.textContent = '';
    adminPopup.hidden = false;
    adminUser.focus();
});

adminClose.addEventListener('click', function (){
    playClick();
    closeAdminPopup();
});

adminForm.addEventListener('submit', async function (event){
    event.preventDefault();      // stop the form from reloading the page
    adminLoginBtn.disabled = true;
    adminError.textContent = '';

    const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: adminUser.value, password: adminPass.value })
    });

    if (response.ok) {
        window.location.href = '/admin';    // already logged in, so the admin panel opens
        return;
    }
    adminError.textContent = 'Wrong username or password';
    adminLoginBtn.disabled = false;
    adminPass.value = '';
    adminPass.focus();
});

volumeSlider.addEventListener('input', function (){
    music.volume = volumeSlider.value / 100;
});

volumeSlider.addEventListener('input', function (){
    music.volume = volumeSlider.value / 100;
    localStorage.setItem('eagle-eye-volume', volumeSlider.value);
});

arena.addEventListener('pointerdown', function (event){
    if(!game.running) return;
    if(event.target.classList.contains('target') || event.target === centerBtn) return;

    playMissedSound();
})

diffButtons.forEach(function(button){
    button.addEventListener('click', function (){
        playClick();
        difficulty = button.dataset.level;
        diffButtons.forEach(function(other){
            other.setAttribute('aria-pressed', other.dataset.level === difficulty);
        })
    })
})