<script>
  /** A pale tile in a state's tone (or the tint) with the service's glyph. */
  let { tone = undefined, symbol } = $props();
</script>

<span class="ui-list-icon-tile ui-list-icon-tile--tinted" data-tone={tone} aria-hidden="true">
  <ui-image-view image={symbol} point-size="17" tint-color="currentColor"></ui-image-view>
</span>
