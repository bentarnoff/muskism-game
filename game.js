// ============================================
// MUSKISM: REALITY ESCAPE - Arcade Game Engine
// ============================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game State
const game = {
    state: 'start', // 'start', 'playing', 'gameover'
    score: 0,
    hype: 100,
    lives: 3,
    level: 1,
    frameCount: 0,
    spawnRate: 90,
    speed: 2,
    keys: {},

    // Difficulty progression
    difficultyTimer: 0,
    difficultyInterval: 600, // Increase difficulty every 10 seconds (at 60fps)
};

// Player
const player = {
    x: 100,
    y: canvas.height / 2,
    width: 40,
    height: 40,
    speed: 5,
    color: '#0ff',
    shootCooldown: 0,
    shootDelay: 15,
};

// Arrays for game objects
const bullets = [];
const obstacles = [];
const collectibles = [];
const particles = [];

// Obstacle types (things to avoid)
const obstacleTypes = [
    { emoji: '⚠️', label: 'REGULATOR', damage: 15, color: '#ff9900' },
    { emoji: '📰', label: 'CRITIC', damage: 20, color: '#ff0066' },
    { emoji: '💥', label: 'REALITY', damage: 25, color: '#ff0000' },
    { emoji: '🏛️', label: 'LAWSUIT', damage: 30, color: '#ff3300' },
];

// Collectible types (things to collect)
const collectibleTypes = [
    { emoji: '📱', label: 'ATTENTION', hype: 5, score: 50, color: '#00ff00' },
    { emoji: '🎯', label: 'HYPE', hype: 10, score: 100, color: '#00ffff' },
    { emoji: '🏛️', label: 'CONTRACT', hype: 15, score: 200, color: '#ffff00' },
    { emoji: '💰', label: 'FUNDING', hype: 8, score: 150, color: '#00ff88' },
];

// ============================================
// KEYBOARD INPUT
// ============================================

window.addEventListener('keydown', (e) => {
    game.keys[e.code] = true;

    if (e.code === 'Enter') {
        if (game.state === 'start' || game.state === 'gameover') {
            restartGame();
        }
    }

    if (e.code === 'Space' && game.state === 'playing') {
        e.preventDefault();
        shootBullet();
    }
});

window.addEventListener('keyup', (e) => {
    game.keys[e.code] = false;
});

// ============================================
// GAME FUNCTIONS
// ============================================

function restartGame() {
    game.state = 'playing';
    game.score = 0;
    game.hype = 100;
    game.lives = 3;
    game.level = 1;
    game.frameCount = 0;
    game.spawnRate = 90;
    game.speed = 2;
    game.difficultyTimer = 0;

    player.x = 100;
    player.y = canvas.height / 2;
    player.shootCooldown = 0;

    bullets.length = 0;
    obstacles.length = 0;
    collectibles.length = 0;
    particles.length = 0;

    updateMessage('');
}

function updateMessage(text) {
    document.getElementById('message-box').textContent = text;
}

function shootBullet() {
    if (player.shootCooldown > 0) return;

    bullets.push({
        x: player.x + player.width,
        y: player.y + player.height / 2 - 3,
        width: 20,
        height: 6,
        speed: 8,
        color: '#00ff00'
    });

    player.shootCooldown = player.shootDelay;

    // Create muzzle flash particles
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: player.x + player.width,
            y: player.y + player.height / 2,
            vx: Math.random() * 2 + 2,
            vy: (Math.random() - 0.5) * 3,
            life: 20,
            maxLife: 20,
            color: '#00ff00',
            size: Math.random() * 3 + 2
        });
    }
}

function spawnObstacle() {
    const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];

    obstacles.push({
        x: canvas.width,
        y: Math.random() * (canvas.height - 60) + 30,
        width: 50,
        height: 50,
        speed: game.speed + Math.random(),
        type: type,
        health: 1,
    });
}

function spawnCollectible() {
    const type = collectibleTypes[Math.floor(Math.random() * collectibleTypes.length)];

    collectibles.push({
        x: canvas.width,
        y: Math.random() * (canvas.height - 60) + 30,
        width: 40,
        height: 40,
        speed: game.speed,
        type: type,
        wobble: Math.random() * Math.PI * 2,
    });
}

function updatePlayer() {
    // Movement
    if (game.keys['ArrowUp'] || game.keys['KeyW']) {
        player.y -= player.speed;
    }
    if (game.keys['ArrowDown'] || game.keys['KeyS']) {
        player.y += player.speed;
    }
    if (game.keys['ArrowLeft'] || game.keys['KeyA']) {
        player.x -= player.speed;
    }
    if (game.keys['ArrowRight'] || game.keys['KeyD']) {
        player.x += player.speed;
    }

    // Bounds checking
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));

    // Cooldown
    if (player.shootCooldown > 0) {
        player.shootCooldown--;
    }
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.x += bullet.speed;

        // Remove if off screen
        if (bullet.x > canvas.width) {
            bullets.splice(i, 1);
        }
    }
}

function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obstacle = obstacles[i];
        obstacle.x -= obstacle.speed;

        // Remove if off screen
        if (obstacle.x + obstacle.width < 0) {
            obstacles.splice(i, 1);
            continue;
        }

        // Check collision with player
        if (checkCollision(player, obstacle)) {
            hitPlayer(obstacle.type.damage);
            createExplosion(obstacle.x, obstacle.y, obstacle.type.color);
            obstacles.splice(i, 1);
            continue;
        }

        // Check collision with bullets
        for (let j = bullets.length - 1; j >= 0; j--) {
            if (checkCollision(bullets[j], obstacle)) {
                obstacle.health--;
                bullets.splice(j, 1);

                if (obstacle.health <= 0) {
                    game.score += 25;
                    createExplosion(obstacle.x, obstacle.y, obstacle.type.color);
                    obstacles.splice(i, 1);
                    updateMessage('Narrative control maintained!');
                    setTimeout(() => updateMessage(''), 1000);
                }
                break;
            }
        }
    }
}

function updateCollectibles() {
    for (let i = collectibles.length - 1; i >= 0; i--) {
        const collectible = collectibles[i];
        collectible.x -= collectible.speed;
        collectible.wobble += 0.1;

        // Remove if off screen
        if (collectible.x + collectible.width < 0) {
            collectibles.splice(i, 1);
            continue;
        }

        // Check collision with player
        if (checkCollision(player, collectible)) {
            game.hype = Math.min(100, game.hype + collectible.type.hype);
            game.score += collectible.type.score;
            createExplosion(collectible.x, collectible.y, collectible.type.color);
            collectibles.splice(i, 1);

            updateMessage(`+${collectible.type.score} - ${collectible.type.label}!`);
            setTimeout(() => updateMessage(''), 1000);
        }
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function hitPlayer(damage) {
    game.hype -= damage;

    // Create impact particles
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: player.x + player.width / 2,
            y: player.y + player.height / 2,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 30,
            maxLife: 30,
            color: '#ff0000',
            size: Math.random() * 4 + 2
        });
    }

    if (game.hype <= 0) {
        game.lives--;
        if (game.lives > 0) {
            game.hype = 100;
            updateMessage('HYPE DEPLETED! Life lost!');
            setTimeout(() => updateMessage(''), 2000);
        } else {
            gameOver();
        }
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 40,
            maxLife: 40,
            color: color,
            size: Math.random() * 5 + 2
        });
    }
}

function gameOver() {
    game.state = 'gameover';
    updateMessage(`GAME OVER! Score: ${game.score} | Press ENTER to restart`);
}

function updateDifficulty() {
    game.difficultyTimer++;

    if (game.difficultyTimer >= game.difficultyInterval) {
        game.difficultyTimer = 0;
        game.level++;
        game.speed = Math.min(5, game.speed + 0.3);
        game.spawnRate = Math.max(40, game.spawnRate - 5);

        updateMessage(`LEVEL ${game.level} - Difficulty increased!`);
        setTimeout(() => updateMessage(''), 2000);
    }
}

// ============================================
// RENDERING
// ============================================

function drawPlayer() {
    // Draw rocket body
    ctx.fillStyle = player.color;
    ctx.shadowBlur = 15;
    ctx.shadowColor = player.color;

    // Main body
    ctx.beginPath();
    ctx.moveTo(player.x + player.width, player.y + player.height / 2);
    ctx.lineTo(player.x + player.width * 0.3, player.y);
    ctx.lineTo(player.x, player.y + player.height / 2);
    ctx.lineTo(player.x + player.width * 0.3, player.y + player.height);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(player.x + player.width * 0.6, player.y + player.height / 2, 8, 0, Math.PI * 2);
    ctx.fill();

    // Engine glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#00ff00';
    ctx.fillStyle = '#00ff00';
    ctx.beginPath();
    ctx.arc(player.x, player.y + player.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
}

function drawBullets() {
    bullets.forEach(bullet => {
        ctx.fillStyle = bullet.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = bullet.color;
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });
    ctx.shadowBlur = 0;
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        // Draw emoji
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(obstacle.type.emoji, obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);

        // Draw border
        ctx.strokeStyle = obstacle.type.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = obstacle.type.color;
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);

        // Draw label
        ctx.font = '10px Courier New';
        ctx.fillStyle = obstacle.type.color;
        ctx.fillText(obstacle.type.label, obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height + 10);
    });
    ctx.shadowBlur = 0;
}

function drawCollectibles() {
    collectibles.forEach(collectible => {
        const wobbleOffset = Math.sin(collectible.wobble) * 5;

        // Draw emoji
        ctx.font = '35px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(collectible.type.emoji, collectible.x + collectible.width / 2, collectible.y + collectible.height / 2 + wobbleOffset);

        // Draw glow
        ctx.strokeStyle = collectible.type.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = collectible.type.color;
        ctx.strokeRect(collectible.x, collectible.y + wobbleOffset, collectible.width, collectible.height);
    });
    ctx.shadowBlur = 0;
}

function drawParticles() {
    particles.forEach(p => {
        const alpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.shadowBlur = 5;
        ctx.shadowColor = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
}

function drawStarfield() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 50; i++) {
        const x = (i * 37 + game.frameCount * 2) % canvas.width;
        const y = (i * 71) % canvas.height;
        const size = (i % 3) + 1;
        ctx.fillRect(x, y, size, size);
    }
}

function drawUI() {
    // Draw HUD on canvas
    ctx.fillStyle = '#0ff';
    ctx.font = '14px Courier New';
    ctx.textAlign = 'left';

    // Hype bar
    const barWidth = 200;
    const barHeight = 20;
    const barX = 10;
    const barY = 10;

    ctx.strokeStyle = '#0ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    const hypeWidth = (game.hype / 100) * barWidth;
    const hypeColor = game.hype > 50 ? '#00ff00' : game.hype > 25 ? '#ffff00' : '#ff0000';
    ctx.fillStyle = hypeColor;
    ctx.fillRect(barX + 2, barY + 2, hypeWidth - 4, barHeight - 4);

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`HYPE: ${Math.floor(game.hype)}%`, barX + barWidth / 2, barY + barHeight / 2 + 5);
}

function render() {
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw starfield
    drawStarfield();

    if (game.state === 'start') {
        ctx.fillStyle = '#0ff';
        ctx.font = '40px Courier New';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#0ff';
        ctx.fillText('MUSKISM: REALITY ESCAPE', canvas.width / 2, canvas.height / 2 - 50);

        ctx.font = '20px Courier New';
        ctx.fillStyle = '#0f0';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0f0';
        ctx.fillText('Press ENTER to begin', canvas.width / 2, canvas.height / 2 + 20);

        ctx.shadowBlur = 0;
    } else if (game.state === 'playing') {
        drawParticles();
        drawCollectibles();
        drawObstacles();
        drawBullets();
        drawPlayer();
        drawUI();
    } else if (game.state === 'gameover') {
        ctx.fillStyle = '#f00';
        ctx.font = '50px Courier New';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#f00';
        ctx.fillText('THE BUBBLE BURST', canvas.width / 2, canvas.height / 2 - 50);

        ctx.font = '30px Courier New';
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fff';
        ctx.fillText(`FINAL SCORE: ${game.score}`, canvas.width / 2, canvas.height / 2 + 20);

        ctx.font = '20px Courier New';
        ctx.fillStyle = '#0f0';
        ctx.fillText('Press ENTER to try again', canvas.width / 2, canvas.height / 2 + 70);

        ctx.shadowBlur = 0;
    }
}

// ============================================
// GAME LOOP
// ============================================

function gameLoop() {
    if (game.state === 'playing') {
        game.frameCount++;

        // Update
        updatePlayer();
        updateBullets();
        updateObstacles();
        updateCollectibles();
        updateParticles();
        updateDifficulty();

        // Spawn entities
        if (game.frameCount % game.spawnRate === 0) {
            if (Math.random() < 0.6) {
                spawnObstacle();
            } else {
                spawnCollectible();
            }
        }

        // Update DOM stats
        document.getElementById('score').textContent = game.score;
        document.getElementById('hype-display').textContent = Math.floor(game.hype);
        document.getElementById('lives').textContent = game.lives;
        document.getElementById('level').textContent = game.level;
    }

    // Render
    render();

    // Continue loop
    requestAnimationFrame(gameLoop);
}

// Start the game loop
gameLoop();
