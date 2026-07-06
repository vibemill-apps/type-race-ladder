(function() {
    'use strict';

    // Passages pool
    const PASSAGES = [
        "The quick brown fox jumps over the lazy dog near the riverbank.",
        "Typing fast requires practice and patience to improve your speed.",
        "A journey of a thousand miles begins with a single step forward.",
        "In the middle of difficulty lies opportunity for those who seek it.",
        "Success is not final, failure is not fatal: it is the courage to continue that counts.",
        "The only way to do great work is to love what you do every single day.",
        "Life is what happens when you are busy making other plans for yourself.",
        "To be or not to be, that is the question that we all must answer.",
        "The best time to plant a tree was twenty years ago, the second best time is now.",
        "It does not matter how slowly you go as long as you do not stop moving forward."
    ];

    // Bot names
    const BOT_NAMES = ['SpeedDemon', 'KeyMaster', 'TypoKing'];

    // Game state
    let state = 'idle'; // idle | racing | finished
    let passage = '';
    let passageChars = [];
    let currentIndex = 0;
    let errors = 0;
    let totalTyped = 0;
    let startTime = 0;
    let elapsedTime = 0;
    let wpm = 0;
    let accuracy = 100;
    let raceTime = 0;
    let bots = [];
    let animationId = null;
    let playerProgress = 0;

    // DOM references
    const passageDisplay = document.getElementById('passage-display');
    const typingInput = document.getElementById('typing-input');
    const startBtn = document.getElementById('start-btn');
    const wpmDisplay = document.getElementById('wpm-display');
    const accuracyDisplay = document.getElementById('accuracy-display');
    const timeDisplay = document.getElementById('time-display');
    const botProgressDiv = document.getElementById('bot-progress');
    const playerBar = document.getElementById('player-bar');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const resultTitle = document.getElementById('result-title');
    const resultDetails = document.getElementById('result-details');
    const initialsInput = document.getElementById('initials');
    const saveScoreBtn = document.getElementById('save-score-btn');
    const restartBtn = document.getElementById('restart-btn');
    const leaderboardBody = document.querySelector('#leaderboard-table tbody');

    // Initialize
    function init() {
        loadLeaderboard();
        startBtn.addEventListener('click', startRace);
        typingInput.addEventListener('input', handleInput);
        restartBtn.addEventListener('click', restartGame);
        saveScoreBtn.addEventListener('click', saveScore);
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && state === 'idle') {
                startRace();
            }
            if (e.key === 'Enter' && state === 'finished' && !gameOverOverlay.classList.contains('hidden')) {
                saveScore();
            }
        });
    }

    function startRace() {
        if (state !== 'idle') return;
        startBtn.disabled = true;
        startBtn.textContent = 'Racing...';
        // Pick random passage
        passage = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];
        passageChars = passage.split('');
        currentIndex = 0;
        errors = 0;
        totalTyped = 0;
        elapsedTime = 0;
        wpm = 0;
        accuracy = 100;
        raceTime = 0;
        playerProgress = 0;
        renderPassage();
        typingInput.value = '';
        typingInput.disabled = false;
        typingInput.focus();
        state = 'racing';
        startTime = performance.now();
        // Create bots
        bots = BOT_NAMES.map(name => ({
            name: name,
            progress: 0,
            speed: 40 + Math.random() * 40, // 40-80 WPM
            finished: false
        }));
        renderBots();
        // Start animation loop
        if (animationId) cancelAnimationFrame(animationId);
        animationId = requestAnimationFrame(gameLoop);
    }

    function renderPassage() {
        let html = '';
        for (let i = 0; i < passageChars.length; i++) {
            let char = passageChars[i];
            let cls = '';
            if (i < currentIndex) {
                // Already typed: check if correct? We track errors via totalTyped vs errors? Actually we need to know per char.
                // We'll store typed chars in an array for coloring? Simpler: just highlight current and done.
                // We'll use a separate array typedChars to know correct/incorrect.
                // For now, just show all as default, we'll update during input.
                // Actually we need to show correct/incorrect. Let's store typedChars in state.
                // We'll create typedChars array on start.
            }
            if (i === currentIndex) {
                cls = 'current';
            }
            html += `<span class="${cls}">${char === ' ' ? '&nbsp;' : char}</span>`;
        }
        passageDisplay.innerHTML = html;
    }

    // We need typedChars array
    let typedChars = [];

    function handleInput(e) {
        if (state !== 'racing') return;
        const input = typingInput.value;
        // Compare character by character
        let newIndex = 0;
        let newErrors = 0;
        for (let i = 0; i < input.length && i < passageChars.length; i++) {
            if (input[i] === passageChars[i]) {
                // correct
            } else {
                newErrors++;
            }
            newIndex = i + 1;
        }
        // Update state
        currentIndex = newIndex;
        errors = newErrors;
        totalTyped = input.length;
        // Update display
        let html = '';
        for (let i = 0; i < passageChars.length; i++) {
            let char = passageChars[i];
            let cls = '';
            if (i < currentIndex) {
                if (input[i] === passageChars[i]) {
                    cls = 'correct';
                } else {
                    cls = 'incorrect';
                }
            } else if (i === currentIndex) {
                cls = 'current';
            }
            html += `<span class="${cls}">${char === ' ' ? '&nbsp;' : char}</span>`;
        }
        passageDisplay.innerHTML = html;

        // Update player progress
        playerProgress = (currentIndex / passageChars.length) * 100;
        updatePlayerBar();

        // Check finish
        if (currentIndex === passageChars.length) {
            finishRace('finished');
        }
    }

    function updatePlayerBar() {
        let fill = playerBar.querySelector('.fill');
        if (!fill) {
            fill = document.createElement('div');
            fill.className = 'fill';
            playerBar.appendChild(fill);
            const label = document.createElement('span');
            label.className = 'label';
            label.textContent = 'You';
            playerBar.appendChild(label);
        }
        fill.style.width = playerProgress + '%';
    }

    function renderBots() {
        botProgressDiv.innerHTML = '';
        bots.forEach(bot => {
            const bar = document.createElement('div');
            bar.className = 'bot-bar';
            const fill = document.createElement('div');
            fill.className = 'fill';
            fill.style.width = '0%';
            bar.appendChild(fill);
            const label = document.createElement('span');
            label.className = 'label';
            label.textContent = bot.name;
            bar.appendChild(label);
            botProgressDiv.appendChild(bar);
            bot.element = bar;
            bot.fill = fill;
        });
    }

    function gameLoop(timestamp) {
        if (state !== 'racing') return;
        elapsedTime = (performance.now() - startTime) / 1000;
        // Update bots
        bots.forEach(bot => {
            if (bot.finished) return;
            // Bot progress based on speed: characters per second = wpm * 5 / 60
            const cps = bot.speed * 5 / 60;
            const charsTyped = cps * elapsedTime;
            bot.progress = Math.min(charsTyped / passageChars.length * 100, 100);
            bot.fill.style.width = bot.progress + '%';
            if (bot.progress >= 100) {
                bot.finished = true;
            }
        });

        // Update stats
        if (totalTyped > 0) {
            const minutes = elapsedTime / 60;
            wpm = (totalTyped / 5) / minutes;
            if (wpm < 0) wpm = 0;
            accuracy = ((totalTyped - errors) / totalTyped) * 100;
            if (accuracy < 0) accuracy = 0;
        }
        wpmDisplay.textContent = 'WPM: ' + Math.round(wpm);
        accuracyDisplay.textContent = 'Accuracy: ' + Math.round(accuracy) + '%';
        timeDisplay.textContent = 'Time: ' + Math.round(elapsedTime) + 's';

        // Check if all bots finished (player loses? Actually player can still finish after bots)
        // We'll let player finish even if bots finished, but show position.
        // If all bots finished and player not finished, we can still continue.
        // But we want a timeout? Let's set max 120 seconds.
        if (elapsedTime > 120) {
            finishRace('timeout');
        }

        animationId = requestAnimationFrame(gameLoop);
    }

    function finishRace(reason) {
        state = 'finished';
        if (animationId) cancelAnimationFrame(animationId);
        typingInput.disabled = true;
        startBtn.disabled = false;
        startBtn.textContent = 'Start Race';
        raceTime = elapsedTime;
        // Calculate final stats
        if (totalTyped > 0) {
            const minutes = raceTime / 60;
            wpm = (totalTyped / 5) / minutes;
            if (wpm < 0) wpm = 0;
            accuracy = ((totalTyped - errors) / totalTyped) * 100;
            if (accuracy < 0) accuracy = 0;
        } else {
            wpm = 0;
            accuracy = 0;
        }
        // Determine position among bots
        let playerFinished = currentIndex === passageChars.length;
        let botsFinished = bots.filter(b => b.finished).length;
        let position = botsFinished + 1;
        if (playerFinished) {
            // Count bots that finished before player (based on progress at player finish time?)
            // We'll use progress at the moment player finished.
            // Actually we need to capture bot progress at the exact moment player finished.
            // We'll use the last known progress from the game loop.
            // Simpler: count bots with progress >= 100 at finish moment.
            // But bots may have finished earlier. We'll just use botsFinished count.
            position = bots.filter(b => b.progress >= 100).length + 1;
        } else {
            position = bots.length + 1; // last
        }

        let resultText = '';
        if (playerFinished) {
            resultTitle.textContent = 'Race Complete!';
            resultText = `You finished #${position} out of ${bots.length + 1} racers.`;
        } else {
            resultTitle.textContent = 'Time\'s Up!';
            resultText = `You did not finish. Position: #${position}`;
        }
        resultText += ` WPM: ${Math.round(wpm)}, Accuracy: ${Math.round(accuracy)}%`;
        resultDetails.textContent = resultText;
        gameOverOverlay.classList.remove('hidden');
        initialsInput.value = '';
        initialsInput.focus();
    }

    function saveScore() {
        const initials = initialsInput.value.trim().toUpperCase().slice(0, 3);
        if (initials.length === 0) {
            alert('Please enter your initials.');
            return;
        }
        const scoreData = {
            initials: initials,
            wpm: Math.round(wpm),
            accuracy: Math.round(accuracy),
            race_time: Math.round(raceTime)
        };
        fetch('/api/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(scoreData)
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'ok') {
                loadLeaderboard();
                gameOverOverlay.classList.add('hidden');
            } else {
                alert('Error saving score.');
            }
        })
        .catch(err => {
            console.error(err);
            alert('Error saving score.');
        });
    }

    function restartGame() {
        gameOverOverlay.classList.add('hidden');
        state = 'idle';
        passageDisplay.innerHTML = 'Press "Start Race" to begin.';
        typingInput.value = '';
        typingInput.disabled = true;
        startBtn.disabled = false;
        startBtn.textContent = 'Start Race';
        wpmDisplay.textContent = 'WPM: 0';
        accuracyDisplay.textContent = 'Accuracy: 100%';
        timeDisplay.textContent = 'Time: 0s';
        playerBar.innerHTML = '';
        botProgressDiv.innerHTML = '';
        if (animationId) cancelAnimationFrame(animationId);
    }

    function loadLeaderboard() {
        fetch('/api/leaderboard')
        .then(res => res.json())
        .then(data => {
            leaderboardBody.innerHTML = '';
            data.forEach((row, index) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${index + 1}</td><td>${row.initials}</td><td>${Math.round(row.wpm)}</td><td>${Math.round(row.accuracy)}%</td>`;
                leaderboardBody.appendChild(tr);
            });
        })
        .catch(err => console.error(err));
    }

    // Start
    document.addEventListener('DOMContentLoaded', init);
})();