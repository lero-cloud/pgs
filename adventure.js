(function () {
  'use strict';

  const chapters = [
    {
      title: 'Amsterdam · Freundschaft und Verfolgung',
      year: '1942',
      context: 'Hannie studiert in Amsterdam. Die deutsche Besatzung und die Verfolgung jüdischer Menschen verändern den Alltag ihrer Freundinnen.',
      clues: [
        { name: 'Philine und Sonja', type: 'people', text: 'Philine Polak und Sonja Frenk waren jüdische Mitstudentinnen und Freundinnen von Hannie Schaft. Gemeinsam mit anderen Studierenden half sie ihnen, Verstecke zu finden.' },
        { name: 'Ausweispapiere', type: 'document', text: 'Ab 1942 beschaffte Hannie Ausweispapiere für Menschen im Untergrund. Eine Mitstudentin bearbeitete Papiere für Philine und Sonja.' }
      ],
      question: 'Wem half Hannie unter anderem bei der Suche nach Verstecken?',
      answers: ['Ihren Freundinnen Philine und Sonja', 'Den deutschen Besatzern', 'Einer Reisegruppe'],
      correct: 0,
      history: 'Historisch belegt ist, dass Hannie ihren jüdischen Freundinnen half und Ausweise für Verfolgte beschaffte. Das hier dargestellte Rätsel und der Raum sind erfunden.',
      dilemma: 'Welche Überlegung wäre dir bei einer Hilfsentscheidung wichtig?',
      decisions: [
        { text: 'Menschen in Gefahr möglichst schnell helfen.', explanation: 'Schnelle Hilfe konnte Leben schützen, aber auch Helfende und ihre Angehörigen gefährden.' },
        { text: 'Zuerst die Risiken für alle Beteiligten besprechen.', explanation: 'Eine gemeinsame Einschätzung berücksichtigt andere Menschen. Gleichzeitig konnte Zeit fehlen.' },
        { text: 'Nach weiterer Unterstützung suchen.', explanation: 'Unterstützung konnte Verantwortung verteilen, doch jede eingeweihte Person konnte selbst gefährdet werden.' }
      ]
    },
    {
      title: 'Haarlem · Eine schwierige Entscheidung',
      year: 'Frühjahr 1943',
      context: 'Studierende sollen eine Loyalitätserklärung unterschreiben. Gleichzeitig benötigen Hannies jüdische Freundinnen Schutz vor Verfolgung.',
      clues: [
        { name: 'Philine und Sonja', type: 'people', text: 'Im Frühjahr 1943 half Hannie ihren beiden jüdischen Mitstudentinnen, bei ihren Eltern in Haarlem unterzutauchen.' },
        { name: 'Loyalitätserklärung', type: 'document', text: 'Die Besatzer verlangten von Studierenden eine Loyalitätserklärung. Hannie verweigerte ihre Unterschrift und kehrte nach Haarlem zurück.' }
      ],
      question: 'Wie reagierte Hannie auf die verlangte Loyalitätserklärung?',
      answers: ['Sie verweigerte die Unterschrift.', 'Sie unterschrieb sofort.', 'Eine solche Erklärung gab es nicht.'],
      correct: 0,
      history: 'Schaft verweigerte 1943 die Erklärung und half ihren Freundinnen beim Untertauchen. Die Anordnung der Gegenstände und die Entscheidungen im Spiel sind keine Rekonstruktion eines Gesprächs.',
      dilemma: 'Was würdest du bei einer Entscheidung über ein Versteck bedenken?',
      decisions: [
        { text: 'Die unmittelbare Gefahr für verfolgte Menschen.', explanation: 'Ein Versteck konnte Leben retten. Die Menschen darin waren dennoch weiter bedroht.' },
        { text: 'Die Gefahr für alle Menschen im Haus.', explanation: 'Eine Entdeckung konnte auch Angehörige und andere Helfende gefährden.' },
        { text: 'Ob andere sichere Orte gefunden werden können.', explanation: 'Andere Möglichkeiten zu suchen konnte Risiken verteilen, aber ein sicherer Ort war nicht garantiert.' }
      ]
    },
    {
      title: 'Haarlem · Gemeinsam im Widerstand',
      year: 'Ab Sommer 1943',
      context: 'Hannie schließt sich dem Widerstand in Haarlem an. Verschiedene Menschen übernehmen unterschiedliche und gefährliche Aufgaben.',
      clues: [
        { name: 'Truus und Freddie', type: 'people', text: 'Die Schwestern Truus und Freddie Oversteegen waren im niederländischen Widerstand aktiv und arbeiteten mit Hannie zusammen.' },
        { name: 'Raad van Verzet', type: 'document', text: 'Hannie schloss sich 1943 dem Raad van Verzet in Haarlem an. Sie übernahm unter anderem Kurierdienste und beteiligte sich später auch an bewaffneten Aktionen.' }
      ],
      question: 'Welche Aufgabe übernahm Hannie unter anderem im Widerstand?',
      answers: ['Gefährliche Kurierdienste', 'Eine offizielle Aufgabe für die Besatzer', 'Die Leitung der Universität'],
      correct: 0,
      history: 'Schaft arbeitete mit weiteren Widerstandsmitgliedern zusammen. Widerstand hatte viele Formen und war für die Beteiligten und ihre Familien gefährlich.',
      dilemma: 'Welche Frage würdest du vor einer riskanten Aufgabe stellen?',
      decisions: [
        { text: 'Wem könnte mein Einsatz helfen?', explanation: 'Die mögliche Hilfe für andere konnte ein wichtiger Grund sein. Die Folgen ließen sich nicht sicher vorhersagen.' },
        { text: 'Wer könnte durch meinen Einsatz gefährdet werden?', explanation: 'Das Risiko betraf oft nicht nur eine einzelne Person, sondern auch Angehörige und andere Beteiligte.' },
        { text: 'Welche andere Form der Unterstützung ist möglich?', explanation: 'Es gab unterschiedliche Formen des Widerstands. Welche davon möglich waren, hing von der konkreten Lage ab.' }
      ]
    }
  ];

  const view = document.getElementById('adventure-view');
  const stage = document.getElementById('adventure-stage');
  const progress = document.getElementById('adventure-progress');
  const title = document.getElementById('adventure-title');
  const context = document.getElementById('adventure-context');
  const content = document.getElementById('adventure-content');
  const engineStatus = document.getElementById('adventure-engine-status');
  const movementControls = document.querySelectorAll('[data-direction]');
  const states = chapters.map(() => ({ seen: [false, false], selectedClue: null, wrong: false, solved: false, decision: null }));
  let chapterIndex = 0;
  let complete = false;
  let game = null;
  let gameScene = null;
  let engineRequested = false;
  let engineFailed = false;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action, pressed, focusKey) {
    const node = element('button', text);
    node.type = 'button';
    if (pressed !== undefined) node.setAttribute('aria-pressed', String(pressed));
    if (focusKey) node.dataset.focusKey = focusKey;
    node.addEventListener('click', action);
    return node;
  }

  function showClue(clueIndex) {
    if (complete) return;
    const state = states[chapterIndex];
    state.seen[clueIndex] = true;
    state.selectedClue = clueIndex;
    renderPanel();
  }

  function visitClue(clueIndex) {
    if (gameScene) gameScene.walkToClue(clueIndex);
    else showClue(clueIndex);
  }

  function renderPanel() {
    const active = document.activeElement;
    const focusKey = content.contains(active) ? active.dataset.focusKey : null;
    function restoreFocus() {
      if (!focusKey) return;
      const target = content.querySelector(`[data-focus-key="${focusKey}"]`) || content.querySelector('[data-focus-key^="decision-"]') || content.querySelector('[data-focus-key^="clue-"]') || content.querySelector('.adventure-next');
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
    content.replaceChildren();
    if (complete) {
      progress.textContent = 'Abschluss';
      title.textContent = 'Erinnern und einordnen';
      context.textContent = 'Das Adventure zeigt nur ausgewählte Stationen. Es kann weder die tatsächlichen Entscheidungen noch die Gefahren der Besatzungszeit vollständig wiedergeben.';
      content.append(element('p', 'Hannie Schaft wurde am 21. März 1945 festgenommen und am 17. April 1945 bei Overveen von den nationalsozialistischen Besatzern erschossen.'));
      content.append(element('h3', 'Deine Überlegungen'));
      const summary = document.createElement('ol');
      chapters.forEach((chapter, index) => {
        summary.append(element('li', `${chapter.title}: ${chapter.decisions[states[index].decision].text}`));
      });
      content.append(summary);
      const restart = button('Adventure erneut spielen', resetAdventure, undefined, 'restart');
      restart.className = 'adventure-next';
      content.append(restart);
      restoreFocus();
      return;
    }

    const chapter = chapters[chapterIndex];
    const state = states[chapterIndex];
    progress.textContent = `Station ${chapterIndex + 1} von ${chapters.length} · ${chapter.year}`;
    title.textContent = chapter.title;
    context.textContent = chapter.context;
    content.append(element('h3', `Hinweise · ${state.seen.filter(Boolean).length} / ${chapter.clues.length}`));
    const clues = element('div', '', 'adventure-options');
    chapter.clues.forEach((clue, index) => {
      const label = `${state.seen[index] ? '✓ ' : ''}${clue.name}`;
      clues.append(button(label, () => visitClue(index), state.selectedClue === index, `clue-${index}`));
    });
    content.append(clues);
    if (state.selectedClue !== null) {
      const clue = chapter.clues[state.selectedClue];
      const detail = element('div', '', 'adventure-feedback');
      detail.append(element('p', clue.text));
      content.append(detail);
    }
    if (!state.seen.every(Boolean)) {
      restoreFocus();
      return;
    }

    content.append(element('h3', 'Wissensrätsel'));
    content.append(element('p', chapter.question));
    if (!state.solved) {
      const answers = element('div', '', 'adventure-options');
      chapter.answers.forEach((answer, index) => {
        answers.append(button(answer, () => {
          state.wrong = index !== chapter.correct;
          state.solved = index === chapter.correct;
          renderPanel();
        }, undefined, `answer-${index}`));
      });
      content.append(answers);
      if (state.wrong) content.append(element('p', 'Diese Antwort passt nicht zu den Hinweisen. Schau sie dir noch einmal an.'));
      restoreFocus();
      return;
    }

    const historical = element('div', '', 'adventure-feedback');
    historical.append(element('h3', 'Historischer Hintergrund'));
    historical.append(element('p', chapter.history));
    content.append(historical);
    content.append(element('h3', 'Eine Entscheidung bedenken'));
    content.append(element('p', chapter.dilemma));
    const choices = element('div', '', 'adventure-options');
    chapter.decisions.forEach((decision, index) => {
      choices.append(button(decision.text, () => {
        state.decision = index;
        renderPanel();
      }, state.decision === index, `decision-${index}`));
    });
    content.append(choices);
    if (state.decision !== null) {
      const reflection = element('div', '', 'adventure-feedback');
      reflection.append(element('h3', 'Zum Nachdenken'));
      reflection.append(element('p', chapter.decisions[state.decision].explanation));
      reflection.append(element('p', 'Es gibt hier keine einfache Musterlösung. Die Frage ist hypothetisch und bildet keine belegte Entscheidung nach.'));
      content.append(reflection);
    }
    const next = button(chapterIndex === chapters.length - 1 ? 'Zum Abschluss' : 'Nächste Station', () => {
      if (state.decision === null) return;
      if (chapterIndex === chapters.length - 1) complete = true;
      else chapterIndex++;
      renderPanel();
      if (!complete && gameScene) gameScene.drawChapter();
      title.focus();
    }, undefined, 'next');
    next.className = 'adventure-next';
    next.disabled = state.decision === null;
    content.append(next);
    restoreFocus();
  }

  function resetAdventure() {
    states.forEach((state) => {
      state.seen = [false, false];
      state.selectedClue = null;
      state.wrong = false;
      state.solved = false;
      state.decision = null;
    });
    chapterIndex = 0;
    complete = false;
    renderPanel();
    if (gameScene) gameScene.drawChapter();
  }

  function createGame() {
    if (game || !window.Phaser) return;
    const Phaser = window.Phaser;
    class ArchiveScene extends Phaser.Scene {
      constructor() {
        super('archive');
      }

      create() {
        gameScene = this;
        this.drawChapter();
        movementControls.forEach((control) => { control.disabled = false; });
      }

      drawPerson(graphics, positionX, positionY, coat, hair) {
        graphics.fillStyle(0x263e39, 0.18).fillEllipse(positionX, positionY + 45, 70, 18);
        graphics.fillStyle(coat).fillRoundedRect(positionX - 21, positionY - 5, 42, 48, 10);
        graphics.fillStyle(0xe4c3a9).fillCircle(positionX, positionY - 19, 16);
        graphics.fillStyle(hair).fillRoundedRect(positionX - 17, positionY - 36, 34, 17, 7);
        graphics.fillStyle(0x31463f).fillRect(positionX - 15, positionY + 39, 10, 14);
        graphics.fillStyle(0x31463f).fillRect(positionX + 5, positionY + 39, 10, 14);
      }

      drawHannie(graphics) {
        graphics.fillStyle(0x263e39, 0.18).fillEllipse(0, 55, 74, 16);
        graphics.fillStyle(0x814732).fillRoundedRect(-21, -39, 42, 39, 15);
        graphics.fillStyle(0xe4c3a9).fillCircle(0, -21, 17);
        graphics.fillStyle(0x9e5940).fillRoundedRect(-18, -40, 36, 15, 8);
        graphics.fillStyle(0x9e5940).fillEllipse(-15, -20, 10, 31).fillEllipse(15, -20, 10, 31);
        graphics.fillStyle(0x513b36).fillCircle(-5, -21, 1.5).fillCircle(5, -21, 1.5);
        graphics.lineStyle(1, 0x9a6c5a).lineBetween(-3, -13, 3, -13);
        graphics.fillStyle(0x344e5c).fillRoundedRect(-20, -3, 40, 31, 8);
        graphics.fillStyle(0xeae5d8).fillTriangle(-8, -3, 0, 10, 0, -3).fillTriangle(8, -3, 0, 10, 0, -3);
        graphics.fillStyle(0x344e5c).fillPoints([{ x: -17, y: 22 }, { x: 17, y: 22 }, { x: 25, y: 45 }, { x: -25, y: 45 }], true);
        graphics.fillStyle(0xdec0a8).fillRect(-13, 43, 8, 12).fillRect(5, 43, 8, 12);
        graphics.fillStyle(0x293d39).fillRoundedRect(-15, 53, 12, 6, 2).fillRoundedRect(3, 53, 12, 6, 2);
      }

      drawRoomBase(art, wall, floor, rug) {
        art.fillStyle(wall).fillRect(0, 0, 800, 230);
        art.fillStyle(floor).fillRect(0, 230, 800, 250);
        art.fillStyle(0xf6f7f2).fillRect(0, 218, 800, 12);
        art.lineStyle(2, 0x607a70, 0.25);
        for (let position = 250; position < 480; position += 38) art.lineBetween(0, position, 800, position);
        art.fillStyle(rug, 0.8).fillRoundedRect(250, 300, 300, 130, 6);
        art.lineStyle(3, 0xf0e4d7, 0.5).strokeRoundedRect(262, 312, 276, 106, 4);
      }

      drawStudentRoom(art) {
        this.drawRoomBase(art, 0xdbe6df, 0xb9c7bb, 0xa86862);
        art.fillStyle(0x8aa99c).fillRoundedRect(55, 65, 145, 105, 3);
        art.fillStyle(0xdceef0).fillRect(63, 73, 129, 89);
        art.lineStyle(5, 0xf6f7f2).lineBetween(128, 73, 128, 162).lineBetween(63, 117, 192, 117);
        art.fillStyle(0x697f71).fillRoundedRect(565, 52, 175, 125, 3);
        art.fillStyle(0xe8e5d9).fillRect(575, 62, 155, 105);
        art.fillStyle(0x697f71).fillRect(575, 107, 155, 6);
        art.fillStyle(0x9e6d5f).fillRect(585, 73, 17, 34).fillRect(610, 78, 20, 29).fillRect(643, 67, 16, 40).fillRect(681, 79, 24, 28);
        art.fillStyle(0x648982).fillRect(586, 124, 26, 42).fillRect(622, 119, 18, 47).fillRect(653, 128, 27, 38).fillRect(689, 117, 20, 49);
        art.fillStyle(0x796c5b).fillRoundedRect(525, 193, 190, 75, 4);
        art.fillStyle(0xa9987f).fillRoundedRect(532, 188, 176, 55, 3);
        art.fillStyle(0xf5f2e7).fillRoundedRect(590, 194, 58, 37, 2);
        art.lineStyle(2, 0x9ba9a1).lineBetween(599, 205, 640, 205).lineBetween(599, 214, 635, 214);
      }

      drawFamilyRoom(art) {
        this.drawRoomBase(art, 0xe9e2d5, 0xc3b7aa, 0x8eaa96);
        art.lineStyle(2, 0xcdbdae, 0.55);
        for (let position = 22; position < 800; position += 48) art.lineBetween(position, 0, position, 218);
        art.fillStyle(0x9d7773).fillRect(45, 63, 165, 112);
        art.fillStyle(0xe3f0ed).fillRect(67, 70, 121, 97);
        art.lineStyle(5, 0xf6f4ea).lineBetween(127, 70, 127, 167).lineBetween(67, 117, 188, 117);
        art.fillStyle(0xc69b90).fillTriangle(45, 63, 72, 63, 45, 175).fillTriangle(210, 63, 183, 63, 210, 175);
        art.fillStyle(0x8e7463).fillRoundedRect(552, 73, 175, 104, 4);
        art.fillStyle(0xe6d6c1).fillRect(562, 82, 155, 85);
        art.lineStyle(3, 0x8e7463).lineBetween(639, 82, 639, 167).lineBetween(562, 124, 717, 124);
        art.fillStyle(0xf0e8d8).fillCircle(594, 105, 11).fillCircle(682, 145, 11);
        art.fillStyle(0x758e7c).fillRoundedRect(626, 91, 23, 28, 4);
        art.fillStyle(0x7d6254).fillRoundedRect(518, 196, 205, 66, 6);
        art.fillStyle(0xb1947e).fillEllipse(620, 195, 205, 54);
        art.fillStyle(0xf3ebdc).fillRoundedRect(596, 183, 48, 27, 2);
        art.lineStyle(2, 0xad9d8b).lineBetween(602, 191, 637, 191).lineBetween(602, 199, 633, 199);
      }

      drawResistanceRoom(art) {
        this.drawRoomBase(art, 0xc9d2cd, 0xa9b8b2, 0x827875);
        art.fillStyle(0x9daea7).fillRect(0, 46, 245, 172);
        art.lineStyle(2, 0x778d84, 0.5);
        for (let position = 60; position < 220; position += 26) art.lineBetween(0, position, 245, position);
        for (let position = 30; position < 245; position += 49) art.lineBetween(position, 46, position, 218);
        art.fillStyle(0x5d7068).fillRoundedRect(515, 56, 220, 126, 4);
        art.fillStyle(0xe6e1d1).fillRect(530, 70, 86, 95).fillRect(627, 82, 91, 70);
        art.lineStyle(2, 0x9caba3).lineBetween(539, 84, 602, 84).lineBetween(539, 95, 605, 95).lineBetween(539, 106, 589, 106);
        art.lineStyle(3, 0x9e665f).lineBetween(637, 139, 655, 103).lineBetween(655, 103, 677, 121).lineBetween(677, 121, 704, 91);
        art.fillStyle(0x4e655d).fillRoundedRect(520, 199, 205, 69, 4);
        art.fillStyle(0x879a8d).fillRoundedRect(527, 192, 191, 53, 3);
        art.fillStyle(0xf1eddf).fillRoundedRect(577, 198, 71, 37, 2);
        art.lineStyle(2, 0xa4aea2).lineBetween(586, 207, 638, 207).lineBetween(586, 216, 630, 216);
        art.fillStyle(0x354e45).fillRoundedRect(662, 198, 35, 29, 3);
        art.fillStyle(0xd5c4a4).fillRect(667, 204, 25, 10);
      }

      drawChapter() {
        this.tweens.killAll();
        this.children.removeAll(true);
        const chapter = chapters[chapterIndex];
        const art = this.add.graphics();
        if (chapterIndex === 0) this.drawStudentRoom(art);
        else if (chapterIndex === 1) this.drawFamilyRoom(art);
        else this.drawResistanceRoom(art);
        const firstFigure = this.add.graphics();
        const secondFigure = this.add.graphics();
        this.drawPerson(firstFigure, 0, 0, 0x557868, 0x5c4a3f);
        this.drawPerson(secondFigure, 0, 0, 0x987567, 0x5c4a3f);
        const firstCompanion = this.add.container(165, 210, [firstFigure]);
        const secondCompanion = this.add.container(225, 218, [secondFigure]);
        this.tweens.add({ targets: firstCompanion, x: 180, duration: 3000, yoyo: true, repeat: -1 });
        this.tweens.add({ targets: secondCompanion, x: 210, duration: 3500, yoyo: true, repeat: -1 });
        const roomNames = ['Amsterdam · Studienzimmer', 'Haarlem · Wohnhaus', 'Haarlem · Arbeitsraum'];
        this.add.text(30, 20, `${chapter.year} · ${roomNames[chapterIndex]}`, { fontFamily: 'Georgia, serif', fontSize: '25px', color: '#263b35' });
        this.add.text(70, 267, chapter.clues[0].name, { fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#233b34', backgroundColor: '#f5f7f2', padding: { x: 8, y: 5 } });
        this.add.text(520, 274, chapter.clues[1].name, { fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#233b34', backgroundColor: '#f5f7f2', padding: { x: 8, y: 5 } });
        const points = [{ x: 195, y: 255 }, { x: 620, y: 260 }];
        this.cluePoints = points;
        points.forEach((point, index) => {
          const zone = this.add.zone(point.x, point.y - 35, 175, 150).setInteractive({ useHandCursor: true });
          zone.on('pointerdown', () => this.walkToClue(index));
          const badge = this.add.circle(point.x, point.y - 110, 16, 0x993d4b).setStrokeStyle(2, 0xffffff);
          badge.setDepth(2);
          this.add.text(point.x, point.y - 110, String(index + 1), { fontFamily: 'Arial, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setDepth(3);
        });
        const figure = this.add.graphics();
        this.drawHannie(figure);
        const label = this.add.text(0, 68, 'Hannie', { fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#263b35', backgroundColor: '#f5f7f2', padding: { x: 8, y: 4 } }).setOrigin(0.5);
        this.player = this.add.container(400, 370, [figure, label]);
        this.player.setDepth(4);
      }

      walkToClue(index) {
        if (complete || !this.player) return;
        const point = this.cluePoints[index];
        this.tweens.killTweensOf(this.player);
        this.tweens.add({ targets: this.player, x: point.x, y: point.y + 55, duration: 550, onComplete: () => showClue(index) });
      }

      move(direction) {
        if (complete || !this.player) return;
        const deltas = { up: [0, -55], down: [0, 55], left: [-55, 0], right: [55, 0] };
        const delta = deltas[direction];
        if (!delta) return;
        this.tweens.killTweensOf(this.player);
        this.tweens.add({ targets: this.player, x: Phaser.Math.Clamp(this.player.x + delta[0], 35, 765), y: Phaser.Math.Clamp(this.player.y + delta[1], 230, 390), duration: 140 });
      }

      inspectNearest() {
        if (complete || !this.player) return;
        let nearest = -1;
        let distance = 115;
        this.cluePoints.forEach((point, index) => {
          const current = Phaser.Math.Distance.Between(this.player.x, this.player.y, point.x, point.y + 55);
          if (current < distance) {
            nearest = index;
            distance = current;
          }
        });
        if (nearest !== -1) showClue(nearest);
      }
    }

    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: stage,
      width: 800,
      height: 480,
      backgroundColor: '#e6e9e3',
      scene: ArchiveScene,
      audio: { noAudio: true },
      render: { antialias: true }
    });
  }

  function loadEngine() {
    if (engineRequested || engineFailed) return;
    if (window.Phaser) {
      createGame();
      return;
    }
    engineRequested = true;
    engineStatus.hidden = false;
    engineStatus.textContent = 'Die Spielszene wird geladen. Die Hinweise sind bereits auswählbar.';
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/phaser@3.90.0/dist/phaser.min.js';
    script.onload = () => {
      engineStatus.hidden = true;
      createGame();
    };
    script.onerror = () => {
      engineFailed = true;
      engineStatus.hidden = false;
      engineStatus.textContent = 'Die Spielszene konnte nicht geladen werden. Die Hinweise und Rätsel sind trotzdem über die Schaltflächen spielbar.';
    };
    document.head.append(script);
  }

  document.querySelector('[data-view="adventure-view"]').addEventListener('click', () => {
    renderPanel();
    loadEngine();
  });
  document.getElementById('adventure-reset').addEventListener('click', resetAdventure);
  movementControls.forEach((control) => {
    control.disabled = true;
    control.addEventListener('click', () => {
      if (gameScene) gameScene.move(control.dataset.direction);
    });
  });
  stage.tabIndex = 0;
  stage.addEventListener('pointerdown', () => stage.focus({ preventScroll: true }));
  stage.addEventListener('keydown', (event) => {
    const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (directions[event.key]) {
      event.preventDefault();
      if (gameScene) gameScene.move(directions[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (gameScene) gameScene.inspectNearest();
    }
  });
  title.tabIndex = -1;
  renderPanel();
  if (!view.hidden) loadEngine();
}());