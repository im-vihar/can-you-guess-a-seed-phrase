import './style.css';

import { $, el } from './lib/dom.js';
import { WORDS } from './lib/bip.js';
import { mountHero } from './levels/hero.js';
import { mountWords } from './levels/words.js';
import { mountChecksum } from './levels/checksum.js';
import { mountChain } from './levels/chain.js';
import { mountRace, mountRuler } from './levels/race.js';
import { mountPeople } from './levels/people.js';
import { mountChallenge } from './levels/challenge.js';
import { mountGuessOne } from './levels/guessone.js';
import { mountCoins } from './levels/coins.js';
import { mountQuiz } from './levels/quiz.js';

// autocomplete list for every word input on the page
$('#bip39').append(...WORDS.map((w) => el('option', { value: w })));

mountHero($('#hero'));
mountGuessOne($('#toy-guessone'));
mountWords($('#toy-words'));
mountCoins($('#toy-coins'));
mountChecksum($('#toy-checksum'));
mountChain($('#toy-chain'));
mountRace($('#toy-race'));
mountRuler($('#toy-ruler'));
mountPeople($('#toy-people'));
mountChallenge($('#toy-challenge'));
mountQuiz($('#toy-quiz'));
