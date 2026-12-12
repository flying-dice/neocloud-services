<script>
  import { UIMenu, UIMenuAction } from '../node_modules/uikit-lit/dist/foundation/menu.js';
  import {
    app, backLabel, capabilities, configure, currentFilter, editDescription, perform, revertDescription, saveDescription, showList,
  } from './services.svelte.js';
  import { automatic, definition, description, detailLine, isUp, look, restartLabel, restartPolicies, startAutomatically, state } from './service.js';

  let record = $derived(app.detail);
  let offered = $derived(capabilities());
  let busy = $derived(!!app.busy);
  let facts = $derived(record?.ok ? definition(record) : null);

  const restartMenu = current => new UIMenu({
    options: ['singleSelection'],
    children: restartPolicies.map(([value, title]) => new UIMenuAction({
      title, state: value === current ? 'on' : 'off', handler: () => configure({ restart_policy: value }),
    })),
  });
  const moreMenu = () => new UIMenu({
    children: [new UIMenuAction({ title: 'Restart', image: 'arrow.clockwise', handler: () => perform('restart') })],
  });

  function editKey(event) {
    if (event.key === 'Escape') revertDescription();
  }
</script>

<section id="inspector" class="ui-workspace-detail ui-workspace-pane" aria-labelledby="inspector-title" data-testid="inspector"
  inert={app.filtersOpen}>
  <button id="list-back" class="ui-toolbar-back ui-workspace-detail-back" type="button" aria-label={'Back to ' + currentFilter().label}
    data-testid="list-back" onclick={() => showList()}>
    <ui-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" aria-hidden="true"></ui-image-view>
    <span>{backLabel()}</span>
  </button>
  <header class="ui-title-bar">
    <h2 id="inspector-title" class="ui-title-bar-title" tabindex="-1">Service</h2>
    {#if record?.ok && offered.has('control')}
      <ui-button class="ui-toolbar-icon ui-toolbar-icon--glass" configuration="plain" image="ellipsis" aria-label="More for service"
        shows-menu-as-primary-action menu={moreMenu()} disabled={busy} data-testid="detail-more"></ui-button>
    {/if}
  </header>
  <div class="ui-workspace-scroll ui-detail-stack" data-testid="detail">
    {#if !record}
      <ui-content-unavailable-view layout="compact" heading-level="3" data-testid="detail-status" role="status"
        image={app.selection ? 'questionmark' : 'gearshape.2'}
        text={app.selection ? (app.detailMessage ? app.selection : 'Service Not Found') : 'No Service Selected'}
        secondary-text={app.detailMessage || 'Select an approved service to see its status and settings.'}></ui-content-unavailable-view>
    {:else}
      {@const { tone, badge, symbol } = look(record)}
      <header class="ui-inspector-header">
        <ui-icon-tile image={symbol} point-size="24" data-tone={tone}></ui-icon-tile>
        <div class="ui-list-content">
          <h3 class="ui-inspector-header-title">{record.unit}</h3>
          {#if app.busy === record.unit}
            <p class="ui-list-footnote ui-list-secondary"><ui-activity-indicator-view indicator-style="medium"></ui-activity-indicator-view>
              <span>Waiting for the operating system</span></p>
          {:else}
            <p class="ui-list-footnote ui-list-secondary"><span>{detailLine(record)}</span></p>
          {/if}
        </div>
        <span class="ui-pill" data-tone={tone} data-testid="detail-state">
          <ui-image-view image={badge} point-size="12" tint-color="currentColor" aria-hidden="true"></ui-image-view>{state(record)}
        </span>
      </header>
      {#if app.detailMessage}<p class="ui-section-footer" role="status" data-testid="detail-message">{app.detailMessage}</p>{/if}
      {#if record.ok && offered.has('control')}
        <div class="ui-action-bar" data-testid="actions">
          <button class="ui-action-button ui-action-button--prominent" type="button" disabled={busy} data-testid="action-toggle"
            onclick={() => perform(isUp(record) ? 'stop' : 'start')}>
            <ui-image-view image={isUp(record) ? 'stop.circle' : 'play.circle'} point-size="15" tint-color="currentColor" aria-hidden="true"></ui-image-view>
            {isUp(record) ? 'Stop' : 'Start'}
          </button>
          <button class="ui-action-button" type="button" disabled={busy} data-testid="action-restart" onclick={() => perform('restart')}>
            <ui-image-view image="arrow.clockwise" point-size="15" tint-color="currentColor" aria-hidden="true"></ui-image-view>
            Restart
          </button>
        </div>
      {/if}
      {#if app.actionError}<p class="ui-section-footer ui-section-footer--error" role="alert" data-testid="action-error">{app.actionError}</p>{/if}
      {#if facts}
        {@const editable = offered.has('configure') && !busy}
        <section class="ui-section" aria-labelledby="settings-title">
          <h4 id="settings-title" class="ui-section-header">Settings</h4>
          <ul class="ui-list ui-list--inset-grouped settings">
            <li class="ui-list-row">
              <span class="ui-list-content">Start Automatically</span>
              {#if offered.has('configure')}
                <ui-switch isOn={automatic(record)} disabled={!editable} aria-label="Start Automatically" data-testid="setting-autostart"
                  onvalueChanged={event => configure({ enabled: event.detail.isOn ? 'enabled' : 'disabled' })}></ui-switch>
              {:else}
                <span>{startAutomatically(record)}</span>
              {/if}
            </li>
            <li class="ui-list-row">
              <span class="ui-list-content">Restart Policy</span>
              {#if offered.has('configure') && record.restart_policy}
                <!-- A pop-up button, as the card draws it: the choice in the tint, a space, then its chevron. -->
                <ui-button configuration="plain" corner-style="capsule" title={restartLabel(record)} image-padding="3" shows-menu-as-primary-action
                  changes-selection-as-primary-action menu={restartMenu(record.restart_policy)} disabled={!editable}
                  data-testid="setting-restart"></ui-button>
              {:else}
                <span>{restartLabel(record)}</span>
              {/if}
            </li>
            <li>
              {#if offered.has('configure') && (app.editingDescription || app.descriptionDraft !== null)}
                <div class="ui-list-row ui-list-row--value">
                  <span class="ui-list-key">Description</span>
                  <!-- svelte-ignore a11y_no_static_element_interactions (a text field: Escape puts the description back) -->
                  <ui-text-field id="description-field" text={app.descriptionDraft ?? record.description ?? ''} placeholder="None"
                    textAlignment="right" accessibility-label="Description" return-key-type="done" maxlength="1000" disabled={!editable}
                    data-testid="setting-description-field"
                    oneditingChanged={event => { app.descriptionDraft = event.detail.text; }}
                    onprimaryActionTriggered={() => saveDescription({ returnFocus: true })} oneditingDidEnd={() => saveDescription()}
                    onkeydown={editKey}></ui-text-field>
                </div>
              {:else if offered.has('configure')}
                <!-- The card's description: wrapping at the trailing edge. Choosing the row edits it in place (decision 010). -->
                <button id="description-row" class="ui-list-row ui-list-row--value" type="button" disabled={!editable}
                  aria-label={'Description: ' + description(record)} data-testid="setting-description" onclick={editDescription}>
                  <span class="ui-list-key">Description</span>
                  <span class="ui-list-value">{record.description || 'None'}</span>
                </button>
              {:else}
                <div class="ui-list-row ui-list-row--value">
                  <span class="ui-list-key">Description</span>
                  <span class="ui-list-value">{description(record)}</span>
                </div>
              {/if}
            </li>
          </ul>
          {#if offered.has('configure')}
            {#if app.descriptionDraft !== null}<p class="ui-section-footer">Return saves the description. Escape puts it back.</p>{/if}
          {:else}
            <p class="ui-section-footer">This service manager does not change these settings.</p>
          {/if}
        </section>
        <section class="ui-section" aria-labelledby="definition-title">
          <h4 id="definition-title" class="ui-section-header">Definition</h4>
          <dl class="ui-list ui-list--inset-grouped definition">
            {#each facts as [name, value, mono] (name)}
              <div class="ui-list-row ui-list-row--value">
                <dt class="ui-list-key">{name}</dt>
                <dd class="ui-list-value" class:ui-list-value--mono={mono}>{value}</dd>
              </div>
            {/each}
          </dl>
        </section>
      {/if}
    {/if}
  </div>
</section>
