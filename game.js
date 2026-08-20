// Find the parts of the web page that the game needs to update or draw on.
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const scoreLabel = document.querySelector('#score');
const livesLabel = document.querySelector('#lives');
const powerShieldLabel = document.querySelector('#powerShield');
const powerShieldStatus = document.querySelector('#powerShieldStatus');
const message = document.querySelector('#message');
const startButton = document.querySelector('#startButton');

// --- STUDENT SETTINGS ------------------------------------------------------
// Change these values in code, then refresh the browser to try the new game.
// Add any new obstacle object to obstacleTypes. Unknown types use a simple
// circle, so they still work until students write a custom drawing style below.
const GAME_SETTINGS = {
  rocket: { bodyColor: '#e9f6ff', flameColor: '#ff9e45', speed: 7 },
  obstacleSpeed: 1, // Try .7 for slower or 1.5 for faster obstacles.
  obstacleTypes: [
    { type: 'meteor', color: '#bd6d48', speedMultiplier: 1 }
  ]
};

// These values remember which player controls are being held down.
const keys = { left: false, right: false, fire: false };
let rocket, lasers, obstacles, powerUps, score, lives, running, lastShot, obstacleTimer, powerUpTimer, shieldUntil, animationFrame;

// Create a random star field once. The stars stay in the same places during a game.
const stars = Array.from({ length: 95 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  size: Math.random() * 2 + 1
}));

function resetGame() {
  rocket = { x: canvas.width / 2 - 25, y: canvas.height - 80, width: 50, height: 60, speed: GAME_SETTINGS.rocket.speed };
  lasers = [];
  obstacles = [];
  powerUps = [];
  score = 0;
  lives = 3;
  lastShot = 0;
  obstacleTimer = 0;
  powerUpTimer = 0;
  shieldUntil = 0;
  updateLabels();
}

function updateLabels(now = performance.now()) {
  // Keep the text above the game in sync with the game's data.
  scoreLabel.textContent = score;
  livesLabel.textContent = lives;
  const secondsLeft = Math.max(0, Math.ceil((shieldUntil - now) / 1000));
  powerShieldLabel.textContent = secondsLeft ? `Power shield: ${secondsLeft}s` : '';
  powerShieldStatus.hidden = !secondsLeft;
}

function drawRocket() {
  // Draw the rocket from a few simple shapes: flame, body, window, and wings.
  const { x, y, width, height } = rocket;
  ctx.fillStyle = GAME_SETTINGS.rocket.flameColor;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + height - 4);
  ctx.lineTo(x + 25, y + height + 14);
  ctx.lineTo(x + 34, y + height - 4);
  ctx.fill();
  ctx.fillStyle = GAME_SETTINGS.rocket.bodyColor;
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.fill();
  ctx.fillStyle = '#4d91d7';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + 25, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e84f64';
  ctx.fillRect(x - 8, y + 42, 14, 10);
  ctx.fillRect(x + width - 6, y + 42, 14, 10);
}

function drawObstacle(obstacle) {
  // Each obstacle type uses a different drawing style.
  if (obstacle.type === 'comet') {
    ctx.fillStyle = '#d9f5ff';
    ctx.beginPath();
    ctx.moveTo(obstacle.x - obstacle.radius * 3, obstacle.y + obstacle.radius / 2);
    ctx.lineTo(obstacle.x, obstacle.y - obstacle.radius / 2);
    ctx.lineTo(obstacle.x, obstacle.y + obstacle.radius);
    ctx.fill();
  }
  if (obstacle.type === 'ufo') {
    ctx.fillStyle = '#8df5b0';
    ctx.beginPath();
    ctx.ellipse(obstacle.x, obstacle.y + obstacle.radius / 3, obstacle.radius * 1.25, obstacle.radius / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = obstacle.color;
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.radius / 1.7, Math.PI, 0);
    ctx.fill();
    return;
  }
  ctx.fillStyle = obstacle.color;
  ctx.beginPath();
  ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#75412f';
  ctx.beginPath();
  ctx.arc(obstacle.x - obstacle.radius / 3, obstacle.y - obstacle.radius / 4, obstacle.radius / 4, 0, Math.PI * 2);
  ctx.arc(obstacle.x + obstacle.radius / 3, obstacle.y + obstacle.radius / 4, obstacle.radius / 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShieldPowerUp(powerUp) {
  // The S token is a shield power-up the player can collect.
  ctx.fillStyle = '#70f0ff';
  ctx.beginPath();
  ctx.arc(powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2, powerUp.width / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#164589';
  ctx.beginPath();
  ctx.arc(powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2, powerUp.width / 2 - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText('S', powerUp.x + powerUp.width / 2, powerUp.y + 27);
}

function overlaps(a, b) {
  // Return true when two rectangular areas touch or overlap.
  // We use it to detect collisions, such as a laser hitting a meteor
  // or the rocket collecting a power-up. Each object needs x, y, width, and height.
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function shoot(now) {
  // Limit firing so holding Space does not create too many lasers at once.
  if (now - lastShot < 280) return;
  lasers.push({ x: rocket.x + rocket.width / 2 - 3, y: rocket.y - 8, width: 6, height: 18 });
  lastShot = now;
}

function endGame() {
  // Stop the animation and show the final score message.
  running = false;
  cancelAnimationFrame(animationFrame);
  message.innerHTML = `<h2>Mission complete!</h2><p>You scored ${score} point${score === 1 ? '' : 's'}.</p><button id="startButton" type="button">Play again</button>`;
  message.classList.remove('hidden');
  document.querySelector('#startButton').addEventListener('click', startGame, { once: true });
}

function update(now) {
  // Move game objects, create new objects, and check for collisions.
  if (!running) return;
  if (keys.left) rocket.x = Math.max(0, rocket.x - rocket.speed);
  if (keys.right) rocket.x = Math.min(canvas.width - rocket.width, rocket.x + rocket.speed);
  if (keys.fire) shoot(now);

  obstacleTimer += 1;
  if (obstacleTimer > Math.max(20, 58 - score * 2)) {
    const radius = 16 + Math.random() * 15;
    const obstacleStyle = GAME_SETTINGS.obstacleTypes[Math.floor(Math.random() * GAME_SETTINGS.obstacleTypes.length)];
    obstacles.push({
      x: radius + Math.random() * (canvas.width - radius * 2),
      y: -radius,
      radius,
      speed: (1.6 + Math.random() * 1.8 + score * .05) * GAME_SETTINGS.obstacleSpeed * obstacleStyle.speedMultiplier,
      color: obstacleStyle.color,
      type: obstacleStyle.type
    });
    obstacleTimer = 0;
  }
  powerUpTimer += 1;
  if (powerUpTimer > 480 + Math.random() * 260) {
    // Drop shield power-ups less often than meteors.
    powerUps.push({ x: 20 + Math.random() * (canvas.width - 60), y: -35, width: 36, height: 36, speed: 2 });
    powerUpTimer = 0;
  }

  lasers.forEach(laser => laser.y -= 11);
  obstacles.forEach(obstacle => obstacle.y += obstacle.speed);
  powerUps.forEach(powerUp => powerUp.y += powerUp.speed);
  lasers = lasers.filter(laser => laser.y + laser.height > 0);
  powerUps = powerUps.filter(powerUp => {
    if (overlaps(rocket, powerUp)) {
      shieldUntil = now + 7000;
      updateLabels(now);
      return false;
    }
    return powerUp.y < canvas.height;
  });

  obstacles = obstacles.filter(obstacle => {
    const obstacleBox = { x: obstacle.x - obstacle.radius, y: obstacle.y - obstacle.radius, width: obstacle.radius * 2, height: obstacle.radius * 2 };
    if (overlaps(rocket, obstacleBox)) {
      // An active power shield absorbs the hit instead of using a life.
      if (now >= shieldUntil) lives -= 1;
      updateLabels(now);
      return false;
    }
    const hit = lasers.findIndex(laser => overlaps(laser, obstacleBox));
    if (hit >= 0) { lasers.splice(hit, 1); score += 10; updateLabels(); return false; }
    return obstacle.y - obstacle.radius < canvas.height;
  });
  updateLabels(now);
  if (lives <= 0) return endGame();
}

function draw() {
  // Paint one complete game frame, from the background to the rocket.
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0a1740'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  stars.forEach(star => ctx.fillRect(star.x, star.y, star.size, star.size));
  lasers.forEach(laser => { ctx.fillStyle = '#75f5ff'; ctx.fillRect(laser.x, laser.y, laser.width, laser.height); });
  obstacles.forEach(drawObstacle);
  powerUps.forEach(drawShieldPowerUp);
  drawRocket();
  if (performance.now() < shieldUntil) {
    ctx.strokeStyle = '#70f0ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rocket.x + rocket.width / 2, rocket.y + rocket.height / 2, 47, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// requestAnimationFrame calls this function before the browser draws the next screen.
function loop(now) { update(now); draw(); if (running) animationFrame = requestAnimationFrame(loop); }
function startGame() { resetGame(); running = true; message.classList.add('hidden'); animationFrame = requestAnimationFrame(loop); }

function bindHold(button, key) {
  button.addEventListener('pointerdown', event => { event.preventDefault(); keys[key] = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => button.addEventListener(type, () => { keys[key] = false; }));
}
document.addEventListener('keydown', event => {
  if (['ArrowLeft', 'a', 'A'].includes(event.key)) keys.left = true;
  if (['ArrowRight', 'd', 'D'].includes(event.key)) keys.right = true;
  if (event.code === 'Space') { event.preventDefault(); keys.fire = true; }
});
document.addEventListener('keyup', event => {
  if (['ArrowLeft', 'a', 'A'].includes(event.key)) keys.left = false;
  if (['ArrowRight', 'd', 'D'].includes(event.key)) keys.right = false;
  if (event.code === 'Space') keys.fire = false;
});
bindHold(document.querySelector('#leftButton'), 'left');
bindHold(document.querySelector('#rightButton'), 'right');
bindHold(document.querySelector('#fireButton'), 'fire');
startButton.addEventListener('click', startGame);
resetGame(); draw();
