import 'uikit-lit/styles/fleet-base';
import 'uikit-lit/styles/fleet-list';
import 'uikit-lit/styles/fleet-toolbar';
import 'uikit-lit/styles/fleet-workspace';
import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import '../node_modules/uikit-lit/dist/components/templates/window.js';
import '../node_modules/uikit-lit/dist/components/atoms/button.js';
import '../node_modules/uikit-lit/dist/components/atoms/icon-tile.js';
import '../node_modules/uikit-lit/dist/components/atoms/image-view.js';
import '../node_modules/uikit-lit/dist/components/atoms/switch.js';
import '../node_modules/uikit-lit/dist/components/atoms/search-text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/activity-indicator-view.js';
import '../node_modules/uikit-lit/dist/components/molecules/content-unavailable-view.js';
import '../node_modules/uikit-lit/dist/components/organisms/menu.js';
import { registerFleetSymbols } from 'uikit-lit/foundation';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

// The state circles, point.3.connected.trianglepath.dotted, externaldrive, macwindow and desktopcomputer the card draws.
registerFleetSymbols();

// SF Symbols the approved card uses that neither the kit nor its shared Fleet set draws.
const files = import.meta.glob('../node_modules/@phosphor-icons/core/assets/regular/{power,hand,envelope,sliders-horizontal}.svg', {
  eager: true, query: '?raw', import: 'default',
});
const icons = {
  'power': 'power',
  'hand.point.up.left': 'hand',
  'envelope': 'envelope',
  'slider.horizontal.3': 'sliders-horizontal',
};
UIImage.registerBundledSvgSymbols(Object.fromEntries(
  Object.entries(icons).map(([name, file]) => [name, files['../node_modules/@phosphor-icons/core/assets/regular/' + file + '.svg']]),
));
