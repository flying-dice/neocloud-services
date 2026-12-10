import './uikit.js';
import { automatic, autoLabel, detailFacts, detailLine, normalize, state } from './service.js';

const get = (id) => document.getElementById(id);
const filters = [
  { key: 'all', label: 'All Services', icon: 'gear', includes: () => true },
  { key: 'running', label: 'Running', icon: 'play-circle', includes: (row) => ['Running', 'Starting'].includes(state(row)) },
  { key: 'stopped', label: 'Stopped', icon: 'stop-circle', includes: (row) => state(row) === 'Stopped' },
  { key: 'failed', label: 'Failed', icon: 'warning', includes: (row) => state(row) === 'Failed' },
  { key: 'auto', label: 'Start Automatically', icon: 'power', includes: automatic },
];
const serviceNames = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
const rows = new Map();
let accessKey = '';
let inventory = null;
let selection = '';
let filter = filters[0];
let listRequest;
let detailRequest;

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}

function icon(name) {
  const result = element('ui-image-view');
  result.setAttribute('image', name);
  result.setAttribute('aria-hidden', 'true');
  return result;
}

function backLabel() {
  return filter.key === 'auto' ? 'Back' : filter.label;
}

function setFiltersOpen(open, focus = true) {
  const visible = open && !wide.matches;
  get('workspace').dataset.filters = visible ? 'open' : 'closed';
  get('filters-back').setAttribute('aria-expanded', String(visible));
  document.querySelector('.columns').inert = visible;
  if (focus) get(visible ? 'filters-title' : 'filters-back').focus();
}

function showList(focus = true) {
  get('workspace').dataset.screen = 'list';
  if (focus) (rows.get(selection)?.button || get('inventory-title')).focus();
}

for (const option of filters) {
  const button = element('button');
  button.type = 'button';
  button.tabIndex = 0;
  button.dataset.testid = 'filter-' + option.key;
  option.button = button;
  option.count = element('span', '0', 'filter-count');
  button.append(icon(option.icon), element('span', option.label), option.count);
  button.addEventListener('click', () => {
    filter = option;
    if (selection && !inventory?.services.some((record) => record.unit === selection && option.includes(record))) {
      clearSelection();
    }
    renderList();
    setFiltersOpen(false, false);
    if (!wide.matches) showList();
  });
  get('filter-options').append(button);
}

function selectedRow() {
  return inventory?.services.find((record) => record.unit === selection);
}

function glyph(record) {
  const value = state(record);
  const symbol = { Running: 'play-circle', Stopped: 'stop-circle', Failed: 'warning', Unknown: 'warning' };
  const result = element('span', undefined, 'glyph ' + value.toLowerCase());
  result.append(icon(symbol[value] || 'gear'));
  return result;
}

function pill(record) {
  const value = state(record);
  return element('span', value, 'pill ' + value.toLowerCase());
}

function makeRow(unit) {
  const li = element('li');
  const button = element('button');
  button.type = 'button';
  button.tabIndex = 0;
  button.dataset.testid = 'row-' + unit;
  button.addEventListener('click', () => {
    selection = unit;
    get('workspace').dataset.screen = 'detail';
    renderList();
    renderDetail(selectedRow(), 'Asking the service manager…');
    void readDetail();
    if (compact.matches) get('inspector-title').focus();
  });
  li.append(button);
  return { li, button, content: '' };
}

function updateRow(row, record) {
  row.button.setAttribute('aria-current', String(record.unit === selection));
  const content = JSON.stringify(record);
  if (row.content === content) return;
  row.content = content;
  const title = element('span', undefined, 'row-heading');
  title.append(element('strong', record.unit), pill(record));
  const copy = element('span', undefined, 'row-copy');
  copy.append(title);
  if (record.description) copy.append(element('span', record.description, 'description'));
  copy.append(element('small', detailLine(record), 'muted'));
  if (record.ok) {
    const start = element('small', undefined, 'muted');
    start.append(icon('power'), document.createTextNode(' ' + autoLabel(record)));
    copy.append(start);
  }
  row.button.replaceChildren(glyph(record), copy, icon('caret-right'));
}

function renderRows(visible) {
  const list = get('list');
  const units = new Set(visible.map((record) => record.unit));
  for (const [unit, row] of rows) {
    if (units.has(unit)) continue;
    if (document.activeElement === row.button) get('search').focus();
    row.li.remove();
    rows.delete(unit);
  }
  let next = list.firstElementChild;
  for (const record of visible) {
    if (!rows.has(record.unit)) rows.set(record.unit, makeRow(record.unit));
    const row = rows.get(record.unit);
    updateRow(row, record);
    if (row.li === next) next = next.nextElementSibling;
    else list.insertBefore(row.li, next);
  }
}

function queryText() {
  return get('search').value.trim().toLocaleLowerCase();
}

function matches(record, query) {
  return record.unit.toLocaleLowerCase().includes(query) || (record.description || '').toLocaleLowerCase().includes(query);
}

function renderList() {
  const all = inventory?.services || [];
  const query = queryText();
  for (const option of filters) {
    option.button.setAttribute('aria-pressed', String(option === filter));
    option.count.textContent = all.filter(option.includes).length;
  }
  const visible = all.filter((record) => filter.includes(record) && matches(record, query));
  const displayed = visible.slice();
  const selected = selectedRow();
  if (selected && !displayed.includes(selected)) displayed.push(selected);
  displayed.sort((a, b) => serviceNames.compare(a.unit, b.unit));
  renderRows(displayed);

  get('filter-label').textContent = filter.label;
  get('list-back').querySelector('span').textContent = backLabel();
  get('list-back').setAttribute('aria-label', 'Back to ' + filter.label);
  const running = visible.filter(filters[1].includes).length;
  const hasTotal = filter.key === 'all' || filter.key === 'auto';
  get('count').textContent = visible.length === 0 ? 'No services' :
    hasTotal ? running + ' running of ' + visible.length : visible.length + (visible.length === 1 ? ' service' : ' services');
  const failed = all.filter((record) => !record.ok).length;
  get('partial').hidden = failed === 0;
  get('partial').textContent = failed ? failed + (failed === 1 ? ' approved service could' : ' approved services could') + ' not be read.' : '';
  get('empty').hidden = displayed.length !== 0;
  const empty = get('empty');
  if (displayed.length) empty.replaceChildren();
  else if (query) empty.replaceChildren(element('strong', 'No matching services'),
    element('p', 'No service matches “' + get('search').value.trim() + '”.', 'muted'));
  else if (filter.key === 'all') empty.replaceChildren(element('strong', 'No Services'),
    element('p', 'The service manager returned no approved services.', 'muted'));
  else empty.replaceChildren(element('p', {
    running: 'No service is running right now.', stopped: 'No service is stopped right now.',
    failed: 'No service is failed right now.', auto: 'No service is set to start automatically.',
  }[filter.key]));
  const kind = inventory?.manager.kind;
  get('manager').textContent = kind === 'windows-scm' ? 'Windows Service Control Manager' : kind === 'systemd' ? 'systemd service manager' : '';
}

function factsGroup(title, fields) {
  const heading = element('h3', title);
  const group = element('dl', undefined, 'card facts');
  for (const [name, value] of fields) {
    const row = element('div');
    row.append(element('dt', name), element('dd', value));
    group.append(row);
  }
  return [heading, group];
}

function renderDetail(record, message = '') {
  const detail = get('detail');
  const signature = JSON.stringify([selection, record, message]);
  if (detail.dataset.signature === signature) return;
  detail.dataset.signature = signature;
  const notice = element('p', message, 'muted inspector-note');
  notice.dataset.testid = 'detail-status';
  notice.setAttribute('role', 'status');
  if (!record) {
    const box = element('div', undefined, 'card detail-message');
    box.append(element('strong', selection || 'No service selected'), notice);
    if (!message) notice.textContent = 'Select an approved service to see its status and settings.';
    detail.replaceChildren(box);
    return;
  }
  const header = element('header', undefined, 'detail-heading');
  const title = element('div');
  title.append(element('h3', record.unit), element('p', detailLine(record), 'muted'));
  header.append(glyph(record), title, pill(record));
  detail.replaceChildren(header, notice);
  if (record.ok) {
    const { settings, definition } = detailFacts(record);
    detail.append(...factsGroup('Settings', settings), ...factsGroup('Definition', definition));
  }
  if (!message) notice.hidden = true;
}

function clearSelection() {
  detailRequest?.abort();
  selection = '';
  showList(false);
  renderDetail();
}

function setStatus(title = '', message = '', retry = true) {
  get('status-panel').hidden = !title;
  get('status').textContent = title;
  get('status-message').textContent = message;
  get('retry').hidden = !retry;
}

function lock(message = '', focus = true) {
  const overlayOpen = get('workspace').dataset.filters === 'open';
  accessKey = '';
  listRequest?.abort();
  clearSelection();
  inventory = null;
  filter = filters[0];
  get('search').value = '';
  setFiltersOpen(false, false);
  if (overlayOpen) showList(false);
  get('workspace').dataset.locked = 'true';
  get('filter-options').inert = true;
  get('actions').hidden = true;
  get('access-form').hidden = false;
  get('readings').hidden = true;
  get('access-error').textContent = message;
  setStatus();
  renderList();
  if (focus) get('access-key').focus();
}

async function request(path, controller) {
  const response = await fetch(new URL('api/services' + path, location.href), {
    headers: { Authorization: 'Bearer ' + accessKey },
    cache: 'no-store',
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
  });
  return { response, body: await response.json() };
}

function accessFailure(response, body, list = false) {
  if (response.status === 401 || body.code === 'access-not-configured' || (list && response.status === 403)) {
    lock(body.error || 'Enter a valid Services access code.');
    return true;
  }
  return false;
}

async function readDetail() {
  detailRequest?.abort();
  const unit = selection;
  const initial = selectedRow();
  if (!initial) {
    if (unit) renderDetail(undefined, unit + ' is not there any more.');
    return;
  }
  const controller = new AbortController();
  detailRequest = controller;
  try {
    if (!/^[A-Za-z0-9:_.@-]+$/.test(unit)) throw new Error('Invalid service name');
    const { response, body } = await request('/' + unit, controller);
    if (controller.signal.aborted) return;
    if (accessFailure(response, body)) return;
    if (response.status === 403) {
      renderDetail(undefined, 'The service is no longer approved.');
      return;
    }
    if (!response.ok) {
      renderDetail(initial, body.error || 'Couldn’t read this service. Showing the list reading.');
      return;
    }
    renderDetail(normalize(body));
  } catch {
    if (!controller.signal.aborted) renderDetail(initial, 'Couldn’t read this service. Showing the list reading.');
  }
}

async function refresh() {
  if (!accessKey || (listRequest && !listRequest.signal.aborted)) return;
  const controller = new AbortController();
  listRequest = controller;
  if (!inventory) setStatus('Asking the service manager…', '', false);
  try {
    const { response, body } = await request('', controller);
    if (controller.signal.aborted || accessFailure(response, body, true)) return;
    if (body.code === 'service-provider-unavailable') {
      detailRequest?.abort();
      setStatus('No Service Manager', (body.error || 'No approved service manager is available.') + (inventory ? ' Showing the last readings.' : ''));
      if (selection) renderDetail(selectedRow(), 'No Service Manager. Showing the last readings.');
      return;
    }
    if (!response.ok || !Array.isArray(body.services) || body.manager?.available !== true) {
      throw new Error('The service list was unavailable');
    }
    inventory = { manager: body.manager, services: body.services.map(normalize) };
    get('readings').hidden = false;
    get('filter-options').inert = false;
    setStatus();
    renderList();
    if (selection) void readDetail();
  } catch {
    if (!controller.signal.aborted) {
      if (selection) renderDetail(selectedRow(), 'Couldn’t refresh this service. Showing the last readings.');
      setStatus(inventory ? 'Service Readings Are Stale' : 'Services Didn’t Load',
        inventory ? 'Showing the last readings. Check your NeoCloud connection and try again.' :
          'Check your NeoCloud connection and try again.');
    }
  } finally {
    if (listRequest === controller) listRequest = undefined;
  }
}

get('access-form').addEventListener('submit', (event) => {
  event.preventDefault();
  accessKey = get('access-key').value.trim();
  get('access-key').value = '';
  if (!accessKey) return;
  get('workspace').dataset.locked = 'false';
  get('access-form').hidden = true;
  get('actions').hidden = false;
  get('inventory-title').focus();
  void refresh();
});
get('search').addEventListener('input', () => {
  const selected = selectedRow();
  if (selection && (!selected || !matches(selected, queryText()))) clearSelection();
  renderList();
});
get('filters-back').addEventListener('click', () => setFiltersOpen(true));
get('filters-close').addEventListener('click', () => setFiltersOpen(false));
get('list-back').addEventListener('click', () => showList());
get('refresh').addEventListener('click', refresh);
get('retry').addEventListener('click', refresh);
get('lock').addEventListener('click', () => lock());
wide.addEventListener('change', () => {
  if (wide.matches && get('workspace').dataset.filters === 'open') setFiltersOpen(false, false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && get('workspace').dataset.filters === 'open') setFiltersOpen(false);
});
window.addEventListener('online', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
setInterval(refresh, 5000);
lock('', false);
get('access-key').disabled = false;
get('access-submit').disabled = false;
