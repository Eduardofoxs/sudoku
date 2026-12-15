// Punto de entrada del frontend. Solo arranca las pantallas de cada funcionalidad;
// la lógica de cada una vive en su propia carpeta (src/games, src/puzzles, src/stats, src/users).
import { startGameView } from '../../games/game.view.ts';
import { startPuzzleView } from '../../puzzles/puzzle.view.ts';
import { startStatView } from '../../stats/stat.view.ts';

startGameView();
startPuzzleView();
startStatView();
