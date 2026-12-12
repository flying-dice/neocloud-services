<script>
  import IconTile from './IconTile.svelte';
  import { app, chooseFilter, count, filters, managerName, setFiltersOpen } from './services.svelte.js';
</script>

<aside class="ui-workspace-primary ui-workspace-pane" id="filters" aria-label="Service filters" data-testid="filters">
  <header class="ui-title-bar">
    <button id="filters-close" class="ui-toolbar-icon ui-toolbar-icon--glass ui-workspace-primary-back ui-workspace-compact-toggle"
      type="button" aria-label="Back to services" data-testid="filters-close" onclick={() => setFiltersOpen(false)}>
      <ui-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" aria-hidden="true"></ui-image-view>
    </button>
    <IconTile symbol="gearshape" />
    <h2 id="filters-title" class="ui-title-bar-title ui-title-bar-title--inline" tabindex="-1" data-testid="filters-title">Services</h2>
  </header>
  <nav class="ui-workspace-scroll filters" aria-label="Filter by state" inert={!app.inventory}>
    <ul class="ui-list ui-list--spaced">
      {#each filters as option (option.key)}
        {@const current = !app.compact && option.key === app.filter}
        <li>
          <button class="ui-list-row ui-list-row--sidebar" type="button" aria-current={current} data-testid={'filter-' + option.key}
            onclick={() => chooseFilter(option.key)}>
            <span class="ui-list-media"><ui-image-view image={option.symbol} point-size="17" tint-color="currentColor" aria-hidden="true"></ui-image-view></span>
            <span class="ui-list-title">{option.label}</span>
            <span class="ui-list-secondary">{count(option)}</span>
            <ui-image-view class="ui-list-chevron ui-workspace-compact-accessory" image="chevron.forward" point-size="13"
              symbol-weight="semibold" tint-color="currentColor" aria-hidden="true"></ui-image-view>
          </button>
        </li>
      {/each}
    </ul>
  </nav>
  {#if managerName()}
    <p class="manager ui-list-footnote ui-list-secondary" data-testid="manager">
      <ui-image-view image="desktopcomputer" point-size="13" tint-color="currentColor" aria-hidden="true"></ui-image-view>
      <span>{managerName()}</span>
    </p>
  {/if}
</aside>
