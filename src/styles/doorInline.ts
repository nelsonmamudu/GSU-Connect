/*
 * The Door Book styles for the "Opening the app" screens. They ship as an
 * inline style element owned by the app shell so the first-load stylesheet
 * budget stays untouched; the rules themselves live in door.css.
 */
import css from './door.css?inline';

if (typeof document !== 'undefined' && !document.getElementById('gsu-door-css')) {
  const el = document.createElement('style');
  el.id = 'gsu-door-css';
  el.textContent = css;
  document.head.appendChild(el);
}
