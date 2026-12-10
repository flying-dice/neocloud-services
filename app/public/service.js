const unavailable = 'Not Available';

export function normalize(record) {
  if (typeof record.unit !== 'string' || typeof record.ok !== 'boolean') {
    throw new Error('The provider returned an invalid service record');
  }
  return record;
}

export function state(record) {
  if (!record.ok) return 'Unknown';
  if (record.sub === 'paused' || record.sub === 'pause-pending') return 'Paused';
  return {
    active: 'Running',
    activating: 'Starting',
    deactivating: 'Stopping',
    failed: 'Failed',
    inactive: 'Stopped',
  }[record.active] || 'Unknown';
}

export function automatic(record) {
  return record.ok && ['enabled', 'enabled-runtime', 'auto'].includes(record.enabled);
}

export function autoLabel(record) {
  if (automatic(record)) return 'Starts automatically';
  if (record.enabled === 'manual') return 'Starts manually';
  if (record.enabled === 'disabled') return 'Automatic start disabled';
  return record.enabled ? 'Start mode: ' + record.enabled : 'Start mode unavailable';
}

export function detailLine(record) {
  if (!record.ok) return record.error || 'The service manager could not read this service.';
  const parts = [record.sub, record.main_pid > 0 ? 'PID ' + record.main_pid : null,
    typeof record.exit_code === 'number' && record.exit_code !== 0 ? 'Exit code ' + record.exit_code : null];
  return parts.filter(Boolean).join(' · ') || unavailable;
}

export function detailFacts(record) {
  return {
    settings: [
      ['Start Automatically', automatic(record) ? 'Yes' :
        ['manual', 'disabled'].includes(record.enabled) ? 'No' : record.enabled || unavailable],
      ['Restart Policy', unavailable],
      ['Description', record.description === '' ? 'None' : record.description || unavailable],
      ['Load State', record.load || unavailable],
      ['Start Mode', record.enabled || unavailable],
    ],
    definition: [
      ['Program', unavailable],
      ['Arguments', unavailable],
      ['Working Directory', unavailable],
      ['Environment', unavailable],
      ['Runs As', unavailable],
      ['Defined In', unavailable],
    ],
  };
}
