(function () {
  'use strict';

  const view = document.getElementById('mission-view');
  const stage = document.getElementById('mission-stage');
  const canvas = document.getElementById('mission-canvas');
  const overlay = document.getElementById('mission-overlay');
  const overlayTitle = document.getElementById('mission-overlay-title');
  const overlayText = document.getElementById('mission-overlay-text');
  const startButton = document.getElementById('mission-start');
  const progress = document.getElementById('mission-progress');
  const message = document.getElementById('mission-message');
  const controls = document.querySelectorAll('[data-mission-direction]');

  const TILE = 30;
  const COLS = 32;
  const ROWS = 18;
  const directions = new Set();

  let game = null;
  let scene = null;
  let engineLoading = false;
  let wantsStart = false;
  let touchTarget = null;
  let touchPointerId = null;
  let pauseRequested = false;
  let resumeRequested = false;

  function setControls(enabled) {
    controls.forEach((control) => { control.disabled = !enabled; });
  }

  function setOverlay(title, text, label) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startButton.textContent = label;
    overlay.hidden = false;
  }

  function pauseMission() {
    if (!scene || pauseRequested || (!scene.scene.isActive() && !resumeRequested)) return;
    pauseRequested = true;
    resumeRequested = false;
    scene.scene.pause();
  }

  function resumeMission() {
    if (!scene || resumeRequested || (!pauseRequested && !scene.scene.isPaused())) return;
    resumeRequested = true;
    pauseRequested = false;
    scene.scene.resume();
  }

  function createGame() {
    if (game || !window.Phaser) return;
    const Phaser = window.Phaser;

    class HanniePacmanScene extends Phaser.Scene {
      constructor() {
        super('hannie-pacman');
      }

      init(data) {
        this.levelIndex = Number(data?.levelIndex || 0);
      }

      preload() {
        this.load.image('hannie-comic', 'images/comic.jpg');
      }

      createAvatar() {
        if (this.textures.exists('hannie-avatar')) return;
        const texture = this.textures.createCanvas('hannie-avatar', 64, 64);
        const drawing = texture.context;
        drawing.clearRect(0, 0, 64, 64);
        drawing.beginPath();
        drawing.arc(32, 32, 28, 0, Math.PI * 2);
        drawing.fillStyle = '#f3d5b6';
        drawing.fill();
        drawing.clip();
        if (this.textures.exists('hannie-comic')) {
          drawing.drawImage(this.textures.get('hannie-comic').getSourceImage(), 275, 0, 490, 490, 0, 0, 64, 64);
        }
        drawing.restore?.();
        drawing.strokeStyle = '#253a35';
        drawing.lineWidth = 4;
        drawing.beginPath();
        drawing.arc(32, 32, 28, 0, Math.PI * 2);
        drawing.stroke();
        texture.refresh();
      }

      create() {
        scene = this;
        this.levelIndex = Number(this.levelIndex || 0);
        this.phase = 'ready';
        this.elapsed = 0;
        this.score = 0;
        this.speedUntil = 0;
        this.shieldUntil = 0;
        this.patrolSlowUntil = 0;
        this.currentDirection = { x: 0, y: 0 };
        this.queuedDirection = { x: 0, y: 0 };
        this.lastMoveTime = 0;

        this.levels = [
          {
            name: 'MARKTPLATZ',
            rows: [
              '################################',
              '#P.......#...........#..........#',
              '#.###.##.#.#########.#.######.#.#',
              '#.....##.#.....#.....#......#...#',
              '###.#.##.#####.#.###.######.###.#',
              '#...#....#.....#...#......#.....#',
              '#.#####.##.#########.####.#####.#',
              '#.....#..#.....#.....#....#.....#',
              '#.###.#.####.#.#.#####.##.###.#.#',
              '#.#...#......#.#.....#.....#...#.#',
              '#.#.########.#.###.#.###.#.###.#',
              '#.#........#.#...#.#...#.#.....#',
              '#.########.#.###.#.###.#.####.#',
              '#..........#.....#.....#.......#',
              '#.########.#######.###########.#',
              '#.........................G....#',
              '#............................E.#',
              '################################'
            ],
            patrolCount: 3,
            patrolSpeed: 240
          },
          {
            name: 'KANALSTADT',
            rows: [
              '################################',
              '#P....#........#...............#',
              '#.###.#.######.#.#############.#',
              '#...#.#......#.#.........#....##',
              '###.#.######.#.######.##.#.###.#',
              '#...#......#.#......#..#.#.....#',
              '#.########.#.####.#.##.#.#####.#',
              '#..........#....#.#....#.......#',
              '#.########.####.#.######.####.##',
              '#........#......#......#......##',
              '#.######.########.####.#######.#',
              '#......#........G.#............#',
              '#.####.############.#########.#',
              '#.####......#.........#......#.#',
              '#.#########.#.#######.#.####.#.#',
              '#...........#.........#......G.#',
              '#.###########################E##',
              '################################'
            ],
            patrolCount: 4,
            patrolSpeed: 210
          },
          {
            name: 'BAHNHOF',
            rows: [
              '################################',
              '#P......#.........#............#',
              '#.####.#.#.######.#.###########.#',
              '#....#.#.#....G...#.........#..#',
              '##.#.#.#.######.######.###.#.#.#',
              '#..#.#.#......#......#...#.#...#',
              '#.##.#.######.#.####.#.###.###.#',
              '#.#..#......#.#....#.#..........',
              '#.#.#########.####.#.###########',
              '#.#...........#....#...........#',
              '#.############.#.########.###.#',
              '#..........G..#.....#.....#...#',
              '###.####.####.#.###.#.###.#.###',
              '#...#....#....#...#.#...#.#...#',
              '#.###.##.######.#.#.###.#.###.#',
              '#.....#..........#.........G.E.#',
              '#.##########################..#',
              '################################'
            ],
            patrolCount: 5,
            patrolSpeed: 185
          }
        ];

        this.level = this.levels[this.levelIndex];
        this.map = this.level.rows.map((row) => row.padEnd(COLS, '#').slice(0, COLS).split(''));
        this.createAvatar();
        this.drawMap();
        this.createEntities();

        if (wantsStart) this.begin();
        if (view.hidden || document.hidden) this.pause();
      }

      tileCenter(col, row) {
        return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
      }

      isWall(col, row) {
        return col < 0 || row < 0 || col >= COLS || row >= ROWS || this.map[row][col] === '#';
      }

      drawMap() {
        this.mapGraphics = this.add.graphics().setDepth(1);
        this.mapGraphics.fillStyle(0x0d1716);
        this.mapGraphics.fillRect(0, 0, COLS * TILE, ROWS * TILE);
        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            if (this.map[row][col] === '#') {
              const x = col * TILE;
              const y = row * TILE;
              this.mapGraphics.fillStyle(0x35544b).fillRoundedRect(x + 2, y + 2, TILE - 4, TILE - 4, 5);
              this.mapGraphics.lineStyle(2, 0x87a99c).strokeRoundedRect(x + 3, y + 3, TILE - 6, TILE - 6, 4);
            }
          }
        }

      }

      createEntities() {
        let playerPos = null;
        const patrolPositions = [];
        let exitPos = null;

        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            const symbol = this.map[row][col];
            if (symbol === 'P') playerPos = { col, row };
            if (symbol === 'G') patrolPositions.push({ col, row });
            if (symbol === 'E') exitPos = { col, row };
          }
        }

        playerPos = playerPos || { col: 1, row: 1 };
        const playerCenter = this.tileCenter(playerPos.col, playerPos.row);
        this.createAvatar();
        this.player = this.add.image(playerCenter.x, playerCenter.y, 'hannie-avatar').setDisplaySize(26, 26).setDepth(5);
        this.playerCol = playerPos.col;
        this.playerRow = playerPos.row;

        this.exitPos = exitPos || { col: COLS - 2, row: ROWS - 2 };
        const exitCenter = this.tileCenter(this.exitPos.col, this.exitPos.row);
        this.exitMarker = this.add.container(exitCenter.x, exitCenter.y);
        const exitRect = this.add.rectangle(0, 0, 30, 30, 0x7eb77d, 0.75).setStrokeStyle(3, 0x263b35);
        const exitText = this.add.text(0, 0, 'EXIT', { fontFamily: 'Georgia, serif', fontSize: '9px', fontStyle: 'bold', color: '#263b35' }).setOrigin(0.5);
        this.exitMarker.add([exitRect, exitText]).setDepth(4);

        this.patrols = patrolPositions.slice(0, this.level.patrolCount).map((pos, index) => {
          const center = this.tileCenter(pos.col, pos.row);
          const patrol = this.add.container(center.x, center.y);
          const lamp = this.add.circle(0, 0, 13, 0x963b3b).setStrokeStyle(3, 0xf5f1e5);
          const light = this.add.circle(0, 0, 5, 0xffdc62);
          patrol.add([lamp, light]).setDepth(5);
          patrol.col = pos.col;
          patrol.row = pos.row;
          patrol.nextMove = 0;
          patrol.direction = { x: 1, y: 0 };
          patrol.index = index;
          patrol.targetCol = pos.col;
          patrol.targetRow = pos.row;
          return patrol;
        });

        this.stations = [
          { col: 3, row: 3, label: 'A', done: false },
          { col: 15, row: 8, label: 'B', done: false },
          { col: 28, row: 15, label: 'C', done: false }
        ].map((station) => {
          if (this.isWall(station.col, station.row)) {
            station.col = station.col === 3 ? 5 : station.col === 15 ? 14 : 27;
          }
          const center = this.tileCenter(station.col, station.row);
          const container = this.add.container(center.x, center.y);
          const circle = this.add.circle(0, 0, 16, 0xf0c974).setStrokeStyle(4, 0x963b3b);
          const label = this.add.text(0, 0, station.label, { fontFamily: 'Georgia, serif', fontSize: '16px', fontStyle: 'bold', color: '#263b35' }).setOrigin(0.5);
          container.add([circle, label]).setDepth(5);
          station.marker = container;
          return station;
        });

        this.powerups = [];
        this.powerMarkers = [];
        const placements = [
          { col: 9, row: 5, kind: 'speed', label: 'FAHRRAD' },
          { col: 22, row: 9, kind: 'shield', label: 'MANTEL' },
          { col: 16, row: 14, kind: 'slow', label: 'SIGNAL' }
        ];
        placements.slice(0, this.levelIndex === 0 ? 2 : 3).forEach((item) => {
          if (this.isWall(item.col, item.row)) return;
          const center = this.tileCenter(item.col, item.row);
          const container = this.add.container(center.x, center.y);
          const color = item.kind === 'speed' ? 0xf0c974 : item.kind === 'shield' ? 0xb5d1ca : 0xffdc62;
          const circle = this.add.circle(0, 0, 14, color).setStrokeStyle(3, 0x263b35);
          const label = this.add.text(0, 0, item.label, { fontFamily: 'Georgia, serif', fontSize: '8px', fontStyle: 'bold', color: '#263b35' }).setOrigin(0.5);
          container.add([circle, label]).setDepth(5);
          item.collected = false;
          this.powerups.push(item);
          this.powerMarkers.push(container);
        });
      }

      begin() {
        wantsStart = false;
        directions.clear();
        touchTarget = null;
        this.phase = 'playing';
        this.elapsed = 0;
        this.score = 0;
        this.speedUntil = 0;
        this.shieldUntil = 0;
        this.patrolSlowUntil = 0;
        this.currentDirection = { x: 0, y: 0 };
        this.queuedDirection = { x: 0, y: 0 };
        this.powerups.forEach((powerup, index) => {
          powerup.collected = false;
          this.powerMarkers[index].setVisible(true);
        });
        this.delivered = 0;
        this.stations.forEach((station) => {
          station.done = false;
          station.marker.setAlpha(1);
        });
        progress.textContent = `Level ${this.levelIndex + 1} · Flugblätter: 0 / 3`;
        message.textContent = 'Suche die Stationen A, B und C';
        overlay.hidden = true;
        setControls(true);
        stage.focus({ preventScroll: true });
      }

      setDirection(direction) {
        if (this.phase !== 'playing') return;
        this.queuedDirection = direction;
        if (directions) directions.clear();
      }

      movePlayer(delta) {
        const stepTime = this.elapsed < this.speedUntil ? 75 : 110;
        if (this.elapsed - this.lastMoveTime < stepTime) return;
        this.lastMoveTime = this.elapsed;

        const canMove = (direction) => !this.isWall(this.playerCol + direction.x, this.playerRow + direction.y);
        if (canMove(this.queuedDirection)) this.currentDirection = this.queuedDirection;
        if (!canMove(this.currentDirection)) return;

        this.playerCol += this.currentDirection.x;
        this.playerRow += this.currentDirection.y;
        const center = this.tileCenter(this.playerCol, this.playerRow);
        this.player.setPosition(center.x, center.y);

        this.stations.forEach((station) => {
          if (!station.done && station.col === this.playerCol && station.row === this.playerRow) {
            station.done = true;
            station.marker.setAlpha(0.25);
            this.delivered++;
            progress.textContent = `Level ${this.levelIndex + 1} · Flugblätter: ${this.delivered} / 3`;
            message.textContent = `Flugblatt ${station.label} verteilt.`;
          }
        });

        this.powerups.forEach((powerup, index) => {
          if (!powerup.collected && powerup.col === this.playerCol && powerup.row === this.playerRow) {
            powerup.collected = true;
            this.powerMarkers[index].setVisible(false);
            if (powerup.kind === 'speed') {
              this.speedUntil = this.elapsed + 7000;
              message.textContent = 'Fahrrad: 7 Sekunden schneller.';
            } else if (powerup.kind === 'shield') {
              this.shieldUntil = this.elapsed + 6000;
              message.textContent = 'Mantel: 6 Sekunden unsichtbar.';
            } else {
              this.patrolSlowUntil = this.elapsed + 8000;
              message.textContent = 'Signalempfänger: 8 Sekunden langsamere Patrouillen.';
            }
          }
        });

        if (this.delivered === this.stations.length) {
          this.exitMarker.setAlpha(1);
          message.textContent = 'Alle Flugblätter verteilt – Ausgang erreichen.';
        }
      }

      movePatrol(patrol, delta) {
        if (this.elapsed < patrol.nextMove) return;
        patrol.nextMove = this.elapsed + (this.elapsed < this.patrolSlowUntil ? this.level.patrolSpeed * 1.7 : this.level.patrolSpeed);

        const candidates = [
          { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
        ].filter((direction) => !this.isWall(patrol.targetCol + direction.x, patrol.targetRow + direction.y));
        if (!candidates.length) return;

        if (!candidates.some((direction) => direction.x === patrol.direction.x && direction.y === patrol.direction.y)) {
          patrol.direction = candidates[Math.floor(Math.random() * candidates.length)];
        } else if (Math.random() < 0.35) {
          patrol.direction = candidates[Math.floor(Math.random() * candidates.length)];
        }

        patrol.targetCol += patrol.direction.x;
        patrol.targetRow += patrol.direction.y;
        const center = this.tileCenter(patrol.targetCol, patrol.targetRow);
        patrol.setPosition(center.x, center.y);
        patrol.col = patrol.targetCol;
        patrol.row = patrol.targetRow;
      }

      finish(success) {
        this.phase = 'finished';
        setControls(false);
        if (success) {
          if (this.levelIndex < this.levels.length - 1) {
            this.pendingNextLevel = true;
            setOverlay(`Level ${this.levelIndex + 1} geschafft`, 'Alle drei Flugblätter wurden verteilt und der Ausgang erreicht. Bereite dich auf die nächste Karte vor.', 'Nächstes Level');
          } else {
            setOverlay('Alle Karten geschafft', 'Hannie hat alle historischen Stadtkarten gemeistert.', 'Noch einmal spielen');
          }
        } else {
          setOverlay('Erfasst', 'Eine Patrouille hat Hannie entdeckt. Probiere die Karte erneut.', 'Erneut versuchen');
        }
        startButton.focus({ preventScroll: true });
      }

      beginNextLevel() {
        this.pendingNextLevel = false;
        this.scene.restart({ levelIndex: this.levelIndex < this.levels.length - 1 ? this.levelIndex + 1 : 0 });
      }

      update(time, delta) {
        if (view.hidden || document.hidden) {
          pauseMission();
          return;
        }
        if (this.phase !== 'playing') return;
        this.elapsed += Math.min(delta, 50);

        let horizontal = 0;
        let vertical = 0;
        if (directions.has('right')) horizontal = 1;
        else if (directions.has('left')) horizontal = -1;
        if (directions.has('down')) vertical = 1;
        else if (directions.has('up')) vertical = -1;
        if (horizontal || vertical) this.queuedDirection = { x: horizontal, y: vertical };

        if (touchTarget) {
          const playerCenter = this.tileCenter(this.playerCol, this.playerRow);
          const dx = touchTarget.x - playerCenter.x;
          const dy = touchTarget.y - playerCenter.y;
          if (Math.abs(dx) > Math.abs(dy)) this.queuedDirection = { x: dx > 0 ? 1 : -1, y: 0 };
          else this.queuedDirection = { x: 0, y: dy > 0 ? 1 : -1 };
        }

        this.movePlayer(delta);
        this.patrols.forEach((patrol) => this.movePatrol(patrol, delta));

        if (this.elapsed >= this.shieldUntil) {
          const caught = this.patrols.some((patrol) => Phaser.Math.Distance.Between(this.player.x, this.player.y, patrol.x, patrol.y) < 30);
          if (caught) {
            this.finish(false);
            return;
          }
        }

        if (this.delivered === this.stations.length) {
          const exitDistance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exitPos.x * TILE + TILE / 2, this.exitPos.y * TILE + TILE / 2);
          if (exitDistance < 32) this.finish(true);
        }
      }
    }

    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: canvas,
      width: COLS * TILE,
      height: ROWS * TILE,
      backgroundColor: '#0d1716',
      scene: HanniePacmanScene,
      render: { antialias: true }
    });
  }

  function loadEngine() {
    if (game) {
      if (scene) scene.begin();
      return;
    }
    if (window.Phaser) {
      createGame();
      return;
    }
    if (engineLoading) return;
    engineLoading = true;
    startButton.disabled = true;
    overlayText.textContent = 'Die Spielszene wird geladen.';
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/phaser@3.90.0/dist/phaser.min.js';
    script.onload = () => {
      engineLoading = false;
      startButton.disabled = false;
      createGame();
    };
    script.onerror = () => {
      engineLoading = false;
      wantsStart = false;
      startButton.disabled = false;
      setControls(false);
      setOverlay('Spiel nicht verfügbar', 'Die Spielbibliothek konnte nicht geladen werden. Bitte prüfe deine Internetverbindung.', 'Erneut versuchen');
    };
    document.head.append(script);
  }

  function startMission() {
    if (scene && scene.pendingNextLevel) {
      scene.beginNextLevel();
      return;
    }
    if (scene && scene.phase === 'finished') {
      scene.begin();
      return;
    }
    wantsStart = true;
    loadEngine();
  }

  startButton.addEventListener('click', startMission);
  document.getElementById('mission-restart').addEventListener('click', () => {
    if (scene) scene.begin();
    else startMission();
  });

  controls.forEach((control) => {
    const direction = control.dataset.missionDirection;
    control.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (control.disabled) return;
      try { control.setPointerCapture(event.pointerId); } catch (error) {}
      directions.add(direction);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
      control.addEventListener(name, () => directions.delete(direction));
    });
  });

  const keyDirections = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  window.addEventListener('keydown', (event) => {
    if (!keyDirections[event.key] || view.hidden || document.hidden || !scene || scene.phase !== 'playing') return;
    if (event.target instanceof Element && (event.target.isContentEditable || event.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
    event.preventDefault();
    directions.add(keyDirections[event.key]);
  });
  window.addEventListener('keyup', (event) => {
    if (keyDirections[event.key]) directions.delete(keyDirections[event.key]);
  });

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    if (!scene || scene.phase !== 'playing') return;
    event.preventDefault();
    touchPointerId = event.pointerId;
    const canvasElement = canvas.querySelector('canvas');
    if (!canvasElement) return;
    const rect = canvasElement.getBoundingClientRect();
    touchTarget = {
      x: (event.clientX - rect.left) / rect.width * COLS * TILE,
      y: (event.clientY - rect.top) / rect.height * ROWS * TILE
    };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (touchPointerId !== event.pointerId || !scene) return;
    const canvasElement = canvas.querySelector('canvas');
    if (!canvasElement) return;
    const rect = canvasElement.getBoundingClientRect();
    touchTarget = {
      x: (event.clientX - rect.left) / rect.width * COLS * TILE,
      y: (event.clientY - rect.top) / rect.height * ROWS * TILE
    };
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
    canvas.addEventListener(name, (event) => {
      if (touchPointerId !== event.pointerId) return;
      touchPointerId = null;
      touchTarget = null;
    });
  });
})();
