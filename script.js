// ════════════════════════════════════════════════════════
// ELEMENTOS DO DOM
// ════════════════════════════════════════════════════════
const mario        = document.getElementById('mario');
const pipe         = document.getElementById('pipe');
const board        = document.getElementById('game-board');
const endScreen    = document.getElementById('end-screen');
const endTitle     = document.getElementById('end-title');
const endMsg       = document.getElementById('end-msg');
const endScoreEl   = document.getElementById('end-score');
const restartBtn   = document.getElementById('restart-btn');
const scoreEl      = document.getElementById('score');
const phaseNumEl   = document.getElementById('phase-num');
const phaseOverlay = document.getElementById('phase-overlay');
const phaseMsg     = document.getElementById('phase-msg');
const cloud1       = document.getElementById('cloud1');
const cloud2       = document.getElementById('cloud2');

// ════════════════════════════════════════════════════════
// CONFIGURAÇÕES
// ════════════════════════════════════════════════════════
const GROUND     = 50;   
const GRAVITY    = 0.55;
const JUMP_FORCE = -14;
const MOVE_SPEED = 3.5;

const PIPE_SPEED = {1: 2.5, 2: 3.5, 3: 4.8};
const PHASE_NAMES = {
    1: '⛅ MUNDO 1\nCampo Verde',
    2: '🌙 MUNDO 2\nNoite Estrelada',
    3: '🔥 MUNDO 3\nCastelo de Lava',
};

// ════════════════════════════════════════════════════════
// ESTADO DO JOGO
// ════════════════════════════════════════════════════════
let lives, score, gameActive;
let marioX, marioY, marioVY, onGround, jumpCount;
let pipeX;
let keys = {};
let colliding = false;
let heartEls;
let loopRunning = false;
let phase = 1;
let inTransition = false;
let pipeSpawned = false;

// ════════════════════════════════════════════════════════
// INICIALIZAÇÃO
// ════════════════════════════════════════════════════════
function initGame() {
    lives = 3;
    score = 0;
    phase = 1;
    gameActive = true;
    inTransition = false;
    colliding = false;
    pipeSpawned = false;

    marioX  = 60;
    marioY  = GROUND;
    marioVY = 0;
    onGround = true;
    jumpCount = 0;

    pipeX = board.offsetWidth + 100;

    scoreEl.textContent = 0;
    phaseNumEl.textContent = phase;
    endScreen.classList.remove('active', 'win');
    phaseOverlay.classList.remove('active');

    const heartsDiv = document.querySelector('.hearts');
    heartsDiv.innerHTML = '<span class="heart">❤️</span><span class="heart">❤️</span><span class="heart">❤️</span>';
    heartEls = document.querySelectorAll('.heart');

    mario.src = 'img/mario.gif';
    mario.style.width   = '';
    mario.style.opacity = '1';
    mario.classList.remove('flip');

    applyPhaseStyle(phase);
    clearDecorations();
    spawnDecorations(phase);

    mario.style.left   = marioX + 'px';
    mario.style.bottom = marioY + 'px';
    pipe.style.left    = pipeX + 'px';
    pipe.style.right   = '';

    if (!loopRunning) {
        loopRunning = true;
        requestAnimationFrame(gameLoop);
    }
}

// ════════════════════════════════════════════════════════
// FASES - VISUAL
// ════════════════════════════════════════════════════════
function applyPhaseStyle(p) {
    board.className = `game-board phase-${p}`;
    phaseNumEl.textContent = p;
}

function clearDecorations() {
    document.querySelectorAll('.star, .ember').forEach(el => el.remove());
}

function spawnDecorations(p) {
    if (p === 2) {
        for (let i = 0; i < 60; i++) {
            const s = document.createElement('div');
            s.className = 'star';
            s.style.left   = Math.random() * 100 + '%';
            s.style.top    = Math.random() * 70  + '%';
            s.style.animationDelay    = Math.random() * 2 + 's';
            s.style.animationDuration = (1 + Math.random()) + 's';
            board.appendChild(s);
        }
        cloud1.style.opacity = '0.15';
        cloud2.style.opacity = '0.1';
    } else if (p === 3) {
        for (let i = 0; i < 20; i++) {
            const e = document.createElement('div');
            e.className = 'ember';
            e.style.left              = Math.random() * 100 + '%';
            e.style.bottom            = GROUND + 'px';
            e.style.animationDuration = (2 + Math.random() * 3) + 's';
            e.style.animationDelay    = Math.random() * 3 + 's';
            e.style.background        = Math.random() > 0.5 ? '#ff4400' : '#ff9900';
            board.appendChild(e);
        }
        cloud1.style.opacity = '0';
        cloud2.style.opacity = '0';
    } else {
        cloud1.style.opacity = '1';
        cloud2.style.opacity = '1';
    }
}

// ════════════════════════════════════════════════════════
// GAME LOOP
// ════════════════════════════════════════════════════════
let lastTime = null;
function gameLoop(ts) {
    if (lastTime === null) lastTime = ts;
    const dt = Math.min((ts - lastTime) / 16.67, 3);
    lastTime = ts;

    if (gameActive && !inTransition) {
        updateMario(dt);
        updatePipe(dt);
        updateClouds(dt);
        checkCollision();
    }

    requestAnimationFrame(gameLoop);
}

// ════════════════════════════════════════════════════════
// MARIO - MOVIMENTO
// ════════════════════════════════════════════════════════
function updateMario(dt) {
    const movLeft  = keys['ArrowLeft']  || keys['a'] || keys['A'];
    const movRight = keys['ArrowRight'] || keys['d'] || keys['D'];
    const jumping  = keys['ArrowUp']    || keys['w'] || keys['W'] || keys[' '];

    if (movLeft)  { marioX -= MOVE_SPEED * dt; mario.classList.add('flip'); }
    if (movRight) { marioX += MOVE_SPEED * dt; mario.classList.remove('flip'); }

    const boardW = board.offsetWidth;
    marioX = Math.max(0, Math.min(boardW - 80, marioX));

    marioVY += GRAVITY * dt;
    marioY  -= marioVY * dt;

    if (marioY <= GROUND) {
        marioY   = GROUND;
        marioVY  = 0;
        onGround = true;
        jumpCount = 0;
    }

    if (jumping && jumpCount < 2 && !keys['_jumpLock']) {
        marioVY = JUMP_FORCE + (jumpCount > 0 ? 3 : 0);
        onGround = false;
        jumpCount++;
        keys['_jumpLock'] = true;
    }
    if (!jumping) keys['_jumpLock'] = false;

    mario.style.left   = marioX + 'px';
    mario.style.bottom = marioY + 'px';
}

// ════════════════════════════════════════════════════════
// COLISÃO MARIO × CANO
// ════════════════════════════════════════════════════════
function checkCollision() {
    if (colliding || inTransition) return;

    const mLeft   = marioX + 10;
    const mRight  = marioX + 70;
    const mBottom = marioY;
    const mTop    = marioY + 80;

    const pLeft  = pipeX;
    const pRight = pipeX + 70;
    const pTop   = GROUND + 95;

    const overlapX = mRight > pLeft && mLeft < pRight;
    const overlapY = mBottom <= pTop && mTop >= GROUND;

    const isPressingDown = keys['ArrowDown'] || keys['s'];

    if (overlapX && overlapY) {
        if (isPressingDown && onGround) {
            enterPipe();
            return;
        }
        loseLife();
    }
}

// ════════════════════════════════════════════════════════
// PERDER VIDA
// ════════════════════════════════════════════════════════
function loseLife() {
    if (colliding || !gameActive) return;
    colliding = true;
    lives--;

    if (heartEls[lives]) heartEls[lives].textContent = '💔';

    mario.style.opacity = '0.3';
    setTimeout(() => mario.style.opacity = '1', 600);

    if (lives <= 0) return setTimeout(showGameOver, 500);

    setTimeout(() => {
        marioX = 60;
        marioY = GROUND;
        marioVY = 0;
        onGround = true;
        jumpCount = 0;
        mario.style.left = marioX + 'px';
        mario.style.bottom = marioY + 'px';
        colliding = false;
    }, 1000);
}

// ════════════════════════════════════════════════════════
// CANO
// ════════════════════════════════════════════════════════
function updatePipe(dt) {
    if (colliding) return;

    if (!pipeSpawned) {
        pipeX = board.offsetWidth + 100;
        pipeSpawned = true;
        pipe.style.display = 'block';
    }

    const speed = PIPE_SPEED[phase] || 2.5;
    pipeX -= speed * dt;
    pipe.style.left = pipeX + 'px';

    if (pipeX < -80) {
        pipeX = board.offsetWidth + 500;
    }
}

// ════════════════════════════════════════════════════════
// NUVENS
// ════════════════════════════════════════════════════════
let cloud1X = 300, cloud2X = 550;
function updateClouds(dt) {
    const boardW = board.offsetWidth;
    cloud1X -= 0.5 * dt;
    cloud2X -= 0.3 * dt;
    if (cloud1X < -220) cloud1X = boardW + 50;
    if (cloud2X < -160) cloud2X = boardW + 50;
    cloud1.style.left = cloud1X + 'px';
    cloud2.style.left = cloud2X + 'px';
}

// ════════════════════════════════════════════════════════
// ENTRAR NO CANO
// ════════════════════════════════════════════════════════
function enterPipe() {
    if (inTransition || !gameActive) return;
    inTransition = true;
    colliding = true;

    mario.style.transition = 'transform 0.4s, opacity 0.4s';
    mario.style.transform  = 'scaleY(0.1) translateY(30px)';
    mario.style.opacity    = '0';

    addScore(500);

    const nextPhase = phase + 1;
    if (nextPhase > 3) return setTimeout(showWin, 600);

    phaseMsg.textContent = PHASE_NAMES[nextPhase];
    phaseOverlay.classList.add('active');

    setTimeout(() => {
        phase = nextPhase;
        applyPhaseStyle(phase);
        clearDecorations();
        spawnDecorations(phase);

        marioX = 60;
        marioY = GROUND;
        marioVY = 0;
        onGround = true;
        jumpCount = 0;
        pipeX = board.offsetWidth + 150;

        mario.style.transition = '';
        mario.style.transform  = '';
        mario.style.opacity    = '1';
        mario.style.left       = marioX + 'px';
        mario.style.bottom     = marioY + 'px';

        setTimeout(() => {
            phaseOverlay.classList.remove('active');
            inTransition = false;
            colliding = false;
        }, 800);
    }, 1200);
}

// ════════════════════════════════════════════════════════
// PONTUAÇÃO
// ════════════════════════════════════════════════════════
function addScore(n) {
    score += n;
    scoreEl.textContent = score;
}

setInterval(() => {
    if (gameActive && !inTransition) addScore(10);
}, 1000);

// ════════════════════════════════════════════════════════
// FIM DE JOGO
// ════════════════════════════════════════════════════════
function showGameOver() {
    gameActive = false;
    endTitle.textContent   = 'GAME OVER';
    endMsg.textContent     = 'Você ficou sem vidas!';
    endScoreEl.textContent = 'Pontuação: ' + score;
    endScreen.classList.add('active');
    endScreen.classList.remove('win');
}

function showWin() {
    gameActive = false;
    endTitle.textContent   = '🏆 PARABÉNS!';
    endMsg.textContent     = 'Você completou todos os mundos!';
    endScoreEl.textContent = 'Pontuação final: ' + score;
    endScreen.classList.add('active', 'win');
}

// ════════════════════════════════════════════════════════
// CONTROLES TECLADO
// ════════════════════════════════════════════════════════
document.addEventListener('keydown', e => {
    keys[e.key] = true;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key))
        e.preventDefault();
});
document.addEventListener('keyup', e => keys[e.key] = false);

// ════════════════════════════════════════════════════════
// CONTROLES MOBILE
// ════════════════════════════════════════════════════════
function bindMobileBtn(id, key) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('touchstart', e => { e.preventDefault(); keys[key] = true; });
    btn.addEventListener('touchend',   e => { e.preventDefault(); keys[key] = false; });
    btn.addEventListener('mousedown',  () => keys[key] = true);
    btn.addEventListener('mouseup',    () => keys[key] = false);
    btn.addEventListener('mouseleave', () => keys[key] = false);
}
bindMobileBtn('btn-left', 'ArrowLeft');
bindMobileBtn('btn-right','ArrowRight');
bindMobileBtn('btn-down', 'ArrowDown');
bindMobileBtn('btn-jump', 'ArrowUp');

// ════════════════════════════════════════════════════════
// REINICIAR
// ════════════════════════════════════════════════════════
restartBtn.addEventListener('click', () => initGame());

// ════════════════════════════════════════════════════════
// INICIA
// ════════════════════════════════════════════════════════
window.addEventListener('load', initGame);