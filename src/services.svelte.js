import { tick } from 'svelte';
import { observeWorkspaceBreakpointFocus } from 'uikit-lit/foundation';
import { automatic, normalize, state as serviceState } from './service.js';

const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const running = record => ['Running', 'Starting'].includes(serviceState(record));

/** The sidebar's filters: title, glyph and what each keeps; `lines` is the title as the card sets it in the sidebar. */
export const filters = [
  { key: 'all', label: 'All Services', symbol: 'tray', includes: () => true },
  { key: 'running', label: 'Running', symbol: 'play.circle', includes: running },
  { key: 'stopped', label: 'Stopped', symbol: 'stop.circle', includes: record => serviceState(record) === 'Stopped' },
  { key: 'failed', label: 'Failed', symbol: 'exclamationmark.triangle', includes: record => serviceState(record) === 'Failed' },
  { key: 'auto', label: 'Start Automatically', lines: ['Start', 'Automatically'], symbol: 'power', includes: automatic },
].map(option => ({ lines: [option.label], ...option }));
const emptyFilter = {
  running: 'No service is running right now.', stopped: 'No service is stopped right now.',
  failed: 'No service has failed.', auto: 'No service starts automatically.',
};

export const app = $state({
  inventory: null, selection: '', filter: 'all', query: '',
  status: null, detail: null, detailMessage: '', filtersOpen: false, showDetail: false,
  compact: compact.matches, wide: wide.matches, busy: '', actionError: '', descriptionDraft: null, editingDescription: false,
});

let listRequest;
let detailRequest;
const element = id => document.getElementById(id);
const focus = async id => { await tick(); element(id)?.focus(); };

export const currentFilter = () => filters.find(option => option.key === app.filter);
export const services = () => app.inventory?.services ?? [];
export const selected = () => services().find(record => record.unit === app.selection);
export const capabilities = () => new Set(app.inventory?.manager.capabilities ?? []);
const query = () => app.query.trim().toLocaleLowerCase();
const matches = (record, text) => record.unit.toLocaleLowerCase().includes(text)
  || (record.description || '').toLocaleLowerCase().includes(text);

/** The filtered, searched list in natural name order. The open service stays listed (decision 009). */
export function visible() {
  const option = currentFilter();
  const text = query();
  const shown = services().filter(record => option.includes(record) && matches(record, text));
  const open = selected();
  if (open && !shown.includes(open)) shown.push(open);
  return shown.sort((a, b) => names.compare(a.unit, b.unit));
}

export function count(option) {
  return services().filter(option.includes).length;
}

export function summary() {
  const option = currentFilter();
  const shown = services().filter(record => option.includes(record) && matches(record, query()));
  if (!shown.length) return 'No services';
  if (['running', 'stopped', 'failed'].includes(option.key)) return shown.length + (shown.length === 1 ? ' service' : ' services');
  return shown.filter(running).length + ' running of ' + shown.length;
}

export function emptyMessage() {
  if (app.query.trim()) return 'No service matches “' + app.query.trim() + '”.';
  return emptyFilter[app.filter] ?? 'The service manager returned no approved services.';
}

export function unreadable() {
  const failed = services().filter(record => !record.ok).length;
  return failed ? failed + (failed === 1 ? ' approved service could' : ' approved services could') + ' not be read.' : '';
}

export function managerName() {
  const kind = app.inventory?.manager.kind;
  return kind === 'windows-scm' ? 'Windows Service Control Manager' : kind === 'systemd' ? 'systemd service manager' : '';
}

export function backLabel() {
  return app.filter === 'auto' ? 'Back' : currentFilter().label;
}

const showingCompactDetail = () => compact.matches && app.showDetail;

export function setFiltersOpen(open, moveFocus = true) {
  app.filtersOpen = open && !wide.matches;
  if (!moveFocus) return;
  if (app.filtersOpen) void focus('filters-title');
  else void focus(showingCompactDetail() ? 'inspector-title' : 'filters-back');
}

export function showList(moveFocus = true) {
  app.showDetail = false;
  if (moveFocus) void focus(app.selection && selected() ? 'row-' + app.selection : 'inventory-title');
}

function clearSelection() {
  detailRequest?.abort();
  app.selection = '';
  app.detail = null;
  app.detailMessage = '';
  app.descriptionDraft = null;
  app.editingDescription = false;
  showList(false);
}

export function chooseFilter(key) {
  app.filter = key;
  const option = currentFilter();
  if (app.selection && !services().some(record => record.unit === app.selection && option.includes(record))) clearSelection();
  setFiltersOpen(false, false);
  if (!wide.matches) showList();
}

export function search(text) {
  app.query = text;
  const open = selected();
  if (app.selection && (!open || !matches(open, query()))) clearSelection();
}

export function choose(unit) {
  if (unit !== app.selection) {
    app.actionError = '';
    app.descriptionDraft = null;
    app.editingDescription = false;
  }
  app.selection = unit;
  app.showDetail = true;
  app.detail = selected() ?? null;
  app.detailMessage = 'Asking the service manager…';
  void readDetail();
  if (compact.matches) void focus('inspector-title');
}

async function request(path, controller, init = {}) {
  const response = await fetch(new URL('api/services' + path, location.href), {
    cache: 'no-store', ...init,
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
  });
  return { response, body: await response.json() };
}

async function readDetail() {
  detailRequest?.abort();
  const unit = app.selection;
  const initial = selected();
  if (!initial) {
    if (unit) [app.detail, app.detailMessage] = [null, unit + ' is not there any more.'];
    return;
  }
  const controller = new AbortController();
  detailRequest = controller;
  try {
    if (!/^[A-Za-z0-9:_.@-]+$/.test(unit)) throw new Error('Invalid service name');
    const { response, body } = await request('/' + unit, controller);
    if (controller.signal.aborted) return;
    if (response.status === 403) [app.detail, app.detailMessage] = [null, 'The service is no longer approved.'];
    else if (!response.ok) [app.detail, app.detailMessage] = [initial, body.error || 'Couldn’t read this service. Showing the list reading.'];
    else [app.detail, app.detailMessage] = [normalize(body), ''];
  } catch {
    if (!controller.signal.aborted) [app.detail, app.detailMessage] = [initial, 'Couldn’t read this service. Showing the list reading.'];
  }
}

export async function refresh() {
  if (listRequest && !listRequest.signal.aborted) return;
  const controller = new AbortController();
  listRequest = controller;
  if (!app.inventory) app.status = { kind: 'loading', title: 'Asking the service manager' };
  try {
    const { response, body } = await request('', controller);
    if (controller.signal.aborted) return;
    if (body.code === 'service-provider-unavailable') {
      detailRequest?.abort();
      app.status = { kind: 'unavailable', title: 'No Service Manager',
        message: (body.error || 'No approved service manager is available.') + (app.inventory ? ' Showing the last readings.' : '') };
      if (app.selection) [app.detail, app.detailMessage] = [selected() ?? null, 'No Service Manager. Showing the last readings.'];
      return;
    }
    if (!response.ok || !Array.isArray(body.services) || body.manager?.available !== true) {
      throw new Error('The service list was unavailable');
    }
    app.inventory = { manager: body.manager, services: body.services.map(normalize) };
    app.status = null;
    if (app.selection) void readDetail();
  } catch {
    if (!controller.signal.aborted) {
      if (app.selection) [app.detail, app.detailMessage] = [selected() ?? null, 'Couldn’t refresh this service. Showing the last readings.'];
      app.status = app.inventory
        ? { kind: 'stale', title: 'Service Readings Are Stale', message: 'Showing the last readings. Check your NeoCloud connection and try again.' }
        : { kind: 'failed', title: 'Services Didn’t Load', message: 'Check your NeoCloud connection and try again.' };
    }
  } finally {
    if (listRequest === controller) listRequest = undefined;
  }
}

/** Apply a change the manager offers (start, stop, restart or a setting) and show what the machine reports after. */
async function change(path, init) {
  const unit = app.selection;
  app.busy = unit;
  app.actionError = '';
  const controller = new AbortController();
  try {
    const { response, body } = await request('/' + unit + path, controller, init);
    if (!response.ok) throw new Error(body.error || 'The service manager didn’t make the change.');
    const record = normalize(body);
    app.inventory.services = services().map(entry => entry.unit === unit ? record : entry);
    if (app.selection === unit) [app.detail, app.detailMessage] = [record, ''];
    return true;
  } catch (error) {
    app.actionError = error instanceof Error && error.message ? error.message : 'The service manager didn’t make the change.';
    return false;
  } finally {
    if (app.busy === unit) app.busy = '';
  }
}

export const perform = action => change('/' + action, { method: 'POST' });

export const configure = settings => change('', {
  method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(settings),
});

/** The description reads as the card sets it (wrapping, at the trailing edge); choosing it edits it in place (decision 010). */
export function editDescription() {
  app.editingDescription = true;
  void tick().then(() => element('description-field')?.becomeFirstResponder());
}

/** Return or leaving the field saves; Escape puts the saved text back. A keyboard ending returns focus to the row. */
export async function saveDescription({ returnFocus = false } = {}) {
  const draft = app.descriptionDraft;
  app.descriptionDraft = null;
  app.editingDescription = false;
  if (draft !== null && !app.busy && draft.trim() !== (app.detail?.description ?? '')) {
    if (!await configure({ description: draft.trim() })) app.descriptionDraft = draft;
  }
  if (returnFocus) void focus(app.descriptionDraft === null ? 'description-row' : 'description-field');
}

export function revertDescription() {
  app.descriptionDraft = null;
  app.editingDescription = false;
  void focus('description-row');
}

export function start() {
  const stopObserving = observeWorkspaceBreakpointFocus(element('workspace'), {
    breakpoints: [wide, compact],
    onChange(breakpoint) {
      app.compact = compact.matches;
      app.wide = wide.matches;
      if (breakpoint === wide && wide.matches && app.filtersOpen) setFiltersOpen(false, false);
    },
    fallback(previousFocus) {
      const compactDetail = showingCompactDetail();
      if (previousFocus === element('filters-back') || element('filters').contains(previousFocus)) {
        if (wide.matches) return element('filters-title');
        if (!compactDetail) return element('filters-back');
      }
      return element(compactDetail || previousFocus === element('list-back') ? 'inspector-title' : 'inventory-title');
    },
  });
  const escape = event => { if (event.key === 'Escape' && app.filtersOpen) setFiltersOpen(false); };
  const online = () => refresh();
  const visibility = () => { if (!document.hidden) void refresh(); };
  document.addEventListener('keydown', escape);
  window.addEventListener('online', online);
  document.addEventListener('visibilitychange', visibility);
  const timer = setInterval(refresh, 5000);
  void refresh();
  return () => {
    stopObserving();
    clearInterval(timer);
    document.removeEventListener('keydown', escape);
    window.removeEventListener('online', online);
    document.removeEventListener('visibilitychange', visibility);
  };
}
