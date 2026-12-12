import 'uikit-lit/styles/fleet-base';
import 'uikit-lit/styles/fleet-list';
import 'uikit-lit/styles/fleet-toolbar';
import 'uikit-lit/styles/fleet-workspace';
import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import '../node_modules/uikit-lit/dist/components/templates/window.js';
import '../node_modules/uikit-lit/dist/components/atoms/button.js';
import '../node_modules/uikit-lit/dist/components/atoms/image-view.js';
import '../node_modules/uikit-lit/dist/components/atoms/switch.js';
import '../node_modules/uikit-lit/dist/components/atoms/search-text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/activity-indicator-view.js';
import '../node_modules/uikit-lit/dist/components/molecules/content-unavailable-view.js';
import '../node_modules/uikit-lit/dist/components/organisms/menu.js';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

// SF Symbols the approved card uses that the kit's open set does not bundle.
const files = import.meta.glob('../node_modules/@phosphor-icons/core/assets/{regular/{play-circle,stop-circle,pause-circle,question,power,hand,graph,hard-drive,envelope,app-window,desktop,sliders-horizontal},fill/{play-circle-fill,stop-circle-fill,pause-circle-fill,question-fill}}.svg', {
  eager: true, query: '?raw', import: 'default',
});
const icons = {
  'play.circle': 'regular/play-circle',
  'stop.circle': 'regular/stop-circle',
  'pause.circle': 'regular/pause-circle',
  'questionmark.circle': 'regular/question',
  'play.circle.fill': 'fill/play-circle-fill',
  'stop.circle.fill': 'fill/stop-circle-fill',
  'pause.circle.fill': 'fill/pause-circle-fill',
  'questionmark.circle.fill': 'fill/question-fill',
  'power': 'regular/power',
  'hand.point.up.left': 'regular/hand',
  'point.3.connected.trianglepath.dotted': 'regular/graph',
  'externaldrive': 'regular/hard-drive',
  'envelope': 'regular/envelope',
  'macwindow': 'regular/app-window',
  'desktopcomputer': 'regular/desktop',
  'slider.horizontal.3': 'regular/sliders-horizontal',
};
UIImage.registerBundledSvgSymbols(Object.fromEntries(
  Object.entries(icons).map(([name, file]) => [name, files['../node_modules/@phosphor-icons/core/assets/' + file + '.svg']]),
));
