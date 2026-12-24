import './localization';
import options from './options';
import { Roulette } from './roulette';
import { loadNames, saveNames, touchNames } from './savedNames';

const roulette = new Roulette();

(window as any).roulette = roulette;
(window as any).options = options;
(window as any).savedNames = { load: loadNames, save: saveNames, touch: touchNames };
