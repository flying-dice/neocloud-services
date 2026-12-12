<script>
  import { app, chooseFilter, count, filters, managerName, setFiltersOpen } from './services.svelte.js';
</script>

<aside class="ui-workspace-primary ui-workspace-pane" id="filters" aria-label="Service filters" data-testid="filters">
  <header class="ui-title-bar">
    <button id="filters-close" class="ui-toolbar-icon ui-toolbar-icon--glass ui-workspace-primary-back ui-workspace-compact-toggle"
      type="button" aria-label="Back to services" data-testid="filters-close" onclick={() => setFiltersOpen(false)}>
      <ui-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" aria-hidden="true"></ui-image-view>
    </button>
    <ui-icon-tile image="gearshape"></ui-icon-tile>
    <h2 id="filters-title" class="ui-title-bar-title ui-title-bar-title--inline" tabindex="-1" data-testid="filters-title">Services</h2>
  </header>
  <nav class="ui-workspace-scroll ui-sidebar-content" aria-label="Filter by state" inert={!app.inventory}>
    <ul class="ui-list ui-list--spaced filters">
      {#each filters as option (option.key)}
        {@const current = !app.compact && option.key === app.filter}
        <li>
          <button class="ui-list-row ui-list-row--sidebar" type="button" aria-current={current} data-testid={'filter-' + option.key}
            onclick={() => chooseFilter(option.key)}>
            <span class="ui-list-media"><ui-image-view image={option.symbol} point-size="17" tint-color="currentColor" aria-hidden="true"></ui-image-view></span>
            <!-- The card sets the long filter over two lines ("Start / Automatically"); the kit's sidebar title is one line. -->
            <span class="ui-list-title">{#each option.lines as line, index (index)}{#if index}<br>{/if}{line}{/each}</span>
            <span class="ui-list-secondary">{count(option)}</span>
            <ui-image-view class="ui-list-chevron ui-workspace-compact-accessory" image="chevron.forward" point-size="13"
              symbol-weight="semibold" tint-color="currentColor" aria-hidden="true"></ui-image-view>
          </button>
        </li>
      {/each}
    </ul>
  </nav>
  {#if managerName()}
    <footer class="ui-workspace-pane-foot">
      <p class="ui-list-footnote ui-list-secondary" data-testid="manager">
        <ui-image-view image="desktopcomputer" point-size="13" tint-color="currentColor" aria-hidden="true"></ui-image-view>
        <span>{managerName()}</span>
      </p>
    </footer>
  {/if}
</aside>
