import './style.css';
const { isValid, generate, val, col } = require('./puzzle');

const $ = id => document.getElementById(id);
const store = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
let { level = 'facile', number = 1 } = store.get('current') || {};
const done = store.get('done') || {};
const PAGE = 100;
let tab, page;
let puzzle, state, history, selected = new Set(), note = '';

// Chaque tuile a un identifiant unique pour distinguer les doublons.
let pending;
function load() {
  // Les niveaux élevés prennent quelques secondes : afficher le message avant de calculer.
  clearTimeout(pending);
  $('level').value = level;
  $('num').textContent = `n° ${number}`;
  $('msg').textContent = 'Préparation du puzzle…';
  document.body.classList.add('loading');
  pending = setTimeout(build, 50);
}

function build() {
  document.body.classList.remove('loading');
  puzzle = generate(level, number);
  let id = 0;
  const tile = mine => t => ({ id: id++, t, mine });
  state = { board: puzzle.board.map(s => s.map(tile(false))), rack: puzzle.rack.map(tile(true)) };
  history = []; selected.clear(); note = '';
  store.set('current', { level, number });
  render();
}

const sort = s => s.sort((a, b) => val(a.t) - val(b.t) || col(a.t) - col(b.t));

// target : index d'une combinaison, 'new' ou 'rack'
function move(target) {
  if (!selected.size) return;
  const all = [...state.board.flat(), ...state.rack];
  const moving = all.filter(x => selected.has(x.id));
  if (target === 'rack' && moving.some(x => !x.mine)) {
    note = 'Les tuiles de la table doivent rester sur la table.';
    return render();
  }
  history.push(JSON.stringify(state));
  const keep = s => s.filter(x => !selected.has(x.id));
  const board = state.board.map(keep);
  let rack = keep(state.rack);
  if (target === 'rack') rack = rack.concat(moving);
  else if (target === 'new') board.push(moving);
  else board[target].push(...moving);
  state = { board: board.filter(s => s.length).map(sort), rack };
  selected.clear(); note = '';
  render();
}

function tileButton(x) {
  const b = document.createElement('button');
  b.className = `tile c${col(x.t)}${x.mine ? ' mine' : ''}${selected.has(x.id) ? ' sel' : ''}`;
  b.textContent = val(x.t);
  b.setAttribute('aria-label', `${val(x.t)} ${['rouge', 'bleu', 'orange', 'noir'][col(x.t)]}`);
  b.setAttribute('aria-pressed', selected.has(x.id));
  b.onclick = e => {
    e.stopPropagation();
    selected.has(x.id) ? selected.delete(x.id) : selected.add(x.id);
    render();
  };
  return b;
}

function zone(tiles, target, cls) {
  const d = document.createElement('div');
  d.className = cls;
  d.append(...tiles.map(tileButton));
  d.onclick = () => move(target);
  return d;
}

function render() {
  const board = state.board.map((s, i) => zone(s, i, `set${isValid(s.map(x => x.t)) ? '' : ' bad'}`));
  const fresh = zone([], 'new', 'set new');
  fresh.textContent = '+ nouveau';
  fresh.tabIndex = 0;
  fresh.onkeydown = e => { if (e.key === 'Enter') move('new'); };
  $('board').replaceChildren(...board, fresh);
  $('rack').replaceChildren(...state.rack.map(tileButton));
  $('rack').onclick = () => move('rack');
  const won = !state.rack.length && state.board.every(s => isValid(s.map(x => x.t)));
  if (won) { done[`${level}-${number}`] = true; store.set('done', done); }
  $('level').value = level;
  $('num').textContent = `n° ${number}${done[`${level}-${number}`] ? ' ✓' : ''}`;
  $('prev').disabled = number === 1;
  $('undo').disabled = !history.length;
  $('msg').textContent = won ? 'Résolu, bravo ! Passez au suivant avec ›.'
    : note || 'Posez toutes vos tuiles : touchez-en une ou plusieurs, puis leur destination.';
}

const LABELS = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile', tresDifficile: 'Très difficile', extreme: 'Extrême' };
function button(text, cls, onclick) {
  const b = document.createElement('button');
  b.textContent = text;
  b.className = cls;
  b.onclick = onclick;
  return b;
}
function renderMenu() {
  $('tabs').replaceChildren(...Object.keys(LABELS).map(l =>
    button(LABELS[l], l === tab ? 'on' : '', () => { tab = l; renderMenu(); })));
  $('grid').replaceChildren(...Array.from({ length: PAGE }, (_, i) => {
    const n = page * PAGE + i + 1, ok = done[`${tab}-${n}`];
    const b = button(ok ? `${n} ✓` : n, `${ok ? 'solved' : ''}${tab === level && n === number ? ' current' : ''}`,
      () => { level = tab; number = n; $('menu').close(); load(); });
    b.setAttribute('aria-label', `Puzzle ${n}${ok ? ', réussi' : ''}`);
    return b;
  }));
  const solved = Object.keys(done).filter(k => k.startsWith(`${tab}-`)).length;
  $('count').textContent = `Réussis : ${solved}`;
  $('range').textContent = `${page * PAGE + 1} – ${(page + 1) * PAGE}`;
  $('before').disabled = page === 0;
}
// L'aide doit rester utilisable sur mobile, y compris si <dialog>.showModal()
 // n'est pas disponible dans un navigateur ancien ou embarqué.
const helpDialog = $('help-dialog');
const openHelp = event => {
  event?.preventDefault();
  if (typeof helpDialog.showModal === 'function') {
    if (!helpDialog.open) helpDialog.showModal();
  } else {
    helpDialog.setAttribute('open', '');
    helpDialog.classList.add('help-fallback-open');
  }
};
$('help').addEventListener('click', openHelp);
helpDialog.addEventListener('click', event => {
  if (event.target === helpDialog) {
    if (typeof helpDialog.close === 'function') helpDialog.close();
    else {
      helpDialog.removeAttribute('open');
      helpDialog.classList.remove('help-fallback-open');
    }
  }
});
helpDialog.querySelector('.help-heading button')?.addEventListener('click', event => {
  if (typeof helpDialog.close !== 'function') {
    event.preventDefault();
    helpDialog.removeAttribute('open');
    helpDialog.classList.remove('help-fallback-open');
  }
});
$('open').onclick = () => {
  tab = level;
  page = Math.floor((number - 1) / PAGE);
  renderMenu();
  $('menu').showModal();
  $('grid').querySelector('.current')?.scrollIntoView({ block: 'center' });
};

$('before').onclick = () => { page--; renderMenu(); };
$('after').onclick = () => { page++; renderMenu(); };

const show = s => s.map(t => `${val(t)}${'RBON'[col(t)]}`).join(' ');
$('level').onchange = e => { level = e.target.value; number = 1; load(); };
$('prev').onclick = () => { number--; load(); };
$('next').onclick = () => { number++; load(); };
$('undo').onclick = () => { state = JSON.parse(history.pop()); selected.clear(); note = ''; render(); };
$('reset').onclick = load;
$('hint').onclick = () => {
  const t = puzzle.rack[0];
  note = `Indice : une solution contient ${show(puzzle.solution.find(s => s.includes(t)))}.`;
  render();
};
$('sol').onclick = () => {
  note = `Une solution : ${puzzle.solution.map(show).join(' | ')} (R rouge, B bleu, O orange, N noir)`;
  render();
};
load();
