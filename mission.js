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

  const style = document.createElement('style');
  style.textContent = `
    .museum-game { height: 100%; min-height: 430px; display: grid; grid-template-columns: 180px minmax(0,1fr) 210px; background: #ded5bf; color: #26352f; overflow: hidden; }
    .museum-objectbank, .museum-info { min-width: 0; background: #eee7d2; border-left: 3px solid #26352f; padding: 10px; overflow-y: auto; }
    .museum-objectbank { border-left: 0; border-right: 3px solid #26352f; }
    .museum-objectbank h2, .museum-info h2 { font: 700 15px Georgia, serif; margin: 0 0 9px; }
    .museum-object { min-height: 56px; margin: 0 0 8px; border: 2px solid #26352f; background: #f8f3df; border-radius: 4px; padding: 7px; cursor: grab; user-select: none; touch-action: none; }
    .museum-object strong, .museum-object span { display: block; }
    .museum-object strong { font-size: 12px; }
    .museum-object span { margin-top: 3px; color: #66756d; font-size: 10px; }
    .museum-object.selected { border-color: #963b3b; background: #f4d8aa; box-shadow: 0 0 0 2px #963b3b inset; }
    .museum-object.placed { opacity: .38; cursor: default; }
    .museum-main { min-width: 0; display: grid; grid-template-rows: 58px minmax(0,1fr) 54px; overflow: hidden; }
    .museum-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-bottom: 3px solid #26352f; background: #9eac9e; }
    .museum-toolbar strong { font: 700 14px Georgia, serif; }
    .museum-metrics { display:flex; flex-wrap:wrap; gap:5px; flex:1; justify-content:center; }
    .museum-metrics span { border:1px solid #26352f; background:#eef1df; padding:4px 6px; font-size:10px; font-weight:700; }
    .museum-toolbar button, .museum-info button, .museum-actions button { border: 2px solid #26352f; background: #f7f1df; color: #26352f; border-radius: 3px; padding: 7px 8px; font: 700 11px Georgia, serif; cursor: pointer; }
    .museum-toolbar button:hover, .museum-info button:hover, .museum-actions button:hover { background: #f0c974; }
    .museum-room { position: relative; min-height: 0; background: linear-gradient(180deg,#d8d7c2 0 68%,#8e927d 68% 100%); overflow: hidden; }
    .museum-room:before { content:''; position:absolute; left:0; right:0; top:0; height:6px; background:#26352f; }
    .museum-wallname { position:absolute; left:12px; top:10px; z-index:5; background:#f1ead8; border:2px solid #26352f; padding:5px 8px; font:700 12px Georgia,serif; }
    .museum-window { position:absolute; right:20px; top:48px; width:86px; height:95px; background:#788d96; border:5px solid #26352f; }
    .museum-window:before,.museum-window:after { content:''; position:absolute; background:#26352f; }
    .museum-window:before { width:5px; top:0; bottom:0; left:38px; }
    .museum-window:after { height:5px; left:0; right:0; top:43px; }
    .museum-floor { position:absolute; left:0; right:0; bottom:0; height:32%; background:#777c69; border-top:4px solid #26352f; }
    .museum-floor:before { content:''; position:absolute; inset:0; background:repeating-linear-gradient(90deg,transparent 0 45px,rgba(38,53,47,.18) 45px 48px); }
    .museum-exhibit { position:absolute; width:22%; height:20%; min-height:78px; border:4px dashed #963b3b; background:rgba(240,201,116,.82); border-radius:4px; display:flex; align-items:center; justify-content:center; text-align:center; padding:5px; z-index:3; box-shadow:0 0 0 4px rgba(255,246,196,.65), 0 8px 12px rgba(38,53,47,.12); }
    .museum-exhibit:before { content:'+'; position:absolute; right:-12px; top:-14px; width:28px; height:28px; display:grid; place-items:center; border:3px solid #26352f; border-radius:50%; background:#963b3b; color:#fff4d1; font:700 22px Arial,sans-serif; line-height:1; }
    .museum-exhibit.target { border-style:solid; border-color:#26352f; background:#fff0a8; box-shadow:0 0 0 5px #963b3b,0 0 18px rgba(240,201,116,.95); animation:museum-target 1.2s ease-in-out infinite alternate; }
    @keyframes museum-target { from { transform:scale(1); } to { transform:scale(1.035); } }
    .museum-exhibit.correct { border-style:solid; border-color:#4f7853; background:rgba(220,236,208,.9); }
    .museum-exhibit.wrong { border-style:solid; border-color:#963b3b; background:rgba(244,215,190,.9); }
    .museum-exhibit strong { font:700 12px Georgia,serif; }
    .museum-exhibit .exhibit-hint { display:block; margin-top:7px; padding:4px 6px; background:#963b3b; color:#fff4d1; font-size:9px; }
    .museum-exhibit .placed-object { width:100%; height:100%; display:grid; place-items:center; border:2px solid #26352f; background:#f4eed9; font-size:11px; font-weight:700; }
    .museum-exhibit[data-zone="1"] { left:7%; top:39%; }
    .museum-exhibit[data-zone="2"] { left:39%; top:39%; }
    .museum-exhibit[data-zone="3"] { left:71%; top:39%; }
    .museum-exhibit[data-zone="4"] { left:39%; top:65%; }
    .museum-actions { min-height:54px; height:auto; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:5px; padding:4px; border-top:3px solid #26352f; background:#b4bba5; }
    .museum-info p { font-size:12px; line-height:1.45; }
    .museum-status { border-top:2px solid #26352f; padding-top:8px; margin-top:8px; font-size:12px; }
    @media (max-width:900px) { .museum-game { grid-template-columns:145px minmax(0,1fr) 165px; } .museum-metrics span { font-size:8px; padding:3px 4px; } }
    @media (max-width:700px) { .museum-game { min-height:430px; grid-template-columns:108px minmax(0,1fr) 118px; } .museum-objectbank,.museum-info { padding:5px; } .museum-objectbank h2,.museum-info h2 { font-size:12px; } .museum-object { min-height:48px; padding:4px; } .museum-object strong { font-size:9px; } .museum-object span { display:none; } .museum-toolbar strong { font-size:10px; } .museum-toolbar button { padding:5px; font-size:9px; } .museum-exhibit { min-height:58px; width:27%; } .museum-exhibit[data-zone="1"] { left:3%; } .museum-exhibit[data-zone="2"] { left:36.5%; } .museum-exhibit[data-zone="3"] { left:70%; } .museum-info p { font-size:10px; } }
  `;
  document.head.appendChild(style);

  const exhibits = [
    {
      id: 'portrait', title: 'Jugendportrait', subtitle: '1920er Jahre', year: '1920', zone: 1,
      text: 'Ein Porträt steht am Anfang der Ausstellung. Es erinnert an Hannies Kindheit und Herkunft in Haarlem.'
    },
    {
      id: 'loyalty', title: 'Loyalitätserklärung', subtitle: 'Besatzungszeit', year: '1943', zone: 2,
      text: 'Die Ablehnung der Erklärung machte Hannies weitere Ausbildung unmöglich. Das Dokument steht für Zwang und Entscheidung.'
    },
    {
      id: 'paper', title: 'Illegale Zeitung', subtitle: 'Widerstandsarbeit', year: '1942', zone: 2,
      text: 'Illegale Zeitungen und Flugblätter dienten der Weitergabe verbotener Informationen.'
    },
    {
      id: 'id', title: 'Gefälschter Ausweis', subtitle: 'Verkleidung', year: '1944', zone: 3,
      text: 'Der gefälschte Ausweis und die Tarnung gehörten zu den gefährlichen Mitteln des Widerstands.'
    },
    {
      id: 'photo', title: 'Familienfoto', subtitle: 'Erinnerung', year: '1938', zone: 1,
      text: 'Familien- und Jugendbilder machen sichtbar, dass hinter der Widerstandsgeschichte ein privates Leben bestand.'
    },
    {
      id: 'arrest', title: 'Festnahmebericht', subtitle: 'März 1945', year: '1945', zone: 4,
      text: 'Der Bericht gehört in den Abschlussraum, an das Ende des chronologischen Weges.'
    },
    {
      id: 'candle', title: 'Kerze aus Haarlem', subtitle: 'Fiktives Objekt', year: '1944', zone: 3,
      text: 'Dieses Objekt ist für das Museums-Spiel erfunden und soll keine belegte historische Quelle darstellen.'
    },
    {
      id: 'map', title: 'Haarlem Karte', subtitle: 'Lebensorte', year: '1944', zone: 3,
      text: 'Eine Karte zeigt die Orte des Widerstands als räumliche Orientierung.'
    }
  ];

  const rooms = [
    { name: '1. Jugend & Herkunft', description: 'Zeichne die frühen Stationen mit Porträt und Familienfotos nach.' },
    { name: '2. Widerstand 1942–44', description: 'Ordne Dokumente und Flugblätter der Besatzungszeit zu.' },
    { name: '3. Tarnung & Alltag', description: 'Gestalte die geheimen Mittel, Ausweise und Karten.' },
    { name: '4. Erinnerung 1945', description: 'Setze Festnahmebericht und Abschlusserinnerung in die letzte Wand.' }
  ];

  let roomIndex = 0;
  let selectedExhibit = null;
  let placements = {};
  let museumStats = { budget: 2400, visitors: 0, reputation: 35, cleanliness: 100, staff: 1, day: 1 };

  function zoneName(zone) {
    return rooms[zone - 1].name;
  }

  function setOverlay(title, text, label) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startButton.textContent = label;
    overlay.hidden = false;
  }

  function resetMuseum() {
    roomIndex = 0;
    selectedExhibit = null;
    placements = {};
    museumStats = { budget: 2400, visitors: 0, reputation: 35, cleanliness: 100, staff: 1, day: 1 };
  }

  function placedCount() {
    return Object.keys(placements).length;
  }

  function allInCurrentRoom() {
    return exhibits.filter((exhibit) => exhibit.zone - 1 === roomIndex).every((exhibit) => placements[exhibit.id]);
  }

  function render() {
    const room = rooms[roomIndex];
    const available = exhibits.filter((exhibit) => exhibit.zone - 1 === roomIndex);

    canvas.innerHTML = `
      <div class="museum-game">
        <aside class="museum-objectbank">
          <h2>Objektbank</h2>
          ${exhibits.map((exhibit) => `
            <div class="museum-object ${placements[exhibit.id] ? 'placed' : ''} ${selectedExhibit === exhibit.id ? 'selected' : ''}" draggable="true" data-exhibit="${exhibit.id}">
              <strong>${exhibit.title}</strong>
              <span>${exhibit.subtitle} · ${exhibit.year}</span>
            </div>`).join('')}
        </aside>
        <main class="museum-main">
          <div class="museum-toolbar">
            <strong>${room.name}</strong>
            <div class="museum-metrics"><span>Tag ${museumStats.day}</span><span>Budget ${museumStats.budget} €</span><span>Besucher ${museumStats.visitors}</span><span>Ruf ${museumStats.reputation}%</span><span>Sauberkeit ${museumStats.cleanliness}%</span></div>
            <div>
              <button type="button" data-nav="prev" ${roomIndex === 0 ? 'disabled' : ''}>Zurück</button>
              <button type="button" data-nav="next" ${roomIndex === rooms.length - 1 ? 'disabled' : ''}>Weiter</button>
            </div>
          </div>
          <div class="museum-room">
            <div class="museum-wallname">${room.description}</div>
            <div class="museum-window"></div>
            <div class="museum-floor"></div>
            ${[1,2,3,4].map((zone) => `
              <div class="museum-exhibit" data-zone="${zone}" data-room="${roomIndex + 1}">
                ${placedExhibitAt(roomIndex + 1, zone) ? `<div class="placed-object">${placedExhibitAt(roomIndex + 1, zone).title}</div>` : `<strong>Exponatplatz ${zone}<span class="exhibit-hint">EXPONAT HIERHER</span></strong>`}
              </div>`).join('')}
          </div>
          <div class="museum-actions">
            <button type="button" data-action="hire">Personal einstellen</button>
            <button type="button" data-action="clean">Museum reinigen</button>
            <button type="button" data-action="open-day">Tag eröffnen</button>
            <button type="button" data-action="check">Raum prüfen</button>
            <button type="button" data-action="reset-room">Raum zurücksetzen</button>
            <button type="button" data-action="finish">Museum prüfen</button>
          </div>
        </main>
        <aside class="museum-info">
          <h2>Kuratorentext</h2>
          <p id="museum-description">Wähle ein Objekt und setze es in den passenden Ausstellungsplatz.</p>
          <div class="museum-status"><strong>Fortschritt:</strong> ${placedCount()} / ${exhibits.length} Exponate</div>
        </aside>
      </div>`;

    progress.textContent = `${room.name} · ${placedCount()} / ${exhibits.length} Exponate`;
    message.textContent = selectedExhibit ? 'Exponat ausgewählt' : 'Objekte auswählen und platzieren';

    canvas.querySelectorAll('.museum-object').forEach((object) => {
      object.addEventListener('click', () => selectExhibit(object.dataset.exhibit));
      object.addEventListener('dblclick', () => {
        const id = object.dataset.exhibit;
        if (placements[id]) return;
        const exhibit = exhibits.find((item) => item.id === id);
        if (!exhibit) return;
        if (exhibit.zone !== roomIndex + 1) {
          selectedExhibit = id;
          const description = document.getElementById('museum-description');
          if (description) description.textContent = `${exhibit.title} gehört in Raum ${exhibit.zone}: ${zoneName(exhibit.zone)}. Öffne diesen Raum und setze das Exponat dort ein.`;
          return;
        }
        placeExhibit(id, exhibit.zone);
      });
      object.addEventListener('dragstart', (event) => {
        if (placements[object.dataset.exhibit]) {
          event.preventDefault();
          return;
        }
        selectedExhibit = object.dataset.exhibit;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', object.dataset.exhibit);
        event.dataTransfer.setData('application/x-museum-exhibit', object.dataset.exhibit);
      });
    });

    canvas.querySelectorAll('.museum-exhibit').forEach((exhibit) => {
      if (selectedExhibit) {
        const selected = exhibits.find((item) => item.id === selectedExhibit);
        if (selected && selected.zone === roomIndex + 1 && selected.zone === Number(exhibit.dataset.zone)) exhibit.classList.add('target');
      }
      exhibit.addEventListener('dragover', (event) => event.preventDefault());
      exhibit.addEventListener('drop', (event) => {
        event.preventDefault();
        const id = event.dataTransfer.getData('application/x-museum-exhibit') || event.dataTransfer.getData('text/plain') || selectedExhibit;
        placeExhibit(id, Number(exhibit.dataset.zone));
      });
      exhibit.addEventListener('click', () => {
        if (selectedExhibit) placeExhibit(selectedExhibit, Number(exhibit.dataset.zone));
      });
    });

    canvas.querySelectorAll('[data-nav]').forEach((button) => {
      button.addEventListener('click', () => {
        roomIndex = Math.max(0, Math.min(rooms.length - 1, roomIndex + (button.dataset.nav === 'next' ? 1 : -1)));
        render();
      });
    });

    canvas.querySelector('[data-action="hire"]')?.addEventListener('click', hireStaff);
    canvas.querySelector('[data-action="clean"]')?.addEventListener('click', cleanMuseum);
    canvas.querySelector('[data-action="open-day"]')?.addEventListener('click', openDay);
    canvas.querySelector('[data-action="check"]')?.addEventListener('click', checkRoom);
    canvas.querySelector('[data-action="reset-room"]')?.addEventListener('click', resetCurrentRoom);
    canvas.querySelector('[data-action="finish"]')?.addEventListener('click', finishMuseum);
  }

  function placedExhibitAt(roomNumber, zone) {
    return Object.values(placements).find((placement) => placement.zone === roomNumber && placement.placedZone === zone) || null;
  }

  function selectExhibit(id) {
    if (placements[id]) return;
    selectedExhibit = id;
    const exhibit = exhibits.find((item) => item.id === id);
    render();
    const description = document.getElementById('museum-description');
    if (description) {
      description.textContent = exhibit.zone === roomIndex + 1
        ? `${exhibit.title}: ${exhibit.text} Der gelb markierte Platz gehört zu diesem Exponat.`
        : `${exhibit.title}: ${exhibit.text} Dieses Exponat gehört in Raum ${exhibit.zone}: ${zoneName(exhibit.zone)}.`;
    }
  }

  function placeExhibit(id, placedZone) {
    if (!id || placements[id]) return;
    const exhibit = exhibits.find((item) => item.id === id);
    if (!exhibit) return;

    const correct = exhibit.zone === roomIndex + 1 && exhibit.zone === placedZone;
    placements[id] = { ...exhibit, placedZone };
    selectedExhibit = null;

    const description = document.getElementById('museum-description');
    render();
    const newDescription = document.getElementById('museum-description');
    if (newDescription) newDescription.textContent = correct
      ? `Richtig: ${exhibit.title}. ${exhibit.text}`
      : `Prüfen: ${exhibit.title} passt nicht in diesen Platz. Das Exponat bleibt zunächst im Raum sichtbar.`;

    const exhibitElement = canvas.querySelector(`.museum-exhibit[data-zone="${placedZone}"][data-room="${roomIndex + 1}"]`);
    exhibitElement?.classList.add(correct ? 'correct' : 'wrong');
  }

  function hireStaff() {
    if (museumStats.budget < 500) {
      setMuseumDescription('Nicht genug Budget für neues Personal. Personal kostet 500 €.');
      return;
    }
    museumStats.budget -= 500;
    museumStats.staff++;
    museumStats.reputation = Math.min(100, museumStats.reputation + 3);
    setMuseumDescription(`Personal eingestellt. Es arbeiten jetzt ${museumStats.staff} Personen im Museum.`);
    render();
  }

  function cleanMuseum() {
    if (museumStats.budget < 100) {
      setMuseumDescription('Die Reinigung kostet 100 €. Das Budget reicht nicht aus.');
      return;
    }
    museumStats.budget -= 100;
    museumStats.cleanliness = 100;
    museumStats.reputation = Math.min(100, museumStats.reputation + 2);
    setMuseumDescription('Das Museum wurde gereinigt. Sauberkeit ist wieder 100 %.');
    render();
  }

  function openDay() {
    museumStats.day++;
    museumStats.cleanliness = Math.max(55, museumStats.cleanliness - (12 - museumStats.staff * 2));
    const baseVisitors = 18 + museumStats.reputation / 3 + placedCount() * 2;
    const visitors = Math.max(8, Math.round(baseVisitors * (museumStats.cleanliness / 100)));
    museumStats.visitors += visitors;
    museumStats.budget += visitors * 12;

    const events = [
      'Eine Schulklasse besucht das Museum und bleibt besonders lange bei der Widerstandsausstellung.',
      'Die Klimaanlage wird lauter als geplant. Der Bereich braucht eine kleine Wartung.',
      'Ein Besucher spendet für die weitere historische Recherche.',
      'Die Zeitung berichtet über die neue Erinnerungsausstellung.'
    ];
    const eventText = events[(museumStats.day - 1) % events.length];
    museumStats.reputation = Math.max(0, Math.min(100, museumStats.reputation + (museumStats.cleanliness >= 80 ? 4 : -3)));
    setMuseumDescription(`Tag ${museumStats.day - 1} eröffnet: ${visitors} Besucher, Einnahmen ${visitors * 12} €. ${eventText}`);
    render();
  }

  function setMuseumDescription(text) {
    const description = document.getElementById('museum-description');
    if (description) description.textContent = text;
  }

  function checkRoom() {
    const roomExhibits = exhibits.filter((exhibit) => exhibit.zone - 1 === roomIndex);
    const correct = roomExhibits.filter((exhibit) => placements[exhibit.id]?.placedZone === exhibit.zone).length;
    const description = document.getElementById('museum-description');
    if (description) description.textContent = `${correct} von ${roomExhibits.length} Exponaten passen in diesen Raum.`;
  }

  function resetCurrentRoom() {
    Object.keys(placements).forEach((id) => {
      if (exhibits.find((exhibit) => exhibit.id === id)?.zone - 1 === roomIndex) delete placements[id];
    });
    selectedExhibit = null;
    render();
  }

  function finishMuseum() {
    const count = placedCount();
    if (count === exhibits.length) {
      const incorrect = exhibits.filter((exhibit) => placements[exhibit.id]?.placedZone !== exhibit.zone).length;
      if (incorrect === 0) {
        setOverlay('Museum eröffnet', 'Alle Exponate stehen in der richtigen Wand. Das Erinnerungs-Museum ist vollständig aufgebaut.', 'Noch einmal aufbauen');
        return;
      }
    }
    setOverlay('Museum noch nicht fertig', `${count} von ${exhibits.length} Exponaten sind platziert. Prüfe die Räume und ordne die Objekte der richtigen Station zu.`, 'Weiterbauen');
  }

  resetMuseum();
  setOverlay('Erinnerungs-Museum', 'Baue eine Ausstellung über Hannie Schafts Leben auf. Wähle Exponate und setze sie in die passende Museumswand.', 'Museum öffnen');

  startButton.addEventListener('click', () => {
    overlay.hidden = true;
    render();
  });

  document.getElementById('mission-restart').addEventListener('click', () => {
    resetMuseum();
    overlay.hidden = true;
    render();
  });
})();
