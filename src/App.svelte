<script>
  import { onMount } from 'svelte';
  import { app, setFiltersOpen, start } from './services.svelte.js';
  import Filters from './Filters.svelte';
  import ServiceList from './ServiceList.svelte';
  import ServiceDetail from './ServiceDetail.svelte';

  onMount(start);
</script>

<ui-window draws-system-chrome="false" tint-color="light-dark(#00636c, #87d7d9)">
  <main id="workspace" class="ui-workspace" class:ui-workspace--hide-primary={!app.inventory}
    class:ui-workspace--no-detail={!app.inventory} class:show-primary={app.filtersOpen} class:show-detail={app.showDetail}
    data-testid="workspace">
    <Filters />
    <ServiceList />
    <ServiceDetail />
    <div class="ui-workspace-scrim" aria-hidden="true" data-testid="filters-scrim" onclick={() => setFiltersOpen(false)}></div>
  </main>
</ui-window>
