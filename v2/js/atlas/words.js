/* words.js — Motor Odası ve Admin'in sözleri. Oyunun sözlüğüne burada katılır: oda açılmadıkça inmez, açılışı ağırlaştırmaz.
 * Atlas modülleri dili buradan alır; böylece tabloları kurulurken sözleri hazırdır. */
import { EN, TR } from '../../data/i18n/motor.js';
import { addWords } from '../core/i18n.js';

addWords('en', EN); addWords('tr', TR);
export { lang, live, locale, percent, txt } from '../core/i18n.js';
