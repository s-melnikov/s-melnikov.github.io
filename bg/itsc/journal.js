const STORAGE_KEY = 'itsc.journal.v1';
const attributes = [
  'Speed', 'Accuracy', 'Stealth', 'Detection',
  'Power', 'Rations', 'Weapon Damage', 'Bullets',
];

/** @typedef {Record<string, string>} Row */
/** @typedef {'items' | 'enemies'} Ledger */

/** @returns {Row} */
function blankRow() {
  return {};
}

function newGame() {
  return {
    stats: blankRow(),
    healthHistory: /** @type {string[]} */ ([]),
    notes: '',
    items: Array.from({ length: 8 }, blankRow),
    enemies: Array.from({ length: 13 }, blankRow),
  };
}

const saveState = document.querySelector('.save-state');
let unreadable = false;

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      if (data?.stats && Array.isArray(data.healthHistory) &&
          Array.isArray(data.items) && Array.isArray(data.enemies)) {
        saveState.textContent = 'Saved locally';
        return data;
      }
      throw new Error('Unrecognized journal');
    }
    saveState.textContent = 'Autosave on';
  } catch {
    unreadable = true;
    saveState.textContent = 'Cannot load journal. Saving paused.';
    saveState.classList.add('error');
  }
  return newGame();
}

/** @type {ReturnType<typeof newGame>} */
let game = load();

function save() {
  if (unreadable) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    saveState.textContent = 'Saved locally';
    saveState.classList.remove('error');
  } catch {
    saveState.textContent = 'Not saved. Check browser storage.';
    saveState.classList.add('error');
  }
}

function showSheet() {
  const links = Array.from(document.querySelectorAll('nav a'));
  const current = links.find(link => link.getAttribute('href') === location.hash) || links[0];
  for (const link of links) {
    const active = link === current;
    const id = link.getAttribute('href').slice(1);
    document.getElementById('sheet-' + id).hidden = !active;
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const title = current.textContent.trim().replace(/s$/, '') + ' Sheet';
  document.querySelector('.sheet-heading h2').textContent = title;
}

const dialog = document.querySelector('dialog');

/**
 * @param {string} question
 * @param {string} message
 * @param {string} action
 * @param {() => void} confirmAction
 */
function ask(question, message, action, confirmAction) {
  dialog.querySelector('h2').textContent = question;
  dialog.querySelector('p').textContent = message;
  dialog.querySelector('.confirm').textContent = action;
  dialog.returnValue = '';
  dialog.onclose = () => {
    if (dialog.returnValue === 'confirm') confirmAction();
  };
  dialog.showModal();
}

/** @param {string} name */
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#' + name);
  svg.append(use);
  return svg;
}

/** @param {string} label @param {string} text */
function button(label, text) {
  const control = document.createElement('button');
  control.type = 'button';
  control.setAttribute('aria-label', label);
  control.textContent = text;
  return control;
}

/** @param {Row} record @param {string} key @param {string} label */
function field(record, key, label, type = 'number') {
  const input = document.createElement('input');
  input.type = type;
  input.setAttribute('aria-label', label);
  input.autocomplete = 'off';
  input.value = record[key] ?? '';
  if (type === 'number') {
    input.inputMode = key === 'Weight Points' ? 'decimal' : 'numeric';
    input.step = 'any';
  }
  // Save every keystroke, but keep a single undo point for each typed health value.
  const trackHealth = record === game.stats && key === 'Health';
  let editingHealth = false;
  input.addEventListener('change', () => { editingHealth = false; });
  input.addEventListener('input', () => {
    if (trackHealth && !editingHealth) {
      game.healthHistory.push(record[key] ?? '');
      editingHealth = true;
    }
    record[key] = input.value;
    if (trackHealth) {
      if (game.healthHistory.at(-1) === input.value) {
        game.healthHistory.pop();
        editingHealth = false;
      }
      renderHistory();
    }
    if (key === 'Weight Points') updateWeight();
    save();
  });
  return input;
}

/** @param {Row} record @param {string} key */
function counter(record, key, label = key) {
  const group = document.createElement('div');
  group.className = 'counter';
  const input = field(record, key, label);
  const minus = button('Decrease ' + label, '−');
  const plus = button('Increase ' + label, '+');
  input.placeholder = '–';
  group.append(minus, input, plus);

  /** @param {number} amount */
  function step(amount) {
    input.value = String(Number(input.value) + amount);
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  }
  minus.onclick = () => step(-1);
  plus.onclick = () => step(1);
  return group;
}

/** @param {Element} container @param {string} key @param {string} [symbol] @param {number} [hint] */
function renderStat(container, key, symbol, hint) {
  const name = document.createElement('label');
  const control = counter(game.stats, key);
  const input = control.querySelector('input');
  input.id = 'stat-' + key.replace(' ', '-');
  name.htmlFor = input.id;
  if (symbol) name.append(icon(symbol));
  name.append(hint === undefined ? key : key + ' (' + hint + ')');
  container.querySelector('label')?.remove();
  container.querySelector('.counter')?.remove();
  container.prepend(name);
  container.append(control);
}

const historyPanel = document.getElementById('history');
const historyToggle = document.querySelector('.history-toggle');
const undo = /** @type {HTMLButtonElement} */ (document.getElementById('undo'));

function renderHistory() {
  const values = [...game.healthHistory, game.stats.Health ?? ''];
  const list = historyPanel.querySelector('ol');
  list.replaceChildren();
  if (values[0] === '') values.shift();
  for (const value of values) {
    const item = document.createElement('li');
    item.textContent = value || '–';
    list.append(item);
  }
  if (!values.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No health changes yet.';
    list.append(empty);
  }
  document.querySelector('.trail').textContent = values.length > 1
    ? values.slice(-4).map(value => value || '–').join(' → ') : '';
  undo.disabled = !game.healthHistory.length;
}

historyToggle.addEventListener('click', () => {
  historyPanel.hidden = !historyPanel.hidden;
  historyToggle.setAttribute('aria-expanded', String(!historyPanel.hidden));
});

undo.onclick = () => {
  game.stats.Health = game.healthHistory.pop() ?? '';
  renderStat(document.getElementById('health'), 'Health', 'heart', 15);
  renderHistory();
  save();
};

function updateWeight() {
  const total = game.items.reduce((sum, item) => sum + Number(item['Weight Points'] || 0), 0);
  document.querySelector('.weight-total output').textContent = String(Number(total.toFixed(8)));
}

/** @param {Ledger} key */
function renderRows(key) {
  const ledger = document.querySelector('.' + key);
  const entries = ledger.querySelector('.entries');
  const isItem = key === 'items';
  const noun = isItem ? 'item' : 'enemy';
  const columns = Array.from(ledger.querySelectorAll('.headings span'), span => span.textContent);
  entries.replaceChildren();
  game[key].forEach((row, index) => {
    const line = document.createElement('div');
    line.className = 'row';
    columns.forEach((column, i) => {
      const cell = document.createElement('div');
      cell.className = 'cell';
      const heading = document.createElement('span');
      heading.textContent = column;
      const label = column + ', row ' + (index + 1);
      const control = column === 'Health'
        ? counter(row, column, label)
        : field(row, column, label, i === 0 ? 'text' : 'number');
      cell.append(heading, control);
      line.append(cell);
    });

    const remove = button('Remove ' + noun + ' ' + (index + 1), '');
    remove.className = 'remove';
    remove.append(icon('trash'));
    function removeRow() {
      game[key].splice(index, 1);
      if (!game[key].length) game[key].push(blankRow());
      renderRows(key);
      if (isItem) updateWeight();
      save();
    }
    remove.onclick = () => {
      if (Object.values(row).some(Boolean)) {
        ask('Remove ' + noun + '?', 'This will delete the entry in row ' + (index + 1) + '.', 'Remove', removeRow);
      } else {
        removeRow();
      }
    };
    line.append(remove);
    entries.append(line);
  });
}

/** @type {Ledger[]} */
const ledgers = ['items', 'enemies'];
for (const key of ledgers) {
  const ledger = document.querySelector('.' + key);
  ledger.nextElementSibling.addEventListener('click', () => {
    game[key].push(blankRow());
    renderRows(key);
    ledger.querySelector('.entries .row:last-child').querySelector('input').focus();
    save();
  });
}

const notes = document.querySelector('textarea');
notes.oninput = () => {
  game.notes = notes.value;
  save();
};

function render() {
  renderStat(document.getElementById('health'), 'Health', 'heart', 15);
  renderStat(document.getElementById('conspicuousness'), 'Conspicuousness', 'eye', 4);
  const stats = document.querySelector('.stats');
  stats.replaceChildren();
  for (const key of attributes) {
    const cell = document.createElement('div');
    renderStat(cell, key);
    stats.append(cell);
  }
  renderHistory();
  notes.value = game.notes;
  ledgers.forEach(renderRows);
  updateWeight();
  showSheet();
}

document.querySelector('.reset').addEventListener('click', () => {
  ask('Start a new game?', 'All three sheets, including your notes and health history, will be cleared on this device.', 'Clear all sheets', () => {
    game = newGame();
    unreadable = false;
    historyPanel.hidden = true;
    historyToggle.setAttribute('aria-expanded', 'false');
    location.hash = 'investigation';
    render();
    save();
    window.scrollTo(0, 0);
  });
});

window.addEventListener('hashchange', showSheet);
render();
