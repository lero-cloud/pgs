(function () {
  'use strict';

  const view = document.getElementById('mission-view');
  const stage = document.getElementById('mission-stage');
  const canvas = document.getElementById('mission-canvas');
  const overlay = document.getElementById('mission-overlay');
  const overlayTitle = document.getElementById('mission-overlay-title');
  const overlayText = document.getElementById('mission-overlay-text');
  const startButton = document.getElementById('mission-start');
  const deliverButton = document.getElementById('mission-deliver');
  const progress = document.getElementById('mission-progress');
  const message = document.getElementById('mission-message');
  const controls = document.querySelectorAll('[data-mission-direction]');
  const directions = new Set();
  let game = null;
  let scene = null;
  let engineLoading = false;
  let wantsStart = false;
  let touchTarget = null;
  let touchPointerId = null;
  let pauseRequested = false;
  let resumeRequested = false;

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

  function setControls(enabled) {
    controls.forEach((control) => { control.disabled = !enabled; });
    deliverButton.disabled = true;
  }

  function setOverlay(title, text, label) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startButton.textContent = label;
    overlay.hidden = false;
  }

  function showEngineError() {
    engineLoading = false;
    wantsStart = false;
    startButton.disabled = false;
    setControls(false);
    setOverlay('Spiel nicht verfügbar', 'Die Spielbibliothek konnte nicht geladen werden. Bitte prüfe deine Internetverbindung.', 'Erneut versuchen');
  }

  function createGame() {
    if (game || !window.Phaser) return;
    const Phaser = window.Phaser;

    class LeafletScene extends Phaser.Scene {
      constructor() {
        super('leaflet-mission');
      }

      init(data) {
        this.levelIndex = Number(data?.levelIndex || 0);
      }

      preload() {
        this.load.image('mission-comic', 'images/comic.jpg');
      }

      createAvatar() {
        if (this.textures.exists('mission-avatar')) return;
        const texture = this.textures.createCanvas('mission-avatar', 80, 80);
        const drawing = texture.context;
        drawing.clearRect(0, 0, 80, 80);
        drawing.save();
        drawing.beginPath();
        drawing.arc(40, 40, 35, 0, Math.PI * 2);
        drawing.clip();
        if (this.textures.exists('mission-comic')) {
          drawing.drawImage(this.textures.get('mission-comic').getSourceImage(), 275, 0, 490, 490, 0, 0, 80, 80);
        } else {
          drawing.fillStyle = '#91563e';
          drawing.fillRect(0, 0, 80, 80);
          drawing.fillStyle = '#e5c4aa';
          drawing.beginPath();
          drawing.arc(40, 40, 23, 0, Math.PI * 2);
          drawing.fill();
        }
        drawing.restore();
        drawing.strokeStyle = '#f6f2e7';
        drawing.lineWidth = 5;
        drawing.beginPath();
        drawing.arc(40, 40, 35, 0, Math.PI * 2);
        drawing.stroke();
        drawing.strokeStyle = '#253a35';
        drawing.lineWidth = 3;
        drawing.stroke();
        texture.refresh();
      }

      create() {
        scene = this;
        this.touchTarget = null;
        this.events.on('pause', () => { pauseRequested = false; });
        this.events.on('resume', () => { resumeRequested = false; });
        this.phase = 'ready';
        this.elapsed = 0;
        this.delivered = 0;
        this.lastMessage = '';
        this.feedbackUntil = 0;
        this.levelIndex = Number(this.levelIndex || 0);
        this.levels = [
          {
            name: 'MARKTPLATZ',
            start: { x: 75, y: 500 },
            blocks: [{ x: 255, y: 190, width: 150, height: 130 }, { x: 510, y: 80, width: 170, height: 120 }, { x: 735, y: 205, width: 150, height: 115 }, { x: 895, y: 470, width: 130, height: 82 }, { x: 90, y: 90, width: 115, height: 100 }],
            destinations: [{ x: 160, y: 420, label: 'A' }, { x: 470, y: 185, label: 'B' }, { x: 815, y: 390, label: 'C' }],
            powerups: [{ x: 330, y: 470, kind: 'speed', label: 'FAHRRAD' }, { x: 620, y: 130, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 870, y: 260, kind: 'speed', label: 'FAHRRAD' }, { x: 610, y: 500, kind: 'shield', label: 'DUNKLER MANTEL' }],
            light: { x: 480, y: 76, range: 365, originX: 235, originSpeed: 4400, directionSpeed: 2300 }
          },
          {
            name: 'GRACHT-LABYRINTH',
            start: { x: 70, y: 520 },
            blocks: [{ x: 210, y: 150, width: 180, height: 44 }, { x: 210, y: 330, width: 44, height: 210 }, { x: 410, y: 220, width: 180, height: 44 }, { x: 410, y: 430, width: 44, height: 180 }, { x: 610, y: 145, width: 44, height: 190 }, { x: 610, y: 350, width: 180, height: 44 }, { x: 820, y: 220, width: 160, height: 44 }, { x: 820, y: 470, width: 44, height: 170 }],
            destinations: [{ x: 85, y: 430, label: 'A' }, { x: 500, y: 310, label: 'B' }, { x: 885, y: 105, label: 'C' }],
            powerups: [{ x: 310, y: 240, kind: 'speed', label: 'FAHRRAD' }, { x: 520, y: 140, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 720, y: 480, kind: 'slow', label: 'NEBELKAPPE' }, { x: 880, y: 330, kind: 'speed', label: 'FAHRRAD' }, { x: 135, y: 520, kind: 'shield', label: 'DUNKLER MANTEL' }],
            light: { x: 760, y: 70, range: 330, originX: 300, originSpeed: 3600, directionSpeed: 1800 },
            patrols: [{ baseX: 410, baseY: 130, ampX: 240, ampY: 35, speed: 2800, direction: Math.PI / 2, range: 220 }, { baseX: 720, baseY: 290, ampX: 130, ampY: 180, speed: 3300, direction: Math.PI, range: 190 }]
          },
          {
            name: 'GÜTERBAHNHOF',
            start: { x: 55, y: 525 },
            blocks: [{ x: 150, y: 155, width: 180, height: 60 }, { x: 150, y: 360, width: 60, height: 220 }, { x: 330, y: 290, width: 220, height: 50 }, { x: 330, y: 470, width: 50, height: 130 }, { x: 500, y: 150, width: 180, height: 50 }, { x: 590, y: 330, width: 60, height: 230 }, { x: 720, y: 180, width: 190, height: 55 }, { x: 790, y: 390, width: 55, height: 190 }, { x: 880, y: 270, width: 120, height: 55 }],
            destinations: [{ x: 55, y: 255, label: 'A' }, { x: 520, y: 520, label: 'B' }, { x: 900, y: 510, label: 'C' }],
            powerups: [{ x: 250, y: 520, kind: 'speed', label: 'FAHRRAD' }, { x: 420, y: 80, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 690, y: 290, kind: 'slow', label: 'NEBELKAPPE' }, { x: 880, y: 120, kind: 'speed', label: 'FAHRRAD' }, { x: 520, y: 220, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 745, y: 510, kind: 'slow', label: 'NEBELKAPPE' }],
            light: { x: 540, y: 70, range: 300, originX: 380, originSpeed: 2600, directionSpeed: 1400 },
            patrols: [{ baseX: 250, baseY: 100, ampX: 150, ampY: 260, speed: 2300, direction: 0, range: 210 }, { baseX: 650, baseY: 240, ampX: 220, ampY: 120, speed: 2600, direction: Math.PI, range: 210 }, { baseX: 470, baseY: 520, ampX: 340, ampY: 20, speed: 1900, direction: -Math.PI / 2, range: 200 }]
          }
        ];
        const level = this.levels[this.levelIndex];
        this.blocks = level.blocks;
        this.destinations = level.destinations.map((destination) => ({ ...destination, done: false }));
        this.createAvatar();
        this.drawCity();
        this.beam = this.add.graphics().setDepth(2);
        this.buildings = this.add.graphics().setDepth(3);
        this.drawBuildings();
        this.walls = this.physics.add.staticGroup();
        this.blocks.forEach((block) => {
          const wall = this.add.zone(block.x, block.y, block.width, block.height);
          this.physics.add.existing(wall, true);
          this.walls.add(wall);
        });
        this.powerups = level.powerups.map((powerup) => ({ ...powerup, collected: false }));
        this.powerMarkers = this.powerups.map((powerup) => {
          const color = powerup.kind === 'speed' ? 0xf0c96f : 0xb5d1ca;
          const container = this.add.container(powerup.x, powerup.y);
          const circle = this.add.circle(0, 0, 31, color).setStrokeStyle(4, 0x263b35);
          const markerLabel = powerup.kind === 'speed' ? 'FAHRRAD' : powerup.kind === 'slow' ? 'NEBEL' : 'MANTEL';
          const label = this.add.text(0, 0, markerLabel, { fontFamily: 'Georgia, serif', fontSize: '10px', fontStyle: 'bold', color: '#263b35', align: 'center', wordWrap: { width: 58 } }).setOrigin(0.5);
          container.add([circle, label]).setDepth(5);
          return container;
        });
        this.markers = this.destinations.map((destination) => {
          const circle = this.add.circle(destination.x, destination.y, 30, 0xf2c96f).setStrokeStyle(5, 0x963b3b);
          const label = this.add.text(destination.x, destination.y, destination.label, { fontFamily: 'Georgia, serif', fontSize: '24px', fontStyle: 'bold', color: '#263b35' }).setOrigin(0.5);
          return this.add.container(0, 0, [circle, label]).setDepth(5);
        });
        this.guard = this.add.graphics().setDepth(6);
        this.player = this.physics.add.image(level.start.x, level.start.y, 'mission-avatar').setDisplaySize(56, 56).setDepth(7);
        this.player.setCollideWorldBounds(true);
        this.player.body.setSize(60, 60).setOffset(10, 10);
        this.physics.add.collider(this.player, this.walls);
        this.add.text(35, 22, `LEVEL ${this.levelIndex + 1} · ${level.name}`, { fontFamily: 'Georgia, serif', fontSize: '20px', fontStyle: 'bold', color: '#253a35', backgroundColor: '#f5f4e9', padding: { x: 12, y: 7 } }).setDepth(8);
        this.drawLight();
        if (wantsStart) this.begin();
        if (view.hidden || document.hidden) pauseMission();
      }

      drawCity() {
        const art = this.add.graphics().setDepth(0);
        art.fillStyle(0xd0dcd2).fillRect(0, 0, 960, 576);
        art.fillStyle(0xb6c8c0).fillRect(0, 285, 960, 100);
        art.fillStyle(0xc3d2c8).fillRect(365, 0, 100, 576);
        art.fillStyle(0xdce6da).fillRect(0, 0, 960, 34).fillRect(0, 544, 960, 32);
        art.lineStyle(3, 0x557268, 0.6).lineBetween(0, 281, 960, 281).lineBetween(0, 389, 960, 389);
        art.lineStyle(3, 0x8caaa0, 0.6);
        for (let position = 0; position < 960; position += 70) art.lineBetween(position, 285, position + 40, 285);
        art.lineStyle(3, 0xf4eee0, 0.8);
        for (let position = 45; position < 960; position += 86) art.lineBetween(position, 335, position + 38, 335);
        art.fillStyle(0xf5f2e7, 0.7);
        for (let position = 0; position < 5; position++) art.fillRect(375 + position * 17, 290, 9, 25);
        art.fillStyle(0x8d9f96).fillCircle(65, 165, 22).fillCircle(891, 174, 22).fillCircle(310, 495, 20).fillCircle(405, 150, 18).fillCircle(680, 480, 24);
        art.lineStyle(3, 0x253a35).strokeCircle(65, 165, 22).strokeCircle(891, 174, 22).strokeCircle(310, 495, 20).strokeCircle(405, 150, 18).strokeCircle(680, 480, 24);
        art.lineStyle(2, 0x526d61).lineBetween(65, 143, 65, 187).lineBetween(891, 152, 891, 196).lineBetween(310, 475, 310, 515).lineBetween(405, 132, 405, 168).lineBetween(680, 456, 680, 504);
        art.lineStyle(2, 0x526d61).lineBetween(50, 165, 80, 165).lineBetween(65, 150, 65, 180).lineBetween(876, 174, 906, 174).lineBetween(891, 159, 891, 189).lineBetween(296, 495, 324, 495).lineBetween(310, 481, 310, 509);
        art.fillStyle(0xf3d98a).fillRect(420, 318, 12, 12).fillRect(422, 320, 8, 8);
        art.fillStyle(0x253a35).fillRect(420, 286, 12, 32).fillRect(420, 330, 12, 38);
        art.lineStyle(4, 0x253a35).strokeRect(8, 8, 944, 560);
        art.fillStyle(0xf3d98a).fillCircle(160, 420, 13).fillCircle(470, 185, 13).fillCircle(815, 390, 13);
        art.lineStyle(3, 0x963b3b).strokeCircle(160, 420, 22).strokeCircle(470, 185, 22).strokeCircle(815, 390, 22);
        art.fillStyle(0x963b3b).fillTriangle(200, 420, 220, 412, 220, 428).fillTriangle(510, 185, 530, 177, 530, 193).fillTriangle(855, 390, 875, 382, 875, 398);
      }

      drawBuildings() {
        const colors = [0x9e7569, 0x879a88, 0x8b8880, 0x9a8f7d, 0x718b83];
        this.blocks.forEach((block, index) => {
          const left = block.x - block.width / 2;
          const top = block.y - block.height / 2;
          this.buildings.fillStyle(0x263b35, 0.2).fillRect(left + 8, top + 8, block.width, block.height);
          this.buildings.fillStyle(colors[index]).fillRect(left, top, block.width, block.height);
          this.buildings.lineStyle(5, 0x253a35).strokeRect(left, top, block.width, block.height);
          this.buildings.fillStyle(0x4a3b31).fillTriangle(left - 8, top, left + block.width / 2, top - 42, left + block.width + 8, top);
          this.buildings.lineStyle(4, 0x263b35).strokeTriangle(left - 8, top, left + block.width / 2, top - 42, left + block.width + 8, top);
          this.buildings.fillStyle(0x465b52).fillRect(left + 8, top + 8, block.width - 16, 29);
          this.buildings.fillStyle(0xdce7d8).fillRect(left + 15, top + 16, block.width - 30, 13);
          this.buildings.lineStyle(2, 0x253a35, 0.5);
          for (let hatch = 20; hatch < block.width - 15; hatch += 18) this.buildings.lineBetween(left + hatch, top + 40, left + hatch + 10, top + 50);
          this.buildings.lineStyle(2, 0x4e685b, 0.5);
          for (let line = top + 50; line < top + block.height - 10; line += 19) this.buildings.lineBetween(left + 8, line, left + block.width - 8, line);
          this.buildings.fillStyle(0xf2eee3).fillRect(left + 20, top + 61, 25, 30).fillRect(left + block.width - 45, top + 61, 25, 30);
          this.buildings.lineStyle(3, 0x253a35).strokeRect(left + 20, top + 61, 25, 30).strokeRect(left + block.width - 45, top + 61, 25, 30);
          this.buildings.lineStyle(2, 0x8c9f96).lineBetween(left + 32, top + 62, left + 32, top + 90).lineBetween(left + block.width - 33, top + 62, left + block.width - 33, top + 90);
          this.buildings.fillStyle(0x263b35).fillRect(left + block.width / 2 - 16, top + block.height - 38, 32, 38);
          this.buildings.fillStyle(0xe4cfa5).fillRect(left + block.width / 2 - 10, top + block.height - 31, 20, 31);
          this.buildings.fillStyle(0x263b35).fillRect(left + 12, top + 17, block.width - 24, 8);
          this.buildings.fillStyle(0xf1e7cf).fillRect(left + 16, top + 50, block.width - 32, 7);
          this.buildings.lineStyle(2, 0x263b35).strokeRect(left + 16, top + 50, block.width - 32, 7);
          this.buildings.fillStyle(colors[index]).fillCircle(left + block.width - 8, top + 24, 5);
          const buildingNames = ['BÄCKEREI', 'APOTHEKE', 'DRUCKEREI', 'HAUS', 'WERKSTATT', 'WÄCHTERHAUS', 'WARENHAUS', 'MAGAZIN', 'BAHNHOF'];
          this.add.text(left + block.width / 2, top - 58, buildingNames[index % buildingNames.length], { fontFamily: 'Georgia, serif', fontSize: '15px', fontStyle: 'bold', color: '#263b35', backgroundColor: '#f5f1e5', padding: { x: 7, y: 3 } }).setOrigin(0.5).setDepth(4);
        });
      }

      rayToBlock(originX, originY, directionX, directionY, block, maxDistance) {
        const minX = block.x - block.width / 2;
        const maxX = block.x + block.width / 2;
        const minY = block.y - block.height / 2;
        const maxY = block.y + block.height / 2;
        let near = 0;
        let far = maxDistance;
        for (const [origin, direction, min, max] of [[originX, directionX, minX, maxX], [originY, directionY, minY, maxY]]) {
          if (Math.abs(direction) < 0.00001) {
            if (origin < min || origin > max) return maxDistance;
          } else {
            let first = (min - origin) / direction;
            let second = (max - origin) / direction;
            if (first > second) [first, second] = [second, first];
            near = Math.max(near, first);
            far = Math.min(far, second);
            if (near > far) return maxDistance;
          }
        }
        return near;
      }

      lightDistance(originX, originY, angle, maxDistance) {
        const directionX = Math.cos(angle);
        const directionY = Math.sin(angle);
        return this.blocks.reduce((distance, block) => Math.min(distance, this.rayToBlock(originX, originY, directionX, directionY, block, maxDistance)), maxDistance);
      }

      drawLight() {
        const config = this.levels[this.levelIndex].light;
        const patrolTime = this.elapsed < this.patrolSlowUntil ? this.elapsed * 0.45 : this.elapsed;
        const originX = config.x + config.originX * Math.sin(patrolTime / config.originSpeed);
        const originY = config.y;
        const direction = Math.PI / 2 + 0.72 * Math.sin(patrolTime / config.directionSpeed);
        const halfAngle = 0.3;
        const range = config.range;
        const points = [{ x: originX, y: originY }];
        for (let index = 0; index <= 36; index++) {
          const angle = direction - halfAngle + 2 * halfAngle * index / 36;
          const distance = this.lightDistance(originX, originY, angle, range);
          points.push({ x: originX + Math.cos(angle) * distance, y: originY + Math.sin(angle) * distance });
        }
        this.beam.clear();
        this.beam.fillStyle(0xf7df86, 0.48).fillPoints(points, true);
        this.beam.lineStyle(2, 0xffe6a3, 0.8).strokePoints(points, true);
        this.guard.clear();
        this.guard.fillStyle(0x243b35).fillCircle(originX, originY, 20);
        this.guard.lineStyle(4, 0xf2eee1).strokeCircle(originX, originY, 20);
        this.guard.fillStyle(0xf5df9a).fillCircle(originX, originY, 7);
        return { originX, originY, direction, halfAngle, range };
      }

      drawPatrols() {
        if (!this.patrolGraphics) this.patrolGraphics = this.add.graphics().setDepth(6);
        this.patrolGraphics.clear();
        const patrolConfigs = this.levels[this.levelIndex].patrols || [];
        const patrolTime = this.elapsed < this.patrolSlowUntil ? this.elapsed * 0.45 : this.elapsed;
        return patrolConfigs.map((patrol, index) => {
          const originX = patrol.baseX + patrol.ampX * Math.sin(patrolTime / patrol.speed + index);
          const originY = patrol.baseY + patrol.ampY * Math.cos(patrolTime / patrol.speed * 0.8 + index);
          const direction = patrol.direction + 0.55 * Math.sin(patrolTime / (patrol.speed * 0.7));
          const halfAngle = 0.24;
          const range = patrol.range;
          const points = [{ x: originX, y: originY }];
          for (let step = 0; step <= 24; step++) {
            const angle = direction - halfAngle + 2 * halfAngle * step / 24;
            const distance = this.lightDistance(originX, originY, angle, range);
            points.push({ x: originX + Math.cos(angle) * distance, y: originY + Math.sin(angle) * distance });
          }
          this.patrolGraphics.fillStyle(index % 2 ? 0xe4a36b : 0xe35d5d, 0.34).fillPoints(points, true);
          this.patrolGraphics.lineStyle(2, 0xf5c06d, 0.9).strokePoints(points, true);
          this.patrolGraphics.fillStyle(0x963b3b).fillCircle(originX, originY, 16);
          this.patrolGraphics.lineStyle(3, 0xf5f1e5).strokeCircle(originX, originY, 16);
          return { originX, originY, direction, halfAngle, range };
        });
      }

      begin() {
        wantsStart = false;
        directions.clear();
        touchTarget = null;
        this.touchTarget = null;
        if (this.touchMarker) this.touchMarker.clear();
        this.elapsed = 0;
        this.delivered = 0;
        this.lastMessage = '';
        this.feedbackUntil = 0;
        this.phase = 'playing';
        this.physics.resume();
        const level = this.levels[this.levelIndex];
        this.player.setPosition(level.start.x, level.start.y);
        this.player.setVelocity(0, 0);
        this.speedUntil = 0;
        this.shieldUntil = 0;
        this.patrolSlowUntil = 0;
        this.powerups.forEach((powerup, index) => {
          powerup.collected = false;
          this.powerMarkers[index].setAlpha(1);
        });
        this.destinations.forEach((destination, index) => {
          destination.done = false;
          this.markers[index].setAlpha(1);
        });
        progress.textContent = `Level ${this.levelIndex + 1} · Flugblätter: 0 / 3`;
        message.textContent = 'Unterwegs';
        overlay.hidden = true;
        setControls(true);
        stage.focus({ preventScroll: true });
      }

      nearestDestination() {
        return this.destinations.findIndex((destination) => !destination.done && Phaser.Math.Distance.Between(this.player.x, this.player.y, destination.x, destination.y) < 54);
      }

      deliver() {
        if (this.phase !== 'playing') return;
        const index = this.nearestDestination();
        if (index === -1) {
          message.textContent = 'Gehe näher an einen markierten Ort.';
          this.lastMessage = message.textContent;
          this.feedbackUntil = this.elapsed + 2000;
          return;
        }
        this.destinations[index].done = true;
        this.markers[index].setAlpha(0.3);
        this.delivered++;
        progress.textContent = `Level ${this.levelIndex + 1} · Flugblätter: ${this.delivered} / 3`;
        if (this.delivered === this.destinations.length) {
          this.finish(true);
        } else {
          message.textContent = `Flugblatt ${this.destinations[index].label} abgegeben.`;
          this.lastMessage = message.textContent;
          this.feedbackUntil = this.elapsed + 2000;
        }
      }

      finish(success) {
        this.phase = 'finished';
        this.player.setVelocity(0, 0);
        directions.clear();
        touchTarget = null;
        if (this.touchMarker) this.touchMarker.clear();
        setControls(false);
        if (success) {
          message.textContent = 'Alle Flugblätter abgegeben.';
          if (this.levelIndex < this.levels.length - 1) {
            this.pendingNextLevel = true;
            setOverlay(`Level ${this.levelIndex + 1} geschafft`, `Die Karte „${this.levels[this.levelIndex].name}“ ist abgeschlossen. Bereite dich auf das nächste, gefährlichere Labyrinth vor.`, 'Nächstes Level');
          } else {
            this.pendingNextLevel = false;
            setOverlay('Alle drei Karten abgeschlossen', 'Die Flugblätter wurden in allen drei Spielleveln verteilt. Du hast die fiktive Kampagne gemeistert.', 'Noch einmal spielen');
          }
        } else {
          message.textContent = 'Im Suchlicht entdeckt.';
          setOverlay('Im Suchlicht', 'Hannie wurde im Spiel entdeckt. Du kannst die fiktive Mission erneut versuchen.', 'Erneut versuchen');
        }
        startButton.focus({ preventScroll: true });
      }

      beginNextLevel() {
        if (this.levelIndex < this.levels.length - 1) {
          this.pendingNextLevel = false;
          this.scene.restart({ levelIndex: this.levelIndex + 1 });
        } else {
          this.pendingNextLevel = false;
          this.scene.restart({ levelIndex: 0 });
        }
      }

      update(time, delta) {
        if (touchTarget && touchPointerId !== null && this.phase === 'playing') {
          if (!this.touchMarker) this.touchMarker = this.add.graphics().setDepth(9);
          this.touchMarker.clear().lineStyle(3, 0x963b3b, 0.9).strokeCircle(touchTarget.x, touchTarget.y, 18).lineStyle(2, 0xf5f1e5, 0.9).strokeCircle(touchTarget.x, touchTarget.y, 10);
        } else if (this.touchMarker) {
          this.touchMarker.clear();
        }

        if (view.hidden || document.hidden) {
          pauseMission();
          return;
        }
        if (this.phase !== 'playing') return;
        this.elapsed += Math.min(delta, 50);
        const horizontal = Number(directions.has('right')) - Number(directions.has('left'));
        const vertical = Number(directions.has('down')) - Number(directions.has('up'));
        const vector = new Phaser.Math.Vector2(horizontal, vertical);
        if (vector.lengthSq()) {
          const speed = this.elapsed < this.speedUntil ? 245 : 165;
          vector.normalize().scale(speed);
        } else if (touchTarget) {
          const dx = touchTarget.x - this.player.x;
          const dy = touchTarget.y - this.player.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 18) {
            const speed = this.elapsed < this.speedUntil ? 245 : 165;
            vector.set(dx, dy).normalize().scale(speed);
          } else {
            vector.set(0, 0);
            touchTarget = null;
            this.touchTarget = null;
          }
        }
        this.player.setVelocity(vector.x, vector.y);
        const destinationIndex = this.nearestDestination();
        if (destinationIndex !== -1) {
          this.deliver();
          if (this.phase !== 'playing') return;
        }
        const lights = [this.drawLight(), ...this.drawPatrols()];
        if (this.elapsed >= this.shieldUntil) {
          const detected = lights.some((light) => {
            const dx = this.player.x - light.originX;
            const dy = this.player.y - light.originY;
            const distance = Math.hypot(dx, dy);
            const angle = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - light.direction);
            return distance < light.range && Math.abs(angle) < light.halfAngle && distance < this.lightDistance(light.originX, light.originY, Math.atan2(dy, dx), light.range);
          });
          if (detected) {
            this.finish(false);
            return;
          }
        }
        this.powerups.forEach((powerup, index) => {
          if (!powerup.collected && Phaser.Math.Distance.Between(this.player.x, this.player.y, powerup.x, powerup.y) < 38) {
            powerup.collected = true;
            this.powerMarkers[index].setAlpha(0.15);
            if (powerup.kind === 'speed') {
              this.speedUntil = this.elapsed + 7000;
              message.textContent = 'Fahrrad-Bonus: 7 Sekunden schneller.';
              this.feedbackUntil = this.elapsed + 2000;
            } else if (powerup.kind === 'shield') {
              this.shieldUntil = this.elapsed + 6000;
              message.textContent = 'Dunkler-Mantel-Bonus: 6 Sekunden nicht vom Licht entdeckt.';
              this.feedbackUntil = this.elapsed + 2000;
            } else {
              this.patrolSlowUntil = this.elapsed + 8000;
              message.textContent = 'Nebelkappe: 8 Sekunden langsamere Patrouillen.';
              this.feedbackUntil = this.elapsed + 2000;
            }
          }
        });

        if (this.elapsed < this.feedbackUntil) return;
        if (this.elapsed < this.patrolSlowUntil) {
          message.textContent = 'Nebelkappe: Patrouillen verlangsamt.';
        } else if (this.elapsed < this.speedUntil && this.elapsed < this.shieldUntil) {
          message.textContent = 'Fahrrad- und Mantel-Bonus aktiv.';
        } else if (this.elapsed < this.speedUntil) {
          message.textContent = 'Fahrrad-Bonus aktiv.';
        } else if (this.elapsed < this.shieldUntil) {
          message.textContent = 'Dunkler-Mantel-Bonus aktiv.';
        }
        const near = this.nearestDestination();
        const nextMessage = near === -1 ? 'Unterwegs' : `Ort ${this.destinations[near].label}: Flugblatt wird verteilt`;
        if (nextMessage !== this.lastMessage) {
          message.textContent = nextMessage;
          this.lastMessage = nextMessage;
        }
      }
    }

    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: canvas,
      width: 960,
      height: 576,
      backgroundColor: '#d0dcd2',
      scene: LeafletScene,
      physics: { default: 'arcade', arcade: { debug: false } },
      audio: { noAudio: true },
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
      script.remove();
      showEngineError();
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

  function releaseDirections() {
    directions.clear();
    if (scene && scene.player) scene.player.setVelocity(0, 0);
  }

  function setTouchTarget(event) {
    if (!scene || scene.phase !== 'playing' || !scene.player) return;
    const canvasElement = canvas.querySelector('canvas');
    if (!canvasElement) return;
    const rect = canvasElement.getBoundingClientRect();
    const localX = (event.clientX - rect.left) / rect.width * 960;
    const localY = (event.clientY - rect.top) / rect.height * 576;
    touchTarget = { x: localX, y: localY };
    scene.touchTarget = touchTarget;
  }

  startButton.addEventListener('click', startMission);
  deliverButton.addEventListener('click', () => {});
  document.getElementById('mission-restart').addEventListener('click', () => {
    if (scene) scene.begin();
    else startMission();
  });
  controls.forEach((control) => {
    const direction = control.dataset.missionDirection;
    control.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (control.disabled) return;
      control.setPointerCapture(event.pointerId);
      directions.add(direction);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => control.addEventListener(name, () => directions.delete(direction)));
    control.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        directions.add(direction);
      }
    });
    control.addEventListener('keyup', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        directions.delete(direction);
      }
    });
    control.addEventListener('blur', () => directions.delete(direction));
  });

  const keyDirections = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  window.addEventListener('keydown', (event) => {
    if (!keyDirections[event.key] || view.hidden || document.hidden || !scene || scene.phase !== 'playing') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    if (event.target instanceof Element && (event.target.isContentEditable || event.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
    event.preventDefault();
    directions.add(keyDirections[event.key]);
  });
  stage.addEventListener('keydown', (event) => {
    if (!scene || scene.phase !== 'playing') return;
    if ((event.key === ' ' || event.key === 'Enter') && event.target === stage) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (keyDirections[event.key]) directions.delete(keyDirections[event.key]);
  });
  canvas.style.touchAction = 'none';
  canvas.addEventListener('touchstart', (event) => {
    if (!scene || scene.phase !== 'playing' || !event.touches.length) return;
    event.preventDefault();
    setTouchTarget(event.touches[0]);
  }, { passive: false });
  canvas.addEventListener('touchmove', (event) => {
    if (!event.touches.length) return;
    event.preventDefault();
    setTouchTarget(event.touches[0]);
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    touchTarget = null;
    if (scene) {
      scene.touchTarget = null;
      if (scene.touchMarker) scene.touchMarker.clear();
    }
  }, { passive: true });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    touchPointerId = event.pointerId;
    if (typeof canvas.setPointerCapture === 'function') {
      try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
    }
    setTouchTarget(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (touchPointerId !== event.pointerId) return;
    event.preventDefault();
    setTouchTarget(event);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
    canvas.addEventListener(name, (event) => {
      if (touchPointerId !== event.pointerId) return;
      touchPointerId = null;
      touchTarget = null;
      if (scene) {
        scene.touchTarget = null;
        if (scene.touchMarker) scene.touchMarker.clear();
      }
    });
  });

  window.addEventListener('blur', releaseDirections);
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!scene) return;
      releaseDirections();
      if (view.hidden) pauseMission();
      else if (!document.hidden) resumeMission();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (!scene) return;
    releaseDirections();
    if (document.hidden) pauseMission();
    else if (!view.hidden) resumeMission();
  });
}());