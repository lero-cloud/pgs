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

  canvas.innerHTML = '';

  const style = document.createElement('style');
  style.textContent = `
    .adventure-game { position: relative; width: 100%; height: 100%; margin: auto; display: grid; grid-template-columns: 1.55fr .75fr; background: #d4d8c3; color: #26352f; overflow: hidden; }
    .adventure-scene { position: relative; min-width: 0; border-right: 3px solid #26352f; overflow: hidden; background: linear-gradient(180deg, #6d8190 0 58%, #4f5a50 58% 100%); }
    .adventure-sky { position: absolute; inset: 0 0 42%; background: linear-gradient(180deg, #9aaeb4, #bdc7bb); }
    .adventure-houses { position: absolute; left: 7%; right: 7%; bottom: 42%; height: 29%; display: flex; align-items: flex-end; gap: 3%; }
    .adventure-house { flex: 1; height: 82%; background: #8b7565; border: 4px solid #26352f; position: relative; box-shadow: 8px 8px 0 rgba(38,53,47,.18); }
    .adventure-house:nth-child(2) { height: 100%; background: #657565; }
    .adventure-house:nth-child(3) { height: 72%; background: #7a6658; }
    .adventure-house:before { content: ''; position: absolute; left: -9%; top: -34%; width: 118%; height: 38%; background: #4c3b31; clip-path: polygon(50% 0,100% 100%,0 100%); }
    .adventure-window { position: absolute; width: 24%; height: 26%; left: 38%; top: 38%; background: #d8c27a; border: 3px solid #26352f; }
    .adventure-ground { position: absolute; left: 0; right: 0; bottom: 0; height: 42%; background: #6f7964; border-top: 5px solid #26352f; }
    .adventure-lamp { position: absolute; left: 52%; bottom: 20%; width: 8px; height: 34%; background: #26352f; }
    .adventure-lamp:before { content: ''; position: absolute; left: -10px; top: -18px; width: 28px; height: 24px; border: 4px solid #26352f; background: #d8c27a; border-radius: 50% 50% 35% 35%; }
    .adventure-hannie { position: absolute; left: 46%; bottom: 15%; width: 54px; height: 74px; z-index: 4; }
    .adventure-hannie:before { content: ''; position: absolute; width: 38px; height: 38px; left: 8px; top: 0; border-radius: 50%; background: #b44c43; border: 4px solid #26352f; box-shadow: inset 8px 0 #b44c43; }
    .adventure-hannie:after { content: ''; position: absolute; width: 42px; height: 36px; left: 6px; bottom: 0; background: #e5ded0; border: 4px solid #26352f; }
    .adventure-npc { position: absolute; z-index: 3; bottom: 17%; width: 42px; height: 62px; background: #657465; border: 3px solid #26352f; border-radius: 18px 18px 4px 4px; }
    .adventure-npc:before { content: ''; position: absolute; width: 30px; height: 28px; left: 3px; top: -20px; border-radius: 50%; background: #d7c0a1; border: 3px solid #26352f; }
    .adventure-location { position: absolute; left: 14px; top: 12px; z-index: 5; background: #f1ead8; border: 3px solid #26352f; padding: 6px 9px; font: 700 12px Georgia, serif; }
    .adventure-look { position: absolute; z-index: 6; border: 0; background: #f1ead8; color: #963b3b; border: 2px solid #963b3b; padding: 5px 7px; font-weight: 700; cursor: pointer; }
    .adventure-look:hover { background: #fff7dc; }
    .adventure-panel { min-width: 0; height: 100%; max-height: 100%; background: #eee7d2; display: grid; grid-template-rows: 38% 42% 20%; overflow: hidden; }
    .adventure-log { height: 100%; min-height: 0; max-height: none; padding: 12px; overflow-y: auto; font: 14px/1.35 Georgia, serif; border-bottom: 2px solid #26352f; }
    .adventure-log p { margin: 0 0 8px; }
    .adventure-log strong { color: #963b3b; }
    .adventure-actions { height: 100%; min-height: 0; max-height: none; padding: 8px; display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); grid-auto-rows: 54px; align-content: start; gap: 6px; overflow-y: auto; }
    .adventure-actions button, .adventure-nav button, .adventure-inventory button { border: 2px solid #26352f; background: #f7f1df; color: #26352f; border-radius: 3px; padding: 7px 5px; font: 700 11px Georgia, serif; cursor: pointer; }
    .adventure-actions button:hover, .adventure-nav button:hover, .adventure-inventory button:hover { background: #f0c974; }
    .adventure-inventory { height: 100%; max-height: none; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 5px; align-items: center; padding: 7px; border-top: 2px solid #26352f; overflow-y: auto; }
    .adventure-inventory strong { width: 100%; font-size: 11px; }
    .adventure-nav { position: absolute; z-index: 8; right: 8px; bottom: 8px; display: flex; gap: 5px; }
    .adventure-nav button { background: #26352f; color: #f7f1df; }
    @media (max-width: 700px) { .adventure-game { width: 100%; height: 100%; max-height: 576px; grid-template-columns: 58% 42%; } .adventure-scene { border-right: 3px solid #26352f; } .adventure-hannie { transform: scale(.72); transform-origin: bottom center; } .adventure-panel { height: 100%; grid-template-rows: 38% 42% 20%; } .adventure-log { height: auto; min-height: 0; max-height: none; padding: 7px; font-size: 11px; } .adventure-actions { height: auto; min-height: 0; max-height: none; grid-template-columns: repeat(2,minmax(0,1fr)); grid-auto-rows: 38px; } .adventure-actions button { padding: 4px 3px; font-size: 9px; } .adventure-inventory { height: auto; max-height: none; } }
  `;
  document.head.appendChild(style);

  const locations = {
    achterhuis: {
      name: 'Versteck achter de Brugstraat',
      text: 'Hannie steht in dem engen Versteck. Die Druckmaschine ist kalt, aber der erste Stapel Flugblätter liegt bereit.',
      exits: ['drukkerij', 'gracht'],
      objects: ['Flugblätter', 'Dunkler Mantel'],
      npc: null
    },
    drukkerij: {
      name: 'Geheime Druckerei',
      text: 'In der Druckerei riecht es nach Farbe und Papier. Der Drucker deutet nervös auf die offenen Türen.',
      exits: ['achterhuis', 'gracht'],
      objects: ['Fahrrad', 'Persoonsbewijs'],
      npc: 'Drucker Willem'
    },
    gracht: {
      name: 'Gracht mit Brücke',
      text: 'Regen zieht über die Gracht. Eine Passantin beobachtet die Straße. Zwei Stationen liegen in Richtung Norden.',
      exits: ['achterhuis', 'drukkerij', 'marktplaats', 'controle'],
      objects: ['Fahrradklingel'],
      npc: 'Passantin'
    },
    marktplaats: {
      name: 'Markt an der Grote Houtstraat',
      text: 'Leere Marktstände stehen dicht gedrängt. Die erste Flugblatt-Station wartet hinter dem Gemüsekarren.',
      exits: ['gracht', 'station', 'controle'],
      objects: ['Leerer Brotkorb'],
      npc: 'Marktfrau'
    },
    station: {
      name: 'Bahnhofsbahnsteig',
      text: 'Züge stehen im Nebel. Ein Schaffner bewacht den Bahnsteig und hält Ausschau nach verdächtigen Reisenden.',
      exits: ['marktplaats', 'gracht', 'controle'],
      objects: ['Bahnkarte'],
      npc: 'Schaffner'
    },
    controle: {
      name: 'Kontrollpunkt',
      text: 'Der Ausgang ist am Ende der Straße. Deutsche Kontrolleure prüfen jeden Ausweis. Ohne die richtige Tarnung kommt Hannie nicht vorbei.',
      exits: ['gracht', 'marktplaats', 'station'],
      objects: [],
      npc: 'Kontrolleur'
    }
  };

  const stations = {
    achterhuis: false,
    marktplaats: false,
    station: false
  };

  let state = null;

  function reset() {
    state = {
      location: 'achterhuis',
      inventory: ['Flugblätter'],
      delivered: { achterhuis: false, marktplaats: false, station: false },
      talkHint: false,
      disguise: false,
      won: false,
      lost: false,
      log: []
    };
    log('Hannie steht in ihrem Versteck. Draußen beginnt die Patrouille ihre Runde.');
    log('<strong>Aufgabe:</strong> Verteile Flugblätter an <strong>A</strong> (Versteck), <strong>B</strong> (Marktplaats) und <strong>C</strong> (Bahnhof), ohne den Kontrollpunkt zu früh zu betreten.');
  }

  function log(text) {
    state.log.push(text);
    if (state.log.length > 12) state.log.shift();
  }

  function render() {
    const location = locations[state.location];
    const npc = location.npc ? `<div class="adventure-npc" style="left:${location.npc === 'Kontrolleur' ? '68%' : '24%'}" title="${location.npc}"></div>` : '';
    const objects = location.objects.map((item) => `<button class="adventure-look" style="left:${20 + location.objects.indexOf(item) * 26}%;bottom:30%" data-action="nehmen" data-item="${item}">${item}</button>`).join('');

    const exits = location.exits.map((exit) => {
      return `<button data-action="gehen" data-location="${exit}" title="Nach ${locations[exit].name}">${exit === 'achterhuis' ? 'Versteck' : exit === 'drukkerij' ? 'Druckerei' : exit === 'gracht' ? 'Gracht' : exit === 'marktplaats' ? 'Marktplaats' : exit === 'station' ? 'Bahnhof' : 'Kontrolle'}</button>`;
    }).join('');

    const inventory = state.inventory.length
      ? state.inventory.map((item) => `<button data-action="untersuchen" data-item="${item}">${item}</button>`).join('')
      : '<span>Leer</span>';

    canvas.innerHTML = `
      <div class="adventure-game">
        <div class="adventure-scene">
          <div class="adventure-sky"></div>
          <div class="adventure-houses"><div class="adventure-house"><div class="adventure-window"></div></div><div class="adventure-house"><div class="adventure-window"></div></div><div class="adventure-house"><div class="adventure-window"></div></div></div>
          <div class="adventure-ground"></div><div class="adventure-lamp"></div>${npc}<div class="adventure-hannie"></div>
          <div class="adventure-location">${location.name}</div>${objects}
          <div class="adventure-nav">${exits}</div>
        </div>
        <div class="adventure-panel">
          <div class="adventure-log">${state.log.map((line) => `<p>${line}</p>`).join('')}</div>
          <div class="adventure-actions">
            <button data-action="umschauen">Umsehen</button>
            <button data-action="sprechen">Sprechen</button>
            <button data-action="verteilen">Flugblatt verteilen</button>
            <button data-action="ausweis">Ausweis prüfen</button>
            <button data-action="mantel">Mantel nutzen</button>
            <button data-action="fahrrad">Fahrrad nutzen</button>
          </div>
          <div class="adventure-inventory"><strong>Inventar</strong>${inventory}</div>
        </div>
      </div>`;

    const completed = Object.values(state.delivered).filter(Boolean).length;
    progress.textContent = `Stationen: ${completed} / 3 · Widerstandstage 1944`;
    message.textContent = completed === 3 ? 'Alle Flugblätter verteilt – zum Kontrollpunkt.' : 'Suche die nächste Station';

    canvas.querySelectorAll('[data-action]').forEach((button) => {
      button.addEventListener('click', () => handleAction(button.dataset.action, button.dataset));
    });
  }

  function handleAction(action, data) {
    if (state.won || state.lost) return;
    const location = locations[state.location];

    if (action === 'gehen') {
      if (data.location === 'controle') {
        const completed = Object.values(state.delivered).filter(Boolean).length;
        if (completed < 3) {
          log('Der Kontrolleur hält Hannie zurück: „Zeigen Sie erst Ihre Schritte. Drei Flugblätter müssen verteilt werden.“');
          render();
          return;
        }
        if (!state.disguise) {
          log('Der Kontrolleur verlangt einen vollständigen Ausweis. „Ohne Personalausweis darf niemand passieren.“');
          render();
          return;
        }
        state.won = true;
        log('<strong>Erfolg:</strong> Der Kontrollpunkt wird passiert. Hannie erreicht die sichere Straße außerhalb von Haarlem.');
        overlayTitle.textContent = 'Entkommen';
        overlayText.textContent = 'Alle drei Flugblattstationen wurden erreicht. Die Mission ist erfolgreich beendet.';
        startButton.textContent = 'Noch einmal spielen';
        overlay.hidden = false;
        render();
        return;
      }
      state.location = data.location;
      log(`Hannie geht nach: <strong>${locations[data.location].name}</strong>.`);
      if (state.location === 'controle') log('Ein Scheinwerfer tastet langsam die Straße ab.');
    }

    if (action === 'umschauen') {
      log(location.text);
      if (location.npc) log(`In der Nähe steht <strong>${location.npc}</strong>.`);
      if (location.objects.length) log(`Zu sehen: ${location.objects.join(', ')}.`);
    }

    if (action === 'sprechen') {
      if (!location.npc) log('Niemand antwortet. Nur das entfernte Rollen eines Autos ist zu hören.');
      else if (location.npc === 'Drucker Willem') {
        log('Willem: „Die Stationen sind am Markt, am Bahnhof und hier im Versteck. Wenn du den Kontrolleur passieren willst, brauchst du einen vollständigen Ausweis.“');
        state.talkHint = true;
      } else if (location.npc === 'Marktfrau') {
        log('Die Marktfrau: „Die Patrouille dreht gleich um. Warte hinter dem Brotkarren oder nutze das Fahrrad.“');
      } else if (location.npc === 'Schaffner') {
        log('Der Schaffner: „Die Bahnkarte führt dich nicht zum Ausgang. Sie hilft nur bei der Tarnung.“');
      } else if (location.npc === 'Kontrolleur') {
        log('Der Kontrolleur: „Personalausweis und Name. Ohne nichts gehen Sie nicht weiter.“');
      } else {
        log('Die Passantin: „An der Gracht sind Flugblätter verteilt worden. Gehen Sie nicht direkt zur Kontrolle.“');
      }
    }

    if (action === 'nehmen') {
      const item = data.item;
      if (location.objects.includes(item) && !state.inventory.includes(item)) {
        location.objects = location.objects.filter((object) => object !== item);
        state.inventory.push(item);
        log(`Hannie nimmt: <strong>${item}</strong>.`);
      }
    }

    if (action === 'untersuchen') {
      const item = data.item;
      const descriptions = {
        Flugblätter: 'Illegale Flugblätter. Sie werden automatisch abgegeben, sobald Hannie an einer Station steht.',
        'Dunkler Mantel': 'Ein Mantel, der Hannie vorübergehend weniger auffällig macht.',
        Fahrrad: 'Ein Fahrrad für eine schnelle, aber hörbare Flucht.',
        Persoonsbewijs: 'Ein unvollständiger niederländischer Personalausweis.',
        Bahnkarke: 'Eine Bahnkarte von Haarlem nach Amsterdam.',
        Fahrradklingel: 'Eine Klingel, unnötig laut – besser nicht benutzen.',
        'Leerer Brotkorb': 'Ein einfacher Korb, nicht direkt hilfreich.',
        Bahnkarte: 'Eine alte Fahrkarte, die die wahre Identität nicht ersetzen kann.'
      };
      log(`<strong>${item}:</strong> ${descriptions[item] || 'Ein Gegenstand aus der Umgebung.'}`);
    }

    if (action === 'verteilen') {
      const stationKeys = { achterhuis: 'A', marktplaats: 'B', station: 'C' };
      const station = stationKeys[state.location];
      if (!station) {
        log('Hier gibt es keine Flugblattstation. Suche A im Versteck, B am Markt und C am Bahnhof.');
      } else if (!state.inventory.includes('Flugblätter')) {
        log('Hannie hat keine Flugblätter mehr.');
      } else {
        if (!state.delivered[state.location]) {
          state.delivered[state.location] = true;
          log(`<strong>Station ${station}:</strong> Flugblatt automatisch verteilt.`);
        } else {
          log(`Station ${station} wurde bereits versorgt.`);
        }
      }
    }

    if (action === 'ausweis') {
      const hasDocument = state.inventory.includes('Persoonsbewijs') || state.inventory.includes('Bahnkarte');
      if (state.location === 'drukkerij' && state.inventory.includes('Persoonsbewijs')) {
        state.inventory = state.inventory.filter((item) => item !== 'Persoonsbewijs');
        state.inventory.push('Vollständiger Personalausweis');
        log('Der Drucker ergänzt den Personalausweis mit einem falschen Eintrag. Nun ist Hannie passierbar, aber die Situation bleibt gefährlich.');
        state.disguise = true;
      } else if (hasDocument && state.location === 'controle') {
        state.disguise = true;
        log('Der unvollständige Ausweis wird geprüft. Ohne Druckerei-Werkzeug ist das kein vollständiger Schutz.');
      } else {
        log('Ein Ausweis allein reicht nicht. Hannie braucht den Drucker in der Geheimdruckerei.');
      }
    }

    if (action === 'mantel') {
      if (state.inventory.includes('Dunkler Mantel')) {
        log('Hannie zieht den dunklen Mantel über. Für einen kurzen Moment fällt sie weniger auf.');
      } else {
        log('Ein dunkler Mantel befindet sich nicht im Inventar.');
      }
    }

    if (action === 'fahrrad') {
      if (state.inventory.includes('Fahrrad')) {
        log('Hannie schiebt das Fahrrad zunächst. Als Fluchtmittel ist es schneller, aber auch lauter.');
      } else {
        log('Hier steht kein Fahrrad. Suche die Geheimdruckerei.');
      }
    }

    render();
  }

  function setOverlay(title, text, label) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startButton.textContent = label;
    overlay.hidden = false;
  }

  reset();
  overlay.hidden = false;
  setOverlay('Hannie Schaft – Textabenteuer', 'Verteile drei Flugblätter an A, B und C, erhalte einen vollständigen Ausweis und erreiche den Kontrollpunkt.', 'Abenteuer starten');

  startButton.addEventListener('click', () => {
    reset();
    overlay.hidden = true;
    render();
    stage.focus({ preventScroll: true });
  });

  document.getElementById('mission-restart').addEventListener('click', () => {
    reset();
    overlay.hidden = true;
    render();
  });

  view?.addEventListener('focus', () => render(), { once: true });
})();
