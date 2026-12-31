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

  const TILE = 32;
  const COLS = 30;
  const ROWS = 18;
  const directions = new Set();

  let game = null;
  let scene = null;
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

    class StealthScene extends Phaser.Scene {
      constructor() {
        super('red-hair-black-night');
      }

      init(data) {
        const registryIndex = this.registry?.get('selectedLevelIndex');
        this.levelIndex = Number.isInteger(data?.levelIndex) ? data.levelIndex : (Number.isInteger(registryIndex) ? registryIndex : 0);
      }

      preload() {
        this.load.image('hannie-comic', 'images/comic.jpg');
      }

      createAvatar() {
        if (this.textures.exists('hannie-stealth')) return;
        const texture = this.textures.createCanvas('hannie-stealth', 48, 48);
        const drawing = texture.context;
        drawing.clearRect(0, 0, 48, 48);
        drawing.beginPath();
        drawing.arc(24, 24, 21, 0, Math.PI * 2);
        drawing.clip();
        if (this.textures.exists('hannie-comic')) {
          drawing.drawImage(this.textures.get('hannie-comic').getSourceImage(), 275, 0, 490, 490, 0, 0, 48, 48);
        }
        drawing.restore();
        drawing.strokeStyle = '#f1ead8';
        drawing.lineWidth = 4;
        drawing.beginPath();
        drawing.arc(24, 24, 21, 0, Math.PI * 2);
        drawing.stroke();
        texture.refresh();
      }

      create() {
        scene = this;
        this.levelIndex = Number(this.levelIndex || 0);
        this.phase = 'ready';
        this.elapsed = 0;
        this.doneActions = 0;
        this.shieldUntil = 0;
        this.detected = false;
        this.currentDirection = { x: 0, y: 0 };
        this.queuedDirection = { x: 0, y: 0 };
        this.lastMoveTime = 0;

        this.levels = [
          {
            name: 'MARKTPLATZ HAARLEM',
            timeLimit: 90,
            beamRange: 170,
            rows: [
              '##############################',
              '#P...#.........#.......#......#',
              '#.#..#.#.####..#.####..#.###..#',
              '#.#....#....#..#....#.....#...#',
              '#.########.#.####.##.#####.#..#',
              '#..........#....#.#......#.#..#',
              '#.####.###.####.#.####.##.#.##',
              '#.#......#......#......#....#.#',
              '#.#.####.####.#####.###.####.#',
              '#.#....#.#........#...#......#',
              '#.####.#.#.######.###.####.#.#',
              '#......#.#......#.....#....#.#',
              '#.####.#.######.#####.####..#',
              '#......#........#...........#A#',
              '#.####.#########.######.####.#',
              '#..........S.....#...........E.#',
              '#............................#',
              '##############################'
            ],
            patrols: [
              { points: [{x:4,y:5},{x:12,y:5},{x:12,y:9},{x:4,y:9}], speed: 900 },
              { points: [{x:18,y:3},{x:25,y:3},{x:26,y:11},{x:18,y:11}], speed: 1050 }
            ],
            actions: [
              { col: 13, row: 13, type: 'FLUGBLÄTTER VERTEILEN', icon: 'F' },
              { col: 24, row: 15, type: 'KABEL SABOTIEREN', icon: 'S' }
            ]
          },
          {
            name: 'KANALSTADT',
            timeLimit: 75,
            beamRange: 150,
            headquarters: { col: 12, row: 7, reinforcementEvery: 20000, maxPatrols: 5 },
            rows: [
              '##############################',
              '#P...........................#',
              '#..###..###..###..###..###...#',
              '#..###..###..###..###..###...#',
              '#..###..###..###..###..###...#',
              '#.......###..................#',
              '#..###..###..###......###....#',
              '#..###..###..###......###....#',
              '#..###..###..###......###....#',
              '#............###.............#',
              '#..###..###......###..####...#',
              '#..###..###......###..####...#',
              '#..###..###......###..####...#',
              '#............................#',
              '#...........###..............#',
              '#...........###.............E#',
              '#............................#',
              '##############################'
            ],
            patrols: [
              { points: [{x:6,y:5},{x:6,y:9}], speed: 800 },
              { points: [{x:20,y:5},{x:26,y:5},{x:26,y:9},{x:20,y:9}], speed: 950 },
              { points: [{x:2,y:13},{x:10,y:13},{x:10,y:16},{x:2,y:16}], speed: 850 }
            ],
            actions: [
              { col: 21, row: 3, type: 'MITSTREITER TREFFEN', icon: 'M' },
              { col: 23, row: 9, type: 'FUNKSIGNAL STÖREN', icon: 'S' },
              { col: 8, row: 13, type: 'FLUGBLÄTTER VERTEILEN', icon: 'F' }
            ]
          },
          {
            name: 'BAHNHOF BEI NACHT',
            timeLimit: 60,
            beamRange: 135,
            headquarters: { col: 27, row: 2, reinforcementEvery: 14000, maxPatrols: 7 },
            rows: [
              '##############################',
              '#P...#.........#.............#',
              '#.##.#.######.#.##########.#.#',
              '#....#......#.#..........#.#.#',
              '####.######.#.########.#.#.#.#',
              '#..........#..........#.#...#',
              '#.########.########.##.###.#.#',
              '#........#.........#...#.....#',
              '#.######.#########.###.###.#.#',
              '#.#......#.........#.....#...#',
              '#.#.####.####.#####.#####.###',
              '#.#....#......#.....#.........',
              '#.####.########.###.#########',
              '#............................#',
              '#............................#',
              '#..........................E.#',
              '#............................#',
              '##############################'
            ],
            patrols: [
              { points: [{x:18,y:7},{x:24,y:7},{x:24,y:11},{x:18,y:11}], speed: 720 },
              { points: [{x:15,y:3},{x:26,y:3},{x:26,y:13},{x:15,y:13}], speed: 830 },
              { points: [{x:5,y:15},{x:20,y:15},{x:20,y:8},{x:5,y:8}], speed: 760 }
            ],
            actions: [
              { col: 15, row: 9, type: 'MITSTREITER TREFFEN', icon: 'M' },
              { col: 24, row: 13, type: 'KABEL SABOTIEREN', icon: 'S' },
              { col: 8, row: 7, type: 'FLUGBLÄTTER VERTEILEN', icon: 'F' }
            ]
          }
        ];

        this.level = this.levels[this.levelIndex];
        this.map = this.level.rows.map((row) => row.padEnd(COLS, '#').slice(0, COLS).split(''));
        this.breakHouseClusters();
        this.createAvatar();
        this.drawMap();
        this.createEntities();
        if (wantsStart) this.begin();
        if (view.hidden || document.hidden) pauseMission();
      }

      breakHouseClusters() {
        const protectedTiles = new Set();
        for (let col = 0; col < COLS; col++) {
          this.map[0][col] = '#';
          this.map[ROWS - 1][col] = '#';
        }
        for (let row = 0; row < ROWS; row++) {
          this.map[row][0] = '#';
          this.map[row][COLS - 1] = '#';
        }
        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            if (this.map[row][col] === 'P') protectedTiles.add(col + '/' + row);
            if (this.map[row][col] === 'E') protectedTiles.add(col + '/' + row);
            if (this.map[row][col] === 'A' || this.map[row][col] === 'S') protectedTiles.add(col + '/' + row);
          }
        }
        this.level.actions.forEach((action) => protectedTiles.add(action.col + '/' + action.row));
        if (this.level.headquarters) protectedTiles.add(this.level.headquarters.col + '/' + this.level.headquarters.row);

        for (let row = 1; row < ROWS - 1; row++) {
          for (let col = 1; col < COLS - 4; col++) {
            const topFive = [0,1,2,3,4].every((offset) => this.map[row][col + offset] === '#');
            const bottomFive = [0,1,2,3,4].every((offset) => this.map[row + 1][col + offset] === '#');
            if (!topFive || !bottomFive) continue;

            const openings = [
              { c: col + 2, r: row },
              { c: col + 2, r: row + 1 },
              { c: col, r: row },
              { c: col + 4, r: row + 1 }
            ];
            const opening = openings.find((point) => !protectedTiles.has(point.c + '/' + point.r));
            if (opening) this.map[opening.r][opening.c] = '.';
          }
        }
      }

      tileCenter(col, row) {
        return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
      }

      isWall(col, row) {
        return col < 0 || row < 0 || col >= COLS || row >= ROWS || this.map[row][col] === '#';
      }

      drawMap() {
        this.mapGraphics = this.add.graphics().setDepth(1);
        this.mapGraphics.fillStyle(0x10191e).fillRect(0, 0, COLS * TILE, ROWS * TILE);

        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            if (this.map[row][col] === '#') {
              const x = col * TILE;
              const y = row * TILE;
              const variant = (col * 7 + row * 5 + this.levelIndex * 3) % 8;
              const facadeColors = [0x263f38, 0x314941, 0x5e6b57, 0x6d5b4e, 0x5b6658, 0x7a4f42, 0x6a7562, 0x495b62];
              this.mapGraphics.fillStyle(facadeColors[variant]).fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

              if (variant === 0) {
                this.mapGraphics.fillStyle(0x8d4f42).fillRect(x + 4, y + 5, TILE - 8, TILE - 7);
                this.mapGraphics.fillStyle(0xe4c66c).fillRect(x + 7, y + 12, 7, 7).fillRect(x + 18, y + 12, 7, 7);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 12, y + 22, 8, 10);
              } else if (variant === 1) {
                this.mapGraphics.fillStyle(0x3e3028).fillTriangle(x + 1, y + 4, x + TILE / 2, y - 11, x + TILE - 1, y + 4);
                this.mapGraphics.lineStyle(2, 0x1d2928).strokeTriangle(x + 1, y + 4, x + TILE / 2, y - 11, x + TILE - 1, y + 4);
                this.mapGraphics.fillStyle(0xe4c66c).fillRect(x + 7, y + 12, 7, 8).fillRect(x + 18, y + 12, 7, 8);
              } else if (variant === 2) {
                this.mapGraphics.fillStyle(0x493931).fillRect(x + 1, y - 5, TILE - 2, 10);
                this.mapGraphics.lineStyle(2, 0x1d2928).strokeRect(x + 1, y - 5, TILE - 2, 10);
                this.mapGraphics.fillStyle(0xc6b66f).fillRect(x + 5, y + 10, TILE - 10, 8);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 11, y + 21, 10, 11);
              } else if (variant === 3) {
                this.mapGraphics.fillStyle(0x4a3b31).fillRect(x + 2, y - 7, TILE - 4, 12);
                this.mapGraphics.fillStyle(0xe4c66c).fillRect(x + 6, y + 12, 8, 8).fillRect(x + 19, y + 12, 6, 8);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 12, y + 22, 8, 10);
              } else if (variant === 4) {
                this.mapGraphics.fillStyle(0x3e3028).fillTriangle(x + 1, y + 3, x + TILE / 2, y - 8, x + TILE - 1, y + 3);
                this.mapGraphics.lineStyle(2, 0x1d2928).strokeTriangle(x + 1, y + 3, x + TILE / 2, y - 8, x + TILE - 1, y + 3);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 5, y + 12, 8, 8).fillRect(x + 19, y + 12, 8, 8);
                this.mapGraphics.fillStyle(0xd7c78f).fillRect(x + 14, y + 24, 5, 8);
              } else if (variant === 5) {
                this.mapGraphics.fillStyle(0x8d4f42).fillRect(x + 3, y + 4, TILE - 6, TILE - 6);
                this.mapGraphics.fillStyle(0xe4c66c).fillRect(x + 6, y + 11, 7, 7).fillRect(x + 20, y + 11, 5, 7);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 13, y + 22, 6, 10);
              } else if (variant === 6) {
                this.mapGraphics.fillStyle(0x6a7562).fillRect(x + 2, y + 4, TILE - 4, TILE - 6);
                this.mapGraphics.fillStyle(0xd2bf82).fillRect(x + 5, y + 9, TILE - 10, 5);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 7, y + 18, 7, 14).fillRect(x + 18, y + 18, 7, 14);
              } else {
                this.mapGraphics.fillStyle(0x495b62).fillRect(x + 2, y + 3, TILE - 4, TILE - 5);
                this.mapGraphics.fillStyle(0xbda870).fillRect(x + 5, y + 8, 8, 7).fillRect(x + 19, y + 8, 8, 7);
                this.mapGraphics.lineStyle(2, 0x26352f).lineBetween(x + 3, y + 17, x + TILE - 3, y + 17);
                this.mapGraphics.fillStyle(0x26352f).fillRect(x + 12, y + 21, 8, 11);
              }

              this.mapGraphics.lineStyle(1, 0x26352f, 0.7).strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
            } else {
              const p = this.tileCenter(col, row);
              this.mapGraphics.fillStyle((col + row) % 5 === 0 ? 0x1d2928 : 0x172220).fillCircle(p.x, p.y, 2);
            }
          }
        }
      }

      createEntities() {
        let playerPos = { col: 1, row: 1 };
        let exitPos = { col: COLS - 2, row: ROWS - 2 };

        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            if (this.map[row][col] === 'P') playerPos = { col, row };
            if (this.map[row][col] === 'E') exitPos = { col, row };
          }
        }

        const playerCenter = this.tileCenter(playerPos.col, playerPos.row);
        this.player = this.add.image(playerCenter.x, playerCenter.y, 'hannie-stealth').setDisplaySize(34, 34).setDepth(8);
        this.playerCol = playerPos.col;
        this.playerRow = playerPos.row;

        const exitCenter = this.tileCenter(exitPos.col, exitPos.row);
        this.exitMarker = this.add.container(exitCenter.x, exitCenter.y);
        const exitCircle = this.add.circle(0, 0, 20, 0x7eb77d, 0.55).setStrokeStyle(4, 0xdce8d4);
        const exitRing = this.add.circle(0, 0, 27, 0x7eb77d, 0).setStrokeStyle(4, 0xbfe6a3, 0.95);
        const exitText = this.add.text(0, 0, 'Flucht', { fontFamily: 'Georgia, serif', fontSize: '10px', fontStyle:'bold', color:'#26352f' }).setOrigin(0.5);
        this.exitMarker.add([exitRing, exitCircle, exitText]).setDepth(4);
        this.exitRing = exitRing;
        this.exitMarker.setAlpha(0.22);
        this.exitPos = exitPos;

        this.actionMarkers = this.level.actions.map((action) => {
          const center = this.tileCenter(action.col, action.row);
          const marker = this.add.container(center.x, center.y);
          const circle = this.add.circle(0, 0, 18, 0xe4c66c).setStrokeStyle(3, 0x26352f);
          const pulseRing = this.add.circle(0, 0, 24, 0xffdc62, 0).setStrokeStyle(4, 0xffed9f, 0.95);
          const icon = this.add.graphics();
          icon.lineStyle(3, 0x26352f);
          icon.fillStyle(0xf8f1dc).fillCircle(-3, -3, 8);
          icon.strokeCircle(-3, -3, 8);
          icon.lineStyle(4, 0x963b3b).lineBetween(3, 3, 10, 10);
          icon.fillStyle(0x26352f).fillCircle(-6, -5, 1).fillCircle(-1, -5, 1);
          marker.add([pulseRing, circle, icon]).setDepth(5);
          action.pulseRing = pulseRing;
          this.tweens.add({ targets: pulseRing, scaleX: 1.55, scaleY: 1.55, alpha: 0.15, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          this.tweens.add({ targets: marker, scaleX: 1.08, scaleY: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          action.done = false;
          action.marker = marker;
          return marker;
        });

        this.patrols = this.level.patrols.map((patrol, index) => {
          const start = patrol.points[0];
          const center = this.tileCenter(start.x, start.y);
          const lamp = this.add.container(center.x, center.y);
          const body = this.add.circle(0, 0, 13, 0x963b3b).setStrokeStyle(3, 0xf1ead8);
          const bulb = this.add.circle(0, 0, 5, 0xffdc62);
          lamp.add([body, bulb]).setDepth(7);
          lamp.pointIndex = 0;
          lamp.nextMove = 0;
          lamp.direction = {x:1,y:0};
          lamp.beamBaseAngle = 0;
          lamp.nextSwing = 800 + Math.random() * 2200;
          lamp.index = index;
          lamp.speed = patrol.speed;
          lamp.points = patrol.points;
          lamp.beam = this.add.graphics().setDepth(6);
          return lamp;
        });

        if (this.level.headquarters) {
          const headquarters = this.level.headquarters;
          const center = this.tileCenter(headquarters.col, headquarters.row);
          this.headquartersMarker = this.add.container(center.x, center.y);
          const building = this.add.rectangle(0, 0, 28, 28, 0x314941).setStrokeStyle(3, 0xf1ead8);
          const roof = this.add.graphics();
          roof.fillStyle(0x4a3b31).fillTriangle(0, -17, -18, 0, 18, 0);
          roof.lineStyle(2, 0x26352f).strokeTriangle(0, -17, -18, 0, 18, 0);
          roof.fillStyle(0xe4c66c).fillRect(-8, 7, 6, 6).fillRect(2, 7, 6, 6);
          const alarm = this.add.circle(0, -8, 5, 0xffdc62).setStrokeStyle(2, 0x963b3b);
          const pulseRing = this.add.circle(0, 0, 23, 0xffdc62, 0).setStrokeStyle(4, 0xff7770, 0.9);
          this.tweens.add({ targets: pulseRing, scaleX: 1.55, scaleY: 1.55, alpha: 0.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          const label = this.add.text(0, 24, 'HAUPTQUARTIER', { fontFamily:'Georgia, serif', fontSize:'8px', fontStyle:'bold', color:'#26352f', backgroundColor:'#f1ead8', padding:{x:3,y:2} }).setOrigin(0.5);
          this.headquartersMarker.add([pulseRing, building, roof, alarm, label]).setDepth(7);
        }
      }

      createReinforcement() {
        if (!this.level.headquarters || this.patrols.length >= this.level.headquarters.maxPatrols) return;
        const hq = this.level.headquarters;
        const center = this.tileCenter(hq.col, hq.row);
        const patrol = this.add.container(center.x, center.y);
        const body = this.add.circle(0, 0, 13, 0x963b3b).setStrokeStyle(3, 0xf1ead8);
        const bulb = this.add.circle(0, 0, 5, 0xffdc62);
        patrol.add([body, bulb]).setDepth(7);
        patrol.pointIndex = 0;
        patrol.nextMove = 0;
        patrol.direction = {x:1,y:0};
        patrol.nextSwing = 800 + Math.random() * 2200;
        patrol.speed = Math.max(650, 900 - this.levelIndex * 100);
        const reinforcementRoutes = this.level.patrols.map((patrol) => patrol.points);
        patrol.points = reinforcementRoutes[Math.floor(Math.random() * reinforcementRoutes.length)].filter((point) => !this.isWall(point.x, point.y));
        patrol.beam = this.add.graphics().setDepth(6);
        patrol.beamSwing = 0;
        this.patrols.push(patrol);
        message.textContent = `Alarm! Neue Patrouille. ${this.nextObjectiveText()}`;
      }

      restartCurrentLevel(levelIndex) {
        wantsStart = true;
        directions.clear();
        touchTarget = null;
        this.pendingNextLevel = false;
        this.scene.stop();
        this.scene.start('red-hair-black-night', { levelIndex: Number.isInteger(levelIndex) ? levelIndex : this.levelIndex });
      }

      begin() {
        wantsStart = false;
        directions.clear();
        touchTarget = null;
        this.phase = 'playing';
        this.elapsed = 0;
        this.doneActions = 0;
        this.deadline = this.level.timeLimit * 1000;
        this.shieldUntil = 0;
        this.detected = false;
        this.currentDirection = {x:0,y:0};
        this.queuedDirection = {x:0,y:0};
        this.lastMoveTime = 0;
        this.lastExitHint = '';
        this.exitPulseActive = false;
        if (this.exitRing) {
          this.tweens.killTweensOf(this.exitRing);
          this.tweens.killTweensOf(this.exitMarker);
          this.exitRing.setScale(1).setAlpha(0);
          this.exitMarker.setScale(1).setAlpha(0.22);
        }
        this.nextReinforcement = this.level.headquarters ? this.elapsed + this.level.headquarters.reinforcementEvery : Infinity;

        this.level.actions.forEach((action) => {
          action.done = false;
          action.marker.setAlpha(1);
          action.marker.setScale(1);
          if (action.pulseRing) {
            action.pulseRing.setScale(1).setAlpha(1);
            this.tweens.killTweensOf(action.marker);
            this.tweens.killTweensOf(action.pulseRing);
            this.tweens.add({ targets: action.pulseRing, scaleX: 1.55, scaleY: 1.55, alpha: 0.15, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            this.tweens.add({ targets: action.marker, scaleX: 1.08, scaleY: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
        });

        progress.textContent = `${this.level.name} · Rest: ${this.level.timeLimit}s · 0 / ${this.level.actions.length}`;
        this.exitMarker.setAlpha(0.22);
        message.textContent = this.nextObjectiveText();
        overlay.hidden = true;
        setControls(true);
        stage.focus({ preventScroll:true });
      }

      nextObjectiveText() {
        const objectives = this.level.actions.map((action) => `${action.done ? '✓' : '☐'} ${action.type}`).join('  |  ');
        const exitText = this.doneActions === this.level.actions.length ? '  |  ✓ Grüne Fluchtstelle' : '  |  ☐ Grüne Fluchtstelle';
        return `${objectives}${exitText}`;
      }

      beamDistance(originX, originY, beamAngle, maxDistance) {
        for (let distance = 6; distance <= maxDistance; distance += 6) {
          const x = originX + Math.cos(beamAngle) * distance;
          const y = originY + Math.sin(beamAngle) * distance;
          const col = Math.floor(x / TILE);
          const row = Math.floor(y / TILE);
          if (this.isWall(col, row)) return distance - 6;
        }
        return maxDistance;
      }

      hasLineOfSight(originX, originY, targetX, targetY) {
        const distance = Math.hypot(targetX - originX, targetY - originY);
        const angle = Math.atan2(targetY - originY, targetX - originX);
        for (let step = 8; step < distance; step += 8) {
          const x = originX + Math.cos(angle) * step;
          const y = originY + Math.sin(angle) * step;
          if (this.isWall(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
        }
        return true;
      }

      isInShadow() {
        return false;
      }

      canMove(direction) {
        return !this.isWall(this.playerCol + direction.x, this.playerRow + direction.y);
      }

      movePlayer(delta) {
        const stepTime = 105;
        if (this.elapsed - this.lastMoveTime < stepTime) return;
        this.lastMoveTime = this.elapsed;

        if (this.canMove(this.queuedDirection)) this.currentDirection = this.queuedDirection;
        if (!this.canMove(this.currentDirection)) return;

        this.playerCol += this.currentDirection.x;
        this.playerRow += this.currentDirection.y;

        if (this.doneActions === this.level.actions.length && this.playerCol === this.exitPos.col && this.playerRow === this.exitPos.row) {
          this.finish(true);
          return;
        }

        if (touchTarget) {
          const targetCol = Math.max(0, Math.min(COLS - 1, Math.floor(touchTarget.x / TILE)));
          const targetRow = Math.max(0, Math.min(ROWS - 1, Math.floor(touchTarget.y / TILE)));
          if (this.playerCol === targetCol && this.playerRow === targetRow) {
            touchTarget = null;
            this.queuedDirection = {x:0,y:0};
            this.currentDirection = {x:0,y:0};
            if (this.mouseMarker) this.mouseMarker.clear();
          }
        }

        const center = this.tileCenter(this.playerCol, this.playerRow);
        this.player.setPosition(center.x, center.y);

        this.level.actions.forEach((action) => {
          if (!action.done && action.col === this.playerCol && action.row === this.playerRow) {
            action.done = true;
            action.marker.setAlpha(0.18);
            this.tweens.killTweensOf(action.marker);
            this.tweens.killTweensOf(action.pulseRing);
            action.marker.setScale(1);
            this.doneActions++;
            message.textContent = `${action.type} abgeschlossen. ${this.nextObjectiveText()}`;
            progress.textContent = `${this.level.name} · Rest: ${Math.max(0, this.level.timeLimit - Math.floor(this.elapsed / 1000))}s · ${this.doneActions} / ${this.level.actions.length}`;
          }
        });
      }

      movePatrol(patrol, delta) {
        if (this.elapsed < patrol.nextMove) return;
        patrol.nextMove = this.elapsed + patrol.speed;
        const target = patrol.points[patrol.pointIndex];
        const targetCenter = this.tileCenter(target.x, target.y);
        const current = patrol;
        const dx = targetCenter.x - current.x;
        const dy = targetCenter.y - current.y;

        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) {
          if (Math.random() < 0.42) {
            patrol.pointIndex = Math.floor(Math.random() * patrol.points.length);
          } else {
            patrol.pointIndex = (patrol.pointIndex + 1) % patrol.points.length;
          }
          const next = patrol.points[patrol.pointIndex];
          patrol.direction = {x:Math.sign(next.x - target.x), y:Math.sign(next.y - target.y)};
          return;
        }

        const step = 12;
        const nextX = patrol.x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * step : 0);
        const nextY = patrol.y + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy) * step);
        const nextCol = Math.floor(nextX / TILE);
        const nextRow = Math.floor(nextY / TILE);
        if (this.isWall(nextCol, nextRow)) {
          patrol.pointIndex = (patrol.pointIndex + 1) % patrol.points.length;
          patrol.direction = {x:0,y:0};
          return;
        }
        patrol.x = nextX;
        patrol.y = nextY;
      }

      drawPatrolBeam(patrol) {
        if (this.elapsed >= patrol.nextSwing) {
          patrol.nextSwing = this.elapsed + 1800 + Math.random() * 2200;
          patrol.beamSwing = (Math.random() - 0.5) * 1.1;
        }
        if (patrol.beamSwing === undefined) patrol.beamSwing = 0;

        const baseAngle = Math.atan2(patrol.direction.y, patrol.direction.x);
        const angle = baseAngle + patrol.beamSwing;
        const range = this.level.beamRange;
        const halfAngle = 0.26;
        const points = [{x:patrol.x,y:patrol.y}];
        for (let i=0;i<=24;i++) {
          const beamAngle = angle - halfAngle + (2 * halfAngle * i / 24);
          const distance = this.beamDistance(patrol.x, patrol.y, beamAngle, range);
          points.push({x:patrol.x + Math.cos(beamAngle)*distance,y:patrol.y + Math.sin(beamAngle)*distance});
        }
        patrol.beam.clear();
        patrol.beam.fillStyle(0xffd86a, 0.30).fillPoints(points, true);
        patrol.beam.lineStyle(3, 0xffed9f, 0.9).strokePoints(points, true);
      }

      formatTime() {
        const seconds = Math.floor(this.elapsed / 1000);
        const minutes = Math.floor(seconds / 60);
        const rest = seconds % 60;
        return `${String(minutes).padStart(2,'0')}:${String(rest).padStart(2,'0')}`;
      }

      finish(success, reason = '') {
        this.phase = 'finished';
        setControls(false);
        if (success) {
          if (this.levelIndex < this.levels.length - 1) {
            this.pendingNextLevel = true;
            const nextName = this.levels[this.levelIndex + 1].name;
            setOverlay(`Level ${this.levelIndex + 1} geschafft`, `Die Mission „${this.level.name}“ ist abgeschlossen. Das nächste Level „${nextName}“ wartet.`, 'Nächstes Level');
          } else {
            this.pendingNextLevel = false;
            setOverlay('Alle drei Nächte geschafft', 'Hannie hat alle Widerstandsmissionen erfolgreich abgeschlossen: Flugblätter, Sabotage und Mitstreiter-Treffen.', 'Noch einmal spielen');
          }
        } else {
          const timedOut = reason === 'time';
          setOverlay(
            timedOut ? 'Erfasst (Zeit vorbei)' : 'Erfasst',
            timedOut
              ? 'Die verfügbare Zeit ist abgelaufen. Warte auf die Patrouille, nutze Schatten und beobachte den Lichtkegel.'
              : 'Der Scheinwerfer hat Hannie entdeckt. Warte auf die Patrouille, nutze Schatten und beobachte den Lichtkegel.',
            'Erneut versuchen'
          );
        }
        progress.textContent = success ? 'Mission geschafft' : 'Mission verloren';
        message.textContent = success ? 'Flucht gelungen' : (reason === 'time' ? 'Erfasst (Zeit vorbei)' : 'Erfasst');
        startButton.focus({preventScroll:true});
      }

      beginNextLevel() {
        wantsStart = true;
        const nextIndex = this.levelIndex < this.levels.length - 1 ? this.levelIndex + 1 : 0;
        this.pendingNextLevel = false;
        this.scene.stop();
        this.scene.start('red-hair-black-night', { levelIndex: nextIndex });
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
        if (horizontal || vertical) this.queuedDirection = {x:horizontal,y:vertical};

        if (touchTarget) {
          const targetCol = Math.max(0, Math.min(COLS - 1, Math.floor(touchTarget.x / TILE)));
          const targetRow = Math.max(0, Math.min(ROWS - 1, Math.floor(touchTarget.y / TILE)));
          const dx = targetCol - this.playerCol;
          const dy = targetRow - this.playerRow;

          if (dx === 0 && dy === 0) {
            touchTarget = null;
            this.queuedDirection = {x:0,y:0};
            this.currentDirection = {x:0,y:0};
            if (this.mouseMarker) this.mouseMarker.clear();
          } else if (Math.abs(dx) > Math.abs(dy)) {
            const horizontalDirection = {x:dx > 0 ? 1 : -1,y:0};
            if (!this.canMove(horizontalDirection)) {
              touchTarget = null;
              this.queuedDirection = {x:0,y:0};
              if (this.mouseMarker) this.mouseMarker.clear();
            } else {
              this.queuedDirection = horizontalDirection;
            }
          } else {
            const verticalDirection = {x:0,y:dy > 0 ? 1 : -1};
            if (!this.canMove(verticalDirection)) {
              touchTarget = null;
              this.queuedDirection = {x:0,y:0};
              if (this.mouseMarker) this.mouseMarker.clear();
            } else {
              this.queuedDirection = verticalDirection;
            }
          }
        }

        this.movePlayer(delta);
        if (this.elapsed >= this.nextReinforcement) {
          this.createReinforcement();
          this.nextReinforcement = this.elapsed + this.level.headquarters.reinforcementEvery;
        }
        this.patrols.forEach((patrol) => {
          this.movePatrol(patrol, delta);
          this.drawPatrolBeam(patrol);

          if (this.elapsed >= this.shieldUntil) {
            const inShadow = this.isInShadow();
            const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, patrol.x, patrol.y);
            const dx = this.player.x - patrol.x;
            const dy = this.player.y - patrol.y;
            const beamAngle = Math.atan2(patrol.direction.y, patrol.direction.x) + (patrol.beamSwing || 0);
            const playerAngle = Math.atan2(dy, dx);
            const angleDiff = Math.abs(Phaser.Math.Angle.Wrap(playerAngle - beamAngle));
            const visibleDistance = this.beamDistance(patrol.x, patrol.y, beamAngle, this.level.beamRange);
            const lineVisible = this.hasLineOfSight(patrol.x, patrol.y, this.player.x, this.player.y);
            if (!inShadow && lineVisible && ((distance < visibleDistance && angleDiff < 0.26) || distance < 28)) {
              this.finish(false);
            }
          }
        });

        if (this.doneActions === this.level.actions.length) {
          this.exitMarker.setAlpha(1);
          this.exitRing.setAlpha(1);
          if (!this.exitPulseActive) {
            this.exitPulseActive = true;
            this.tweens.add({ targets: this.exitRing, scaleX: 1.7, scaleY: 1.7, alpha: 0.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            this.tweens.add({ targets: this.exitMarker, scaleX: 1.08, scaleY: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
          if (this.lastExitHint !== 'active') {
            message.textContent = this.nextObjectiveText();
            this.lastExitHint = 'active';
          }
          if (this.playerCol === this.exitPos.col && this.playerRow === this.exitPos.row) this.finish(true);
        }

        const seconds = Math.floor(this.elapsed / 1000);
        progress.textContent = `${this.level.name} · Rest: ${Math.max(0, this.level.timeLimit - seconds)}s · ${this.doneActions} / ${this.level.actions.length}`;
        if (seconds >= this.level.timeLimit) {
          this.finish(false, 'time');
        }
      }
    }

    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: canvas,
      width: COLS * TILE,
      height: ROWS * TILE,
      backgroundColor:'#10191e',
      scene:StealthScene,
      callbacks: { preBoot: (game) => { game.registry.set('selectedLevelIndex', selectedLevelIndex); } },
      render:{antialias:true}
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
    startButton.disabled = true;
    overlayText.textContent = 'Die Spielszene wird geladen.';
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/phaser@3.90.0/dist/phaser.min.js';
    script.onload = () => {
      startButton.disabled = false;
      createGame();
    };
    script.onerror = () => setOverlay('Spiel nicht verfügbar','Die Spielbibliothek konnte nicht geladen werden.','Erneut versuchen');
    document.head.append(script);
  }

  function restartCurrentLevel() {
    if (!scene) {
      wantsStart = true;
      loadEngine();
      return;
    }
    overlay.hidden = true;
    if (scene.pendingNextLevel) {
      scene.beginNextLevel();
    } else {
      scene.restartCurrentLevel();
    }
  }

  let selectedLevelIndex = 0;

  function selectMissionLevel(levelIndex) {
    selectedLevelIndex = levelIndex;
    document.querySelectorAll('[data-mission-level]').forEach((button) => {
      button.classList.toggle('active', Number(button.dataset.missionLevel) === levelIndex);
    });
    if (scene) {
      wantsStart = true;
      scene.restartCurrentLevel(levelIndex);
    } else {
      wantsStart = true;
    }
  }

  function startMission() {
    if (scene?.phase === 'finished') {
      if (scene.pendingNextLevel) {
        scene.beginNextLevel();
      } else {
        restartCurrentLevel();
      }
      return;
    }
    wantsStart = true;
    loadEngine();
  }

  setOverlay('Red Hair, Black Night','Schleiche durch die nächtlichen Gassen, beobachte die Patrouillen, erledige die Aufgaben und erreiche die Fluchtstelle.','Nacht beginnen');

  document.querySelectorAll('[data-mission-level]').forEach((button) => {
    button.addEventListener('click', () => selectMissionLevel(Number(button.dataset.missionLevel)));
  });

  startButton.addEventListener('click', startMission);
  document.getElementById('mission-restart').addEventListener('click', () => {
    if (scene) {
      wantsStart = true;
      scene.restartCurrentLevel();
    } else startMission();
  });

  controls.forEach((control) => {
    const direction = control.dataset.missionDirection;
    control.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      touchTarget = null;
      if (scene?.mouseMarker) scene.mouseMarker.clear();
      directions.add(direction);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach((name) => control.addEventListener(name, () => directions.delete(direction)));
  });

  const keyDirections = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  window.addEventListener('keydown', (event) => {
    if (!keyDirections[event.key] || view.hidden || document.hidden || !scene || scene.phase !== 'playing') return;
    event.preventDefault();
    touchTarget = null;
    if (scene?.mouseMarker) scene.mouseMarker.clear();
    directions.add(keyDirections[event.key]);
  });
  window.addEventListener('keyup', (event) => {
    if (keyDirections[event.key]) directions.delete(keyDirections[event.key]);
  });

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    if (!scene || scene.phase !== 'playing') return;
    const canvasElement = canvas.querySelector('canvas');
    if (!canvasElement) return;
    touchPointerId = event.pointerId;
    const rect = canvasElement.getBoundingClientRect();
    touchTarget = {
      x:(event.clientX - rect.left) / rect.width * COLS * TILE,
      y:(event.clientY - rect.top) / rect.height * ROWS * TILE
    };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (touchPointerId !== event.pointerId || !scene) return;
    const canvasElement = canvas.querySelector('canvas');
    if (!canvasElement) return;
    const rect = canvasElement.getBoundingClientRect();
    touchTarget = {
      x:(event.clientX - rect.left) / rect.width * COLS * TILE,
      y:(event.clientY - rect.top) / rect.height * ROWS * TILE
    };
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach((name) => {
    canvas.addEventListener(name, (event) => {
      if (touchPointerId !== event.pointerId) return;
      touchPointerId = null;
      touchTarget = null;
      if (scene?.mouseMarker) scene.mouseMarker.clear();
    });
  });
})();
