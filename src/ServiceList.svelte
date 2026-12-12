<script>
  import IconTile from './IconTile.svelte';
  import { app, choose, currentFilter, emptyMessage, refresh, search, setFiltersOpen, summary, unreadable, visible } from './services.svelte.js';
  import { autoLabel, automatic, detailLine, look, state } from './service.js';

  let rows = $derived(visible());
</script>

<section id="inventory" class="ui-workspace-list ui-workspace-pane" aria-labelledby="inventory-title" data-testid="inventory"
  inert={app.filtersOpen}>
  <header class="ui-title-bar">
    <h1 id="inventory-title" class="ui-title-bar-title" tabindex="-1">Services</h1>
    {#if app.inventory}
      <div class="ui-title-bar-actions">
        <button class="ui-toolbar-icon ui-toolbar-icon--glass" type="button" aria-label="Refresh services" data-testid="refresh"
          onclick={() => refresh()}>
          <ui-image-view image="arrow.clockwise" point-size="19" aria-hidden="true"></ui-image-view>
        </button>
        <button id="filters-back" class="ui-toolbar-icon ui-toolbar-icon--glass ui-workspace-toggle" type="button" aria-label="Filters"
          aria-controls="filters" aria-expanded={app.filtersOpen} data-testid="filters-back" onclick={() => setFiltersOpen(true)}>
          <ui-image-view image="slider.horizontal.3" point-size="19" aria-hidden="true"></ui-image-view>
        </button>
      </div>
    {/if}
  </header>
  {#if !app.inventory && app.status}
    <div class="ui-workspace-scroll">
      <ui-content-unavailable-view layout="compact" heading-level="2" data-testid="status" role="status"
        configuration={app.status.kind === 'loading' ? 'loading' : 'empty'}
        image={app.status.kind === 'unavailable' ? 'gearshape.2' : 'exclamationmark.triangle'}
        text={app.status.title} secondary-text={app.status.message}>
        {#if app.status.kind !== 'loading'}
          <ui-button configuration="filled" title="Try Again" data-testid="retry" onprimaryActionTriggered={() => refresh()}></ui-button>
        {/if}
      </ui-content-unavailable-view>
    </div>
  {:else if app.inventory}
    <ui-search-text-field class="search" appearance="grouped" placeholder="Find a service" accessibility-label="Find a service"
      clear-button-mode="whileEditing" maxlength="200" text={app.query} data-testid="search"
      oneditingChanged={event => search(event.detail.text)}></ui-search-text-field>
    <div class="ui-workspace-scroll readings">
      {#if app.status}
        <p class="notice" role="status" data-testid="status">
          <strong>{app.status.title}.</strong> {app.status.message}
          <button class="ui-toolbar-back" type="button" data-testid="retry" onclick={() => refresh()}>Try Again</button>
        </p>
      {/if}
      <p class="caption"><strong>{currentFilter().label}</strong><span data-testid="count">{summary()}</span></p>
      {#if unreadable()}<p class="caption ui-list-secondary" role="status" data-testid="partial">{unreadable()}</p>{/if}
      {#if rows.length}
        <ul class="ui-list ui-list--grouped ui-list--grouped-media" aria-label="Approved services" data-testid="list">
          {#each rows as record (record.unit)}
            {@const { tone, badge, symbol } = look(record)}
            {@const current = !app.compact && record.unit === app.selection}
            <li>
              <button id={'row-' + record.unit} class="ui-list-row ui-list-row--media" type="button" aria-current={current}
                data-testid={'row-' + record.unit} onclick={() => choose(record.unit)}>
                <IconTile {tone} {symbol} />
                <span class="ui-list-content">
                  <span class="ui-list-headline">
                    <span class="ui-list-title">{record.unit}</span>
                    {#if app.busy === record.unit}
                      <ui-activity-indicator-view indicator-style="medium"></ui-activity-indicator-view>
                    {:else if app.compact}
                      <span class="ui-pill" data-tone={tone}>
                        <ui-image-view image={badge} point-size="12" tint-color="currentColor" aria-hidden="true"></ui-image-view>{state(record)}
                      </span>
                    {/if}
                  </span>
                  {#if record.description}<span class="ui-list-subtitle">{record.description}</span>{/if}
                  <span class="ui-list-footnote ui-list-secondary reading">
                    <span>{#if !app.compact}<span class="ui-list-state" data-tone={tone}>{state(record)}</span>{' · '}{/if}{detailLine(record)}</span>
                  </span>
                  {#if record.ok}
                    <span class="ui-list-footnote ui-list-secondary">
                      <ui-image-view image={automatic(record) || record.enabled !== 'manual' ? 'power' : 'hand.point.up.left'} point-size="12"
                        tint-color="currentColor" aria-hidden="true"></ui-image-view>
                      <span>{autoLabel(record)}</span>
                    </span>
                  {/if}
                </span>
                <ui-image-view class="ui-list-accessory ui-list-chevron ui-workspace-compact-accessory" image="chevron.forward"
                  point-size="13" symbol-weight="semibold" tint-color="currentColor" aria-hidden="true"></ui-image-view>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <ui-content-unavailable-view layout="compact" heading-level="2" data-testid="empty"
          image={app.query.trim() || app.filter !== 'all' ? 'magnifyingglass' : 'gearshape.2'}
          text={app.query.trim() || app.filter !== 'all' ? 'No Matching Services' : 'No Services'}
          secondary-text={emptyMessage()}></ui-content-unavailable-view>
      {/if}
    </div>
  {/if}
</section>
