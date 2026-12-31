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
            blocks: [{ x: 240, y: 300, width: 28, height: 210 }, { x: 360, y: 360, width: 220, height: 28 }, { x: 480, y: 180, width: 28, height: 240 }, { x: 650, y: 275, width: 230, height: 28 }, { x: 790, y: 430, width: 28, height: 180 }],
            destinations: [{ x: 160, y: 420, label: 'A' }, { x: 470, y: 185, label: 'B' }, { x: 815, y: 390, label: 'C' }],
            powerups: [{ x: 330, y: 470, kind: 'speed', label: 'FAHRRAD' }, { x: 620, y: 130, kind: 'shield', label: 'DUNKLER MANTEL' }],
            light: { x: 480, y: 76, range: 365, originX: 235, originSpeed: 4400, directionSpeed: 2300 },
            patrols: [{ waypoints: [{ x: 125, y: 500 }, { x: 125, y: 300 }, { x: 330, y: 300 }, { x: 330, y: 95 }, { x: 730, y: 95 }, { x: 730, y: 330 }, { x: 900, y: 330 }, { x: 900, y: 500 }], speed: 9000, range: 210 }]
          },
          {
            name: 'KANALSTADT',
            start: { x: 78, y: 510 },
            blocks: [{ x: 170, y: 95, width: 150, height: 82 }, { x: 390, y: 95, width: 130, height: 82 }, { x: 610, y: 95, width: 150, height: 82 }, { x: 830, y: 95, width: 150, height: 82 }, { x: 170, y: 310, width: 150, height: 82 }, { x: 390, y: 310, width: 130, height: 82 }, { x: 610, y: 310, width: 150, height: 82 }, { x: 830, y: 310, width: 150, height: 82 }, { x: 280, y: 500, width: 170, height: 72 }, { x: 700, y: 500, width: 170, height: 72 }],
            destinations: [{ x: 75, y: 220, label: 'A' }, { x: 500, y: 210, label: 'B' }, { x: 885, y: 420, label: 'C' }],
            powerups: [{ x: 280, y: 210, kind: 'speed', label: 'FAHRRAD' }, { x: 500, y: 410, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 710, y: 210, kind: 'slow', label: 'SIGNALEMPFÄNGER' }],
            light: { x: 500, y: 70, range: 310, originX: 260, originSpeed: 3000, directionSpeed: 1600 },
            patrols: [{ waypoints: [{ x: 75, y: 210 }, { x: 500, y: 210 }, { x: 885, y: 210 }, { x: 885, y: 420 }, { x: 500, y: 420 }, { x: 75, y: 420 }], speed: 8500, range: 210 }, { waypoints: [{ x: 900, y: 510 }, { x: 700, y: 510 }, { x: 500, y: 510 }, { x: 280, y: 510 }, { x: 280, y: 330 }, { x: 700, y: 330 }], speed: 7600, range: 190 }]
          },
          {
            name: 'BAHNHOF NACHMITTAG',
            start: { x: 70, y: 520 },
            blocks: [{ x: 180, y: 120, width: 150, height: 70 }, { x: 430, y: 120, width: 180, height: 70 }, { x: 720, y: 120, width: 150, height: 70 }, { x: 190, y: 330, width: 180, height: 58 }, { x: 470, y: 330, width: 120, height: 58 }, { x: 730, y: 330, width: 180, height: 58 }, { x: 330, y: 500, width: 160, height: 58 }, { x: 650, y: 500, width: 160, height: 58 }],
            destinations: [{ x: 75, y: 220, label: 'A' }, { x: 480, y: 220, label: 'B' }, { x: 890, y: 430, label: 'C' }],
            powerups: [{ x: 290, y: 230, kind: 'speed', label: 'FAHRRAD' }, { x: 470, y: 430, kind: 'shield', label: 'DUNKLER MANTEL' }, { x: 700, y: 230, kind: 'slow', label: 'SIGNALEMPFÄNGER' }],
            light: { x: 480, y: 65, range: 280, originX: 300, originSpeed: 2200, directionSpeed: 1200 },
            patrols: [{ waypoints: [{ x: 75, y: 220 }, { x: 300, y: 220 }, { x: 480, y: 220 }, { x: 480, y: 430 }, { x: 75, y: 430 }], speed: 8200, range: 190 }, { waypoints: [{ x: 300, y: 520 }, { x: 550, y: 520 }, { x: 760, y: 520 }, { x: 760, y: 400 }, { x: 550, y: 400 }], speed: 7400, range: 190 }, { waypoints: [{ x: 890, y: 120 }, { x: 720, y: 120 }, { x: 720, y: 260 }, { x: 890, y: 260 }, { x: 890, y: 430 }], speed: 6800, range: 180 }]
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
          const markerLabel = powerup.kind === 'speed' ? 'FAHRRAD' : powerup.kind === 'slow' ? 'SIGNAL' : 'MANTEL';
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
        if (this.levelIndex === 0) {
          art.fillStyle(0xd0dcd2).fillRect(0, 0, 960, 576);
          art.fillStyle(0xc3d2c8).fillRect(120, 0, 84, 576).fillRect(330, 0, 84, 576).fillRect(650, 0, 84, 576);
          art.fillStyle(0xb7c7bf).fillRect(0, 300, 960, 84).fillRect(0, 470, 960, 54);
          art.lineStyle(3, 0x557268, 0.6).lineBetween(120, 0, 120, 576).lineBetween(204, 0, 204, 576).lineBetween(330, 0, 330, 576).lineBetween(414, 0, 414, 576).lineBetween(650, 0, 650, 576).lineBetween(734, 0, 734, 576);
          art.lineStyle(3, 0xf4eee0, 0.8).lineBetween(0, 300, 960, 300).lineBetween(0, 384, 960, 384).lineBetween(0, 470, 960, 470);
          art.lineStyle(4, 0x253a35).strokeRect(8, 8, 944, 560);
          art.fillStyle(0xf3d98a).fillCircle(160, 420, 13).fillCircle(470, 185, 13).fillCircle(815, 390, 13);
          art.lineStyle(3, 0x963b3b).strokeCircle(160, 420, 22).strokeCircle(470, 185, 22).strokeCircle(815, 390, 22);
          art.fillStyle(0x963b3b).fillTriangle(200, 420, 220, 412, 220, 428).fillTriangle(510, 185, 530, 177, 530, 193).fillTriangle(855, 390, 875, 382, 875, 398);
          return;
        }
        if (this.levelIndex === 1) {
          art.fillStyle(0xb4c6bb).fillRect(0, 0, 960, 576);
          art.fillStyle(0x607f82).fillRect(0, 190, 960, 64).fillRect(0, 400, 960, 64);
          art.fillStyle(0x789799).fillRect(0, 198, 960, 48).fillRect(0, 408, 960, 48);
          art.lineStyle(3, 0xbfd1c8, 0.8);
          for (let y = 210; y <= 440; y += 30) art.lineBetween(0, y, 960, y);
          art.lineStyle(7, 0x3d4e49).lineBetween(0, 188, 960, 188).lineBetween(0, 256, 960, 256).lineBetween(0, 398, 960, 398).lineBetween(0, 466, 960, 466);
          art.lineStyle(5, 0xc3ad75);
          [260, 500, 760].forEach((x) => {
            art.fillStyle(0x9b8a67).fillRect(x - 32, 176, 64, 92).fillRect(x - 32, 386, 64, 92);
            art.lineStyle(3, 0x4b4f48).strokeRect(x - 32, 176, 64, 92).strokeRect(x - 32, 386, 64, 92);
            art.lineBetween(x - 32, 220, x + 32, 220).lineBetween(x - 32, 430, x + 32, 430);
          });
          art.fillStyle(0xe6dcc1).fillCircle(75, 510, 5).fillCircle(500, 510, 5).fillCircle(885, 510, 5);
          art.lineStyle(4, 0x253a35).strokeRect(8, 8, 944, 560);
          return;
        }
        if (this.levelIndex === 2) {
          art.fillStyle(0x9eaaa2).fillRect(0, 0, 960, 576);
          art.fillStyle(0x68766f).fillRect(0, 70, 960, 80).fillRect(0, 280, 960, 80).fillRect(0, 470, 960, 70);
          art.lineStyle(5, 0x2d3733).lineBetween(0, 105, 960, 105).lineBetween(0, 315, 960, 315).lineBetween(0, 505, 960, 505);
          art.lineStyle(3, 0xe2c888);
          [105, 315, 505].forEach((railY) => {
            for (let x = 20; x < 960; x += 42) art.lineBetween(x, railY - 10, x, railY + 10);
          });
          art.fillStyle(0x6f6250).fillRect(0, 150, 960, 130).fillRect(0, 360, 960, 110);
          art.lineStyle(4, 0x3d4a44).strokeRect(8, 8, 944, 560);
          art.fillStyle(0xe0d2ac).fillRect(330, 250, 160, 18).fillRect(610, 430, 180, 18);
          art.lineStyle(3, 0x4c4f48).strokeRect(330, 250, 160, 18).strokeRect(610, 430, 180, 18);
          art.fillStyle(0xd8c181);
          [190, 430, 720].forEach((x) => art.fillCircle(x, 265, 7));
          return;
        }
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
        if (this.levelIndex === 2) {
          art.fillStyle(0x6f7d76).fillRect(0, 232, 960, 34).fillRect(0, 430, 960, 34);
          art.fillStyle(0x69766f).fillRect(285, 0, 34, 576).fillRect(650, 0, 34, 576);
          art.lineStyle(4, 0xd4b889, 0.9).lineBetween(0, 249, 960, 249).lineBetween(0, 447, 960, 447);
          art.lineStyle(3, 0x253a35, 0.9).lineBetween(302, 0, 302, 576).lineBetween(667, 0, 667, 576);
          art.lineStyle(3, 0xe9e1cb, 0.95);
          for (let position = 18; position < 960; position += 48) {
            art.lineBetween(position, 242, position, 256);
            art.lineBetween(position, 440, position, 454);
            art.lineBetween(295, position % 576, 309, position % 576);
            art.lineBetween(660, position % 576, 674, position % 576);
          }
          art.fillStyle(0x56665e).fillRect(360, 210, 220, 18).fillRect(690, 470, 180, 18);
          art.lineStyle(3, 0xdbe4d8).strokeRect(360, 210, 220, 18).strokeRect(690, 470, 180, 18);
        }
        art.lineStyle(4, 0x253a35).strokeRect(8, 8, 944, 560);
        art.fillStyle(0xf3d98a).fillCircle(160, 420, 13).fillCircle(470, 185, 13).fillCircle(815, 390, 13);
        art.lineStyle(3, 0x963b3b).strokeCircle(160, 420, 22).strokeCircle(470, 185, 22).strokeCircle(815, 390, 22);
        art.fillStyle(0x963b3b).fillTriangle(200, 420, 220, 412, 220, 428).fillTriangle(510, 185, 530, 177, 530, 193).fillTriangle(855, 390, 875, 382, 875, 398);
      }

      drawBuildings() {
        const colors = [0x9e7569, 0x879a88, 0x8b8880, 0x9a8f7d, 0x718b83];
        this.blocks.forEach((block, index) => {
          const compactScale = this.levelIndex === 1 ? 0.88 : this.levelIndex === 2 ? 0.76 : 0.92;
          const compactWidth = block.width * compactScale;
          const compactHeight = block.height * compactScale;
          const left = block.x - compactWidth / 2;
          const top = block.y - compactHeight / 2;
          this.buildings.fillStyle(0x263b35, 0.2).fillRect(left + 7, top + 7, compactWidth, compactHeight);
          this.buildings.fillStyle(colors[index]).fillRect(left, top, compactWidth, compactHeight);
          this.buildings.lineStyle(4, 0x253a35).strokeRect(left, top, compactWidth, compactHeight);
          this.buildings.fillStyle(0x4a3b31).fillTriangle(left - 7, top, block.x, top - 34, left + compactWidth + 7, top);
          this.buildings.lineStyle(3, 0x263b35).strokeTriangle(left - 7, top, block.x, top - 34, left + compactWidth + 7, top);
          this.buildings.fillStyle(0x465b52).fillRect(left + 7, top + 7, compactWidth - 14, 24);
          this.buildings.fillStyle(0xdce7d8).fillRect(left + 13, top + 13, compactWidth - 26, 11);
          this.buildings.lineStyle(2, 0x253a35, 0.5);
          for (let hatch = 18; hatch < compactWidth - 12; hatch += 16) this.buildings.lineBetween(left + hatch, top + 34, left + hatch + 8, top + 43);
          this.buildings.lineStyle(2, 0x4e685b, 0.5);
          for (let line = top + 44; line < top + compactHeight - 8; line += 16) this.buildings.lineBetween(left + 7, line, left + compactWidth - 7, line);
          const windowSize = Math.min(21, compactWidth * 0.18);
          this.buildings.fillStyle(0xf2eee3).fillRect(left + 16, top + 50, windowSize, 24).fillRect(left + compactWidth - 16 - windowSize, top + 50, windowSize, 24);
          this.buildings.lineStyle(2, 0x253a35).strokeRect(left + 16, top + 50, windowSize, 24).strokeRect(left + compactWidth - 16 - windowSize, top + 50, windowSize, 24);
          this.buildings.fillStyle(0x263b35).fillRect(block.x - 13, top + compactHeight - 32, 26, 32);
          this.buildings.fillStyle(0xe4cfa5).fillRect(block.x - 8, top + compactHeight - 26, 16, 26);
          this.buildings.fillStyle(colors[index]).fillCircle(left + compactWidth - 7, top + 20, 4);
          const buildingNames = this.levelIndex === 1
            ? ['KANALHAUS', 'SPEDITION', 'DRUCKEREI', 'WERKHAUS', 'LAGER', 'GARAGE', 'HAUS', 'BRÜCKENHAUS', 'ARCHIV']
            : this.levelIndex === 2
              ? ['Bahnmeisterei', 'GÜTERHALLE', 'WARTESAAL', 'LOKOMOTIVENDEPO', 'WARENHALLE', 'SIGNALWERK', 'TELEGRAMM', 'LAGER', 'BAHNHOF']
              : ['BÄCKEREI', 'APOTHEKE', 'DRUCKEREI', 'HAUS', 'WERKSTATT', 'WÄCHTERHAUS', 'WARENHAUS', 'MAGAZIN', 'BAHNHOF'];
          this.add.text(block.x, top - 46, buildingNames[index % buildingNames.length], { fontFamily: 'Georgia, serif', fontSize: '13px', fontStyle: 'bold', color: '#263b35', backgroundColor: '#f5f1e5', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(4);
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
        this.beam.fillStyle(0xffdc62, 0.58).fillPoints(points, true);
        this.beam.lineStyle(4, 0xfff1a8, 1).strokePoints(points, true);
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
          let originX;
          let originY;
          let direction;
          if (patrol.waypoints) {
            const waypoints = patrol.waypoints;
            const segmentLengths = waypoints.map((point, pointIndex) => {
              const next = waypoints[(pointIndex + 1) % waypoints.length];
              return Math.hypot(next.x - point.x, next.y - point.y);
            });
            const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);
            const totalPhase = (patrolTime / patrol.speed * totalLength + index * 0.65) % totalLength;
            let distanceAlongRoute = totalPhase;
            let segmentIndex = 0;
            while (segmentIndex < segmentLengths.length && distanceAlongRoute > segmentLengths[segmentIndex]) {
              distanceAlongRoute -= segmentLengths[segmentIndex];
              segmentIndex++;
            }
            segmentIndex %= waypoints.length;
            const from = waypoints[segmentIndex];
            const to = waypoints[(segmentIndex + 1) % waypoints.length];
            const segmentLength = segmentLengths[segmentIndex] || 1;
            const progress = Math.max(0, Math.min(1, distanceAlongRoute / segmentLength));
            originX = from.x + (to.x - from.x) * progress;
            originY = from.y + (to.y - from.y) * progress;
            direction = Math.atan2(to.y - from.y, to.x - from.x);
          } else {
            originX = patrol.baseX;
            originY = patrol.baseY;
            direction = patrol.direction || 0;
          }
          const halfAngle = 0.24;
          const range = patrol.range;
          const points = [{ x: originX, y: originY }];
          for (let step = 0; step <= 24; step++) {
            const angle = direction - halfAngle + 2 * halfAngle * step / 24;
            const distance = this.lightDistance(originX, originY, angle, range);
            points.push({ x: originX + Math.cos(angle) * distance, y: originY + Math.sin(angle) * distance });
          }
          const pulse = 0.58 + 0.05 * Math.sin(patrolTime / 260 + index);
          this.patrolGraphics.fillStyle(0xffdc62, pulse).fillPoints(points, true);
          this.patrolGraphics.lineStyle(4, 0xfff1a8, 1).strokePoints(points, true);
          this.patrolGraphics.fillStyle(0x243b35).fillCircle(originX, originY, 20);
          this.patrolGraphics.lineStyle(4, 0xf2eee1).strokeCircle(originX, originY, 20);
          this.patrolGraphics.fillStyle(0xf5df9a).fillCircle(originX, originY, 7);
          const pointInsideBlock = this.blocks.some((block) => {
            const left = block.x - block.width / 2;
            const right = block.x + block.width / 2;
            const top = block.y - block.height / 2;
            const bottom = block.y + block.height / 2;
            return originX > left - 20 && originX < right + 20 && originY > top - 20 && originY < bottom + 20;
          });
          if (pointInsideBlock && patrol.waypoints) {
            const safePoint = patrol.waypoints.find((point) => !this.blocks.some((block) => {
              const left = block.x - block.width / 2;
              const right = block.x + block.width / 2;
              const top = block.y - block.height / 2;
              const bottom = block.y + block.height / 2;
              return point.x > left - 20 && point.x < right + 20 && point.y > top - 20 && point.y < bottom + 20;
            }));
            if (safePoint) {
              originX = safePoint.x;
              originY = safePoint.y;
            }
          }
          if (!this.patrolLabels) this.patrolLabels = [];
          if (!this.patrolLabels[index]) {
            this.patrolLabels[index] = this.add.text(0, 0, 'Patrouille', { fontFamily: 'Georgia, serif', fontSize: '13px', fontStyle: 'bold', color: '#263b35', backgroundColor: '#ffed9f', padding: { x: 5, y: 2 } }).setOrigin(0.5).setDepth(7);
          }
          this.patrolLabels[index].setPosition(originX, originY - 48).setVisible(true);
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
        if (this.patrolLabels) this.patrolLabels.forEach((label) => label.setVisible(false));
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
            const nextLevel = this.levels[this.levelIndex + 1];
            const nextText = this.levelIndex === 0
              ? `Das nächste Level „${nextLevel.name}“ bringt zwei bewegliche Patrouillen mit gelben Lichtkegeln.`
              : `Das nächste Level „${nextLevel.name}“ bringt drei schnelle Patrouillen mit gelben Lichtkegeln.`;
            setOverlay(`Level ${this.levelIndex + 1} geschafft`, `Die Karte „${this.levels[this.levelIndex].name}“ ist abgeschlossen. ${nextText}`, 'Nächstes Level');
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
            const radiusHit = distance < 34;
            const coneHit = distance < light.range && Math.abs(angle) < light.halfAngle && distance < this.lightDistance(light.originX, light.originY, Math.atan2(dy, dx), light.range);
            return radiusHit || coneHit;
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
              message.textContent = 'Signalempfänger: 8 Sekunden langsamere Patrouillen.';
              this.feedbackUntil = this.elapsed + 2000;
            }
          }
        });

        if (this.elapsed < this.feedbackUntil) return;
        if (this.elapsed < this.patrolSlowUntil) {
          message.textContent = 'Signalempfänger: Patrouillen verlangsamt.';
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