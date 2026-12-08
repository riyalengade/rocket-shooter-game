Sample JavaScript game for Girls Who Code Columbus 
# 🚀 Building Space Shooter: A Student Coding Guide

Welcome, future game developers! In this guide, you will learn how 2D arcade shooter games work behind the scenes using HTML5 Canvas and JavaScript. By the end, you'll understand how continuous animation loops, player movement, shooting mechanics, and enemy spawning work!

---

## 🧭 Lesson 1: Canvas vs. Grid Games

Unlike Pac-Man (which moves step-by-step on a board grid), space shooters use continuous X and Y coordinates on an HTML5 `<canvas>` element.

* **Canvas Screen:** A blank 2D drawing area | Coordinates: (0,0) is the top-left corner
* **Rocket (Player):** Moves along horizontal X-axis | Left key: `x -= speed` | Right key: `x += speed`
* **Lasers & Enemies:** Move along vertical Y-axis | Lasers move UP (`y -= speed`) | Enemies move DOWN (`y += speed`)

---

## 🏎️ Lesson 2: The Game Loop (The Heartbeat)

In 2D canvas games, we continuously wipe the screen clean and redraw all objects 60 times per second using `requestAnimationFrame()`.

```js
function gameLoop() {
  // 1. Clear the canvas screen
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. Update positions
  updatePlayer();
  updateLasers();
  updateEnemies();

  // 3. Redraw everything
  drawPlayer();
  drawLasers();
  drawEnemies();

  // 4. Repeat loop 60 FPS
  requestAnimationFrame(gameLoop);
}
```

🚀 Lesson 3: Controlling the Rocket
We store the rocket's position in an object and update its X coordinate whenever arrow keys or 'A/D' keys are pressed.
```js
const player = {
  x: canvas.width / 2 - 25,
  y: canvas.height - 60,
  width: 50,
  height: 50,
  speed: 7
};

function drawPlayer() {
  ctx.fillStyle = 'cyan';
  ctx.fillRect(player.x, player.y, player.width, player.height);
}

// Move player within screen bounds
function updatePlayer() {
  if (keys['ArrowLeft'] && player.x > 0) {
    player.x -= player.speed;
  }
  if (keys['ArrowRight'] && player.x + player.width < canvas.width) {
    player.x += player.speed;
  }
}

```


💥 Lesson 4: Shooting Lasers
Every time a spacebar is pressed, a new laser object is created and pushed into a lasers array.
```js
const lasers = [];

function shootLaser() {
  lasers.push({
    x: player.x + player.width / 2 - 2,
    y: player.y,
    width: 4,
    height: 15,
    speed: 10
  });
}

function updateLasers() {
  for (let i = 0; i < lasers.length; i++) {
    lasers[i].y -= lasers[i].speed; // Move laser UP

    // Remove laser when it flies off-screen
    if (lasers[i].y < 0) {
      lasers.splice(i, 1);
      i--;
    }
  }
}

```



👾 Lesson 5: Enemies & AABB Collision Detection
Enemies spawn randomly at the top and move down. We check for collisions between lasers and enemies using Axis-Aligned Bounding Box (AABB) math.
```js
// Collision Detection Formula
function checkCollision(rect1, rect2) {
  return rect1.x < rect2.x + rect2.width &&
         rect1.x + rect1.width > rect2.x &&
         rect1.y < rect2.y + rect2.height &&
         rect1.y + rect1.height > rect2.y;
}

// Check if any laser hit an enemy
function handleCollisions() {
  lasers.forEach((laser, lIndex) => {
    enemies.forEach((enemy, eIndex) => {
      if (checkCollision(laser, enemy)) {
        score += 100;
        lasers.splice(lIndex, 1);
        enemies.splice(eIndex, 1);
      }
    });
  });
}
```

🎯 Challenges & Customization Ideas
Encourage students to customize their space shooter with these projects:
* **Triple Shot Power-Up:** Modify shootLaser() to fire 3 lasers at different angles when a power-up item is collected.
* **Health Bar & Shield:** Give the rocket 3 lives/health points instead of instant Game Over upon hitting an asteroid.
* **Boss Fight:** Spawn a large Boss Enemy every 1,000 points with a unique movement pattern.
* **Starfield Background:** Draw animated star particles moving downward to simulate fast space travel!


