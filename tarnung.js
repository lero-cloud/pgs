(function () {
  'use strict';

  const missions = [
    { id: 'nachricht', name: 'Eine Nachricht überbringen', goal: 'h3', detail: 'Ein Kontakt wartet am Bahnhof in Haarlem.' },
    { id: 'flugblatt', name: 'Flugblätter weitergeben', goal: 'a1', detail: 'Eine Kontaktperson wartet im Amsterdamer Universitätsviertel.' },
    { id: 'begleitung', name: 'Einen Menschen begleiten', goal: 'a3', detail: 'Ein fiktiver Treffpunkt liegt in Amsterdam.' }
  ];
  const nodes = [
    { id: 'h0', name: 'Wohnhaus', city: 'Haarlem', x: 65, y: 210 },
    { id: 'h1', name: 'Marktplatz', city: 'Haarlem', x: 180, y: 105 },
    { id: 'h2', name: 'Wohnviertel', city: 'Haarlem', x: 180, y: 315 },
    { id: 'h3', name: 'Bahnhof Haarlem', city: 'Haarlem', x: 315, y: 210 },
    { id: 'a0', name: 'Bahnhof Amsterdam', city: 'Amsterdam', x: 475, y: 210 },
    { id: 'a1', name: 'Universitätsviertel', city: 'Amsterdam', x: 605, y: 105 },
    { id: 'a2', name: 'Wohnstraße', city: 'Amsterdam', x: 605, y: 315 },
    { id: 'a3', name: 'Treffpunkt', city: 'Amsterdam', x: 720, y: 210 }
  ];
  const roads = [
    ['h0', 'h1'], ['h0', 'h2'], ['h1', 'h2'], ['h1', 'h3'], ['h2', 'h3'],
    ['h3', 'a0'], ['a0', 'a1'], ['a0', 'a2'], ['a1', 'a2'], ['a1', 'a3'], ['a2', 'a3']
  ];
  const clothes = [
    { name: 'Schlichter Mantel', tags: ['nachricht', 'begleitung'] },
    { name: 'Regenmantel und Schal', tags: ['nachricht', 'flugblatt'] },
    { name: 'Arbeitsjacke', tags: ['flugblatt', 'begleitung'] },
    { name: 'Wollmantel', tags: ['nachricht', 'begleitung'] },
    { name: 'Dunkle Jacke', tags: ['flugblatt'] },
    { name: 'Lange Strickjacke', tags: ['begleitung'] }
  ];
  const covers = [
    { name: 'Studentin', tags: ['nachricht', 'flugblatt'] },
    { name: 'Krankenschwester', tags: ['begleitung'] },
    { name: 'Besucherin auf dem Weg zur Familie', tags: ['nachricht', 'begleitung'] },
    { name: 'Angestellte einer Buchhandlung', tags: ['flugblatt', 'nachricht'] },
    { name: 'Einkäuferin', tags: ['begleitung'] },
    { name: 'Botin einer Werkstatt', tags: ['flugblatt'] }
  ];
  const items = [
    { name: 'Notizbuch', tags: ['nachricht', 'flugblatt'] },
    { name: 'Stadtplan', tags: ['nachricht', 'begleitung'] },
    { name: 'Stofftasche', tags: ['flugblatt', 'begleitung'] },
    { name: 'Buch', tags: ['nachricht', 'flugblatt'] },
    { name: 'Wasserflasche', tags: ['begleitung'] },
    { name: 'Handschuhe', tags: ['nachricht'] },
    { name: 'Zeitung', tags: ['flugblatt'] },
    { name: 'Tuch', tags: ['begleitung'] }
  ];
  const events = [
    { title: 'Razzia in der Nähe', text: 'In einer Seitenstraße wird eine Razzia gemeldet. Die Lage ist unübersichtlich.', choices: ['Einen Moment abwarten', 'Den Weg sofort fortsetzen'] },
    { title: 'Ein Kontrollpunkt', text: 'Am nächsten Abschnitt stehen Menschen an einer Kontrolle an.', choices: ['Die Situation erst beobachten', 'Sofort zur Kontrolle gehen'] },
    { title: 'Eine Frage aus der Nachbarschaft', text: 'Eine Nachbarin spricht die Spielfigur auf ihren Weg an.', choices: ['Ruhig und knapp antworten', 'Hastig weitergehen'] },
    { title: 'Verspäteter Zug', text: 'Eine Verbindung verspätet sich; der Zeitplan gerät durcheinander.', choices: ['Den weiteren Ablauf überdenken', 'Ohne neuen Plan aufbrechen'] },
    { title: 'Plötzlicher Regen', text: 'Starker Regen verändert den Weg durch die Straßen.', choices: ['Unter einem Vordach warten', 'Unvorbereitet weiterlaufen'] },
    { title: 'Eine gesperrte Brücke', text: 'Die direkte Verbindung ist vorübergehend nicht erreichbar.', choices: ['Einen anderen Weg prüfen', 'Die Absperrung ignorieren'] },
    { title: 'Ein verlorener Zettel', text: 'Eine Notiz scheint zu fehlen; niemand weiß, wo sie ist.', choices: ['Den Ablauf erneut durchdenken', 'Die Unsicherheit übergehen'] },
    { title: 'Eine vertauschte Tasche', text: 'Eine Tasche sieht anders aus als erwartet.', choices: ['Erst den Inhalt gedanklich prüfen', 'Die Tasche ungeprüft mitnehmen'] },
    { title: 'Warnsignal', text: 'Ein entferntes Warnsignal unterbricht das Gespräch.', choices: ['Die Umgebung abwarten', 'Sofort weitermachen'] },
    { title: 'Gedränge auf der Straße', text: 'Viele Menschen versammeln sich an einer Kreuzung.', choices: ['Die Lage erst einschätzen', 'Durch die Menge drängen'] },
    { title: 'Geschlossener Durchgang', text: 'Ein geplanter Durchgang ist heute geschlossen.', choices: ['Eine Alternative überlegen', 'Am Hindernis stehen bleiben'] },
    { title: 'Ein unbekanntes Gesicht', text: 'Eine unbekannte Person fragt nach dem Ziel des Weges.', choices: ['Ein Gespräch behutsam beenden', 'Unüberlegt Einzelheiten erzählen'] },
    { title: 'Kontakt verspätet', text: 'Die erwartete Kontaktperson ist nicht zur vereinbarten Zeit da.', choices: ['Kurz warten und die Lage prüfen', 'Ohne Rücksicht auf die Absprache handeln'] },
    { title: 'Geänderter Treffpunkt', text: 'Eine Nachricht deutet auf eine Änderung des Treffpunkts hin.', choices: ['Die Änderung zunächst einordnen', 'Sich sofort festlegen'] },
    { title: 'Ein unerwarteter Bekannter', text: 'Eine bekannte Person begegnet der Spielfigur auf dem Weg.', choices: ['Die Situation kurz einschätzen', 'Unbedacht über den Auftrag sprechen'] }
  ];

  const view = document.getElementById('tactic-view');
  const setup = document.getElementById('tactic-setup');
  const missionSelect = document.getElementById('tactic-mission');
  const content = document.getElementById('tactic-content');
  const mapElement = document.getElementById('tactic-map');
  const mapFallback = document.getElementById('tactic-map-fallback');
  const riskLabel = document.getElementById('tactic-risk-label');
  const riskBar = document.getElementById('tactic-risk');
  const locationLabel = document.getElementById('tactic-location');
  const suppliesLabel = document.getElementById('tactic-supplies');
  const state = { phase: 'setup', mission: missions[0], route: ['h0'], step: 0, risk: 0, inventory: [], eventDeck: [], event: null, result: null, remaining: 30000, deadline: 0, timer: null };
  let graph = null;
  let mapRequested = false;
  let currentClothes = [];
  let currentCovers = [];
  let currentItems = [];

  function shuffle(itemsToShuffle) {
    const result = [...itemsToShuffle];
    for (let index = result.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }
    return result;
  }

  function sampleOptions(options, count, tag) {
    const suitable = shuffle(options.filter((option) => option.tags.includes(tag)))[0];
    return shuffle([suitable, ...shuffle(options.filter((option) => option !== suitable)).slice(0, count - 1)]);
  }

  function make(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function makeButton(text, callback, className) {
    const button = make('button', text, className || 'tactic-choice');
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
  }

  function nodeById(id) {
    return nodes.find((node) => node.id === id);
  }

  function adjacent(id) {
    return roads.filter((road) => road.includes(id)).map((road) => road[0] === id ? road[1] : road[0]);
  }

  function updateStatus() {
    const current = state.phase === 'event' || state.phase === 'feedback' || state.phase === 'result' ? state.route[state.step] : state.route[state.route.length - 1];
    const location = nodeById(current);
    locationLabel.textContent = `Ort: ${location.name} · ${location.city}`;
    riskLabel.textContent = `Spielrisiko: ${state.risk} / 100`;
    riskBar.value = state.risk;
    suppliesLabel.textContent = `Gegenstände: ${state.inventory.length}`;
  }

  function renderRadioOptions(containerId, groupName, options) {
    const container = document.getElementById(containerId);
    container.replaceChildren();
    options.forEach((option, index) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = groupName;
      input.value = String(index);
      input.checked = index === 0;
      input.addEventListener('change', updatePreparationFeedback);
      label.append(input, document.createTextNode(option.name));
      container.append(label);
    });
  }

  function updateItemLimit() {
    const inputs = [...document.querySelectorAll('#tactic-items input')];
    const selected = inputs.filter((input) => input.checked).length;
    inputs.forEach((input) => { input.disabled = selected >= 2 && !input.checked; });
    updatePreparationFeedback();
  }

  function updatePreparationFeedback() {
    const clothingInput = document.querySelector('input[name="tactic-clothing"]:checked');
    const coverInput = document.querySelector('input[name="tactic-identity"]:checked');
    if (!clothingInput || !coverInput) return;
    const selected = [currentClothes[Number(clothingInput.value)], currentCovers[Number(coverInput.value)], ...[...document.querySelectorAll('#tactic-items input:checked')].map((input) => currentItems[Number(input.value)])];
    const matching = selected.filter((option) => option.tags.includes(missionSelect.value)).length;
    const initialRisk = Math.max(12, 45 - matching * 8);
    document.getElementById('tactic-prep-feedback').textContent = `Fiktive Spielregel: ${matching} von ${selected.length} Auswahlen passen zum Auftrag. Anfangsrisiko: ${initialRisk} / 100.`;
    if (state.phase === 'setup') {
      riskLabel.textContent = `Anfangsrisiko: ${initialRisk} / 100`;
      riskBar.value = initialRisk;
      suppliesLabel.textContent = `Gegenstände: ${selected.length - 2}`;
    }
  }

  function randomizeSetup() {
    const tag = missionSelect.value;
    currentClothes = sampleOptions(clothes, 3, tag);
    currentCovers = sampleOptions(covers, 3, tag);
    currentItems = sampleOptions(items, 5, tag);
    renderRadioOptions('tactic-clothes', 'tactic-clothing', currentClothes);
    renderRadioOptions('tactic-cover', 'tactic-identity', currentCovers);
    const container = document.getElementById('tactic-items');
    container.replaceChildren();
    currentItems.forEach((item, index) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = String(index);
      input.addEventListener('change', updateItemLimit);
      label.append(input, document.createTextNode(item.name));
      container.append(label);
    });
    updateItemLimit();
  }

  function updateGraph() {
    if (!graph) return;
    graph.nodes().removeClass('planned current goal available');
    graph.edges().removeClass('planned');
    state.route.forEach((id) => graph.getElementById(id).addClass('planned'));
    state.route.slice(1).forEach((id, index) => {
      const previous = state.route[index];
      graph.edges().filter((edge) => [edge.source().id(), edge.target().id()].includes(id) && [edge.source().id(), edge.target().id()].includes(previous)).addClass('planned');
    });
    const position = state.phase === 'event' || state.phase === 'feedback' || state.phase === 'result' ? state.route[state.step] : state.route[state.route.length - 1];
    graph.getElementById(position).addClass('current');
    graph.getElementById(state.mission.goal).addClass('goal');
    if (state.phase === 'plan' && position !== state.mission.goal) {
      adjacent(position).filter((id) => !state.route.includes(id)).forEach((id) => graph.getElementById(id).addClass('available'));
    }
  }

  function createMap() {
    if (graph || !window.cytoscape) return;
    const graphNodes = nodes.map((node) => ({ data: { id: node.id, label: node.name }, position: { x: node.x, y: node.y } }));
    const graphEdges = roads.map((road, index) => ({ data: { id: `road-${index}`, source: road[0], target: road[1] } }));
    graph = window.cytoscape({
      container: mapElement,
      elements: [...graphNodes, ...graphEdges],
      layout: { name: 'preset', fit: true, padding: 45 },
      minZoom: 0.3,
      maxZoom: 2,
      boxSelectionEnabled: false,
      style: [
        { selector: 'node', style: { 'background-color': '#696a66', 'border-width': 3, 'border-color': '#f5f3ed', width: 23, height: 23, label: 'data(label)', color: '#292a29', 'font-size': 14, 'font-weight': 700, 'text-valign': 'bottom', 'text-margin-y': 8, 'text-background-color': '#eceae4', 'text-background-opacity': 0.9, 'text-background-padding': '3px', 'text-wrap': 'wrap', 'text-max-width': '110px' } },
        { selector: 'edge', style: { width: 4, 'line-color': '#aaa9a1', 'curve-style': 'straight' } },
        { selector: 'edge.planned', style: { 'line-color': '#963b3b', width: 5 } },
        { selector: 'node.planned', style: { 'background-color': '#963b3b' } },
        { selector: 'node.available', style: { 'background-color': '#454644', 'border-color': '#963b3b', 'border-width': 4 } },
        { selector: 'node.goal', style: { 'background-color': '#963b3b', shape: 'diamond', width: 28, height: 28 } },
        { selector: 'node.current', style: { 'background-color': '#292a29', 'border-color': '#963b3b', 'border-width': 5, width: 30, height: 30 } }
      ]
    });
    graph.on('tap', 'node', (event) => addNodeToRoute(event.target.id()));
    mapFallback.hidden = true;
    updateGraph();
  }

  function loadMap() {
    if (graph) {
      graph.resize();
      graph.fit(graph.elements(), 45);
      return;
    }
    if (window.cytoscape) {
      createMap();
      return;
    }
    if (mapRequested) return;
    mapRequested = true;
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/cytoscape@3.30.4/dist/cytoscape.min.js';
    script.onload = () => { if (!view.hidden) createMap(); };
    script.onerror = () => {
      mapRequested = false;
      script.remove();
      mapFallback.textContent = 'Der Stadtplan konnte nicht geladen werden. Die Route lässt sich über die Ortsauswahl darunter planen.';
    };
    document.head.append(script);
  }

  function renderSetup() {
    const restoreFocus = content.contains(document.activeElement);
    state.phase = 'setup';
    state.route = ['h0'];
    state.step = 0;
    state.risk = 0;
    state.inventory = [];
    setup.hidden = false;
    content.replaceChildren();
    content.append(make('h2', 'Auftrag vorbereiten'));
    content.append(make('p', 'Wähle zuerst Auftrag, Kleidung, Legende und bis zu zwei Gegenstände.'));
    updateStatus();
    updateGraph();
    updatePreparationFeedback();
    if (restoreFocus) missionSelect.focus();
  }

  function startPlanning() {
    state.mission = missions.find((mission) => mission.id === missionSelect.value);
    const clothing = currentClothes[Number(document.querySelector('input[name="tactic-clothing"]:checked').value)];
    const cover = currentCovers[Number(document.querySelector('input[name="tactic-identity"]:checked').value)];
    state.inventory = [...document.querySelectorAll('#tactic-items input:checked')].map((input) => currentItems[Number(input.value)]);
    const selected = [clothing, cover, ...state.inventory];
    state.matchCount = selected.filter((item) => item.tags.includes(state.mission.id)).length;
    state.risk = Math.max(12, 45 - state.matchCount * 8);
    state.route = ['h0'];
    state.step = 0;
    state.phase = 'plan';
    setup.hidden = true;
    render();
    focusContentHeading();
  }

  function addNodeToRoute(id) {
    if (state.phase !== 'plan') return;
    const current = state.route[state.route.length - 1];
    if (current === state.mission.goal || state.route.includes(id) || !adjacent(current).includes(id)) return;
    state.route.push(id);
    render();
  }

  function stopClock() {
    if (state.timer !== null) {
      state.remaining = Math.max(0, state.deadline - Date.now());
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function startClock() {
    if (state.timer !== null || state.phase !== 'event' || view.hidden || document.hidden) return;
    state.deadline = Date.now() + state.remaining;
    const tick = () => {
      const remaining = Math.max(0, state.deadline - Date.now());
      const timer = document.getElementById('tactic-timer');
      if (timer) timer.textContent = `Zeit für die Entscheidung: ${Math.ceil(remaining / 1000)} Sekunden`;
      if (remaining <= 0) {
        stopClock();
        resolveEvent(8, 'Die Zeit ist verstrichen. Im Spiel steigt das abstrakte Risiko leicht.', false);
      }
    };
    tick();
    if (state.phase === 'event') state.timer = setInterval(tick, 250);
  }

  function nextEvent() {
    if (state.step >= state.route.length - 1) {
      state.phase = 'result';
      state.result = 'success';
      render();
      return;
    }
    state.step++;
    if (!state.eventDeck.length) state.eventDeck = shuffle(events);
    state.event = state.eventDeck.pop();
    state.eventChoices = shuffle([
      { text: state.event.choices[0], change: -4, explanation: 'Diese fiktive Wahl senkt das Spielrisiko leicht.' },
      { text: state.event.choices[1], change: 12, explanation: 'Diese fiktive Wahl erhöht das Spielrisiko.' }
    ]);
    state.remaining = 30000;
    state.phase = 'event';
    render();
    startClock();
  }

  function resolveEvent(change, explanation, consumeItem) {
    if (state.phase !== 'event') return;
    stopClock();
    if (consumeItem) {
      const itemIndex = state.inventory.indexOf(consumeItem);
      if (itemIndex === -1) return;
      const [item] = state.inventory.splice(itemIndex, 1);
      explanation = `${item.name} eingesetzt. ${explanation}`;
    }
    state.risk = Math.max(0, Math.min(100, state.risk + change));
    state.feedback = explanation;
    if (state.risk >= 100) {
      state.phase = 'result';
      state.result = 'failure';
    } else {
      state.phase = 'feedback';
    }
    render();
  }

  function focusContentHeading() {
    const heading = content.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }

  function render() {
    const restoreFocus = content.contains(document.activeElement);
    content.replaceChildren();
    updateStatus();
    updateGraph();
    if (state.phase === 'plan') {
      content.append(make('h2', 'Route planen'));
      content.append(make('p', `${state.mission.name}: ${state.mission.detail}`));
      content.append(make('p', `Passend zur fiktiven Aufgabe: ${state.matchCount} von ${2 + state.inventory.length} gewählten Ausstattungen. Das bestimmt das anfängliche Spielrisiko.`));
      content.append(make('p', `Bisherige Route: ${state.route.map((id) => nodeById(id).name).join(' → ')}`));
      const current = state.route[state.route.length - 1];
      const options = make('div', '', 'tactic-options');
      if (current !== state.mission.goal) {
        adjacent(current).filter((id) => !state.route.includes(id)).forEach((id) => options.append(makeButton(nodeById(id).name, () => addNodeToRoute(id))));
        content.append(make('h3', 'Nächster Ort'));
        content.append(options);
      } else {
        content.append(make('p', 'Das Ziel ist Teil der Route.'));
      }
      const actions = make('div', '', 'tactic-actions');
      const back = makeButton('Letzten Ort entfernen', () => { state.route.pop(); render(); }, 'tactic-action secondary');
      back.disabled = state.route.length <= 1;
      actions.append(back);
      actions.append(makeButton('Vorbereitung ändern', renderSetup, 'tactic-action secondary'));
      const start = makeButton('Route starten', () => { state.eventDeck = shuffle(events); state.step = 0; nextEvent(); }, 'tactic-action');
      start.disabled = current !== state.mission.goal;
      actions.append(start);
      content.append(actions);
      if (restoreFocus) focusContentHeading();
      return;
    }
    if (state.phase === 'event') {
      const dialog = make('div', '', 'tactic-dialog');
      dialog.append(make('h2', state.event.title));
      dialog.append(make('p', state.event.text));
      const timer = make('p', '', 'tactic-timer');
      timer.id = 'tactic-timer';
      timer.setAttribute('role', 'timer');
      timer.setAttribute('aria-live', 'off');
      dialog.append(timer);
      const options = make('div', '', 'tactic-options');
      state.eventChoices.forEach((choice) => {
        const option = makeButton(choice.text, () => resolveEvent(choice.change, choice.explanation, null));
        option.dataset.impact = String(choice.change);
        options.append(option);
      });
      state.inventory.forEach((item) => options.append(makeButton(`${item.name} einsetzen`, () => resolveEvent(-8, 'Der Gegenstand senkt das Spielrisiko und ist danach verbraucht.', item))));
      dialog.append(options);
      content.append(dialog);
      if (restoreFocus) focusContentHeading();
      return;
    }
    if (state.phase === 'feedback') {
      content.append(make('h2', state.event.title));
      const feedback = make('div', '', 'tactic-feedback');
      feedback.append(make('p', state.feedback));
      feedback.append(make('p', 'Die Begegnung und ihre Folgen sind eine Spielregel, kein belegtes Ereignis.'));
      content.append(feedback);
      const next = makeButton(state.step === state.route.length - 1 ? 'Zum Abschluss' : 'Weiter zum nächsten Ort', nextEvent, 'tactic-action');
      content.append(next);
      if (restoreFocus) focusContentHeading();
      return;
    }
    if (state.phase === 'result') {
      content.append(make('h2', state.result === 'success' ? 'Ziel erreicht' : 'Mission beendet'));
      if (state.feedback) content.append(make('p', state.feedback));
      content.append(make('p', state.result === 'success' ? 'Die fiktive Route ist abgeschlossen. Die tatsächlichen Gefahren im Widerstand lassen sich nicht durch einen Spielwert darstellen.' : 'Das Spielrisiko hat 100 erreicht. Dies ist ein fiktiver Spielausgang und keine Bewertung historischer Entscheidungen.'));
      content.append(make('p', 'Hannie Schaft färbte ihre roten Haare dunkel und nutzte einen anderen Namen. Sie unterstützte verfolgte Menschen und war im niederländischen Widerstand aktiv.'));
      content.append(makeButton('Neue Mission', () => { randomizeSetup(); renderSetup(); }, 'tactic-action'));
      if (restoreFocus) focusContentHeading();
    }
  }

  missions.forEach((mission) => {
    const option = document.createElement('option');
    option.value = mission.id;
    option.textContent = mission.name;
    missionSelect.append(option);
  });
  missionSelect.addEventListener('change', () => { state.mission = missions.find((mission) => mission.id === missionSelect.value); randomizeSetup(); updateGraph(); });
  document.getElementById('tactic-randomize').addEventListener('click', randomizeSetup);
  document.getElementById('tactic-plan').addEventListener('click', startPlanning);
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      if (view.hidden) stopClock();
      else {
        loadMap();
        startClock();
      }
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopClock();
    else if (!view.hidden) startClock();
  });
  randomizeSetup();
  renderSetup();
}());