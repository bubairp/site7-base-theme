/**
 * The theme's JavaScript, imported by the site's src/index.js.
 */
import initApp from './app';
import Payments from './payments';
import { initIconFallback } from './utils/icons.js';

document.addEventListener('DOMContentLoaded', () => {
    initIconFallback();
    initApp();
    window.Payments = new Payments();
});
