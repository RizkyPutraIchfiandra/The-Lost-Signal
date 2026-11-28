import { boot } from './app/boot';

const root = document.getElementById('app');
if (root === null) throw new Error('Missing #app element');

const game = boot(root);

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
