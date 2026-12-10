'use strict';

(() => {
  /* ========================================================================
     Constantes de configuración y tableros base verificados
     ======================================================================== */

  const STORAGE_KEY = 'ciber_sudoku_2077_stats';

  const DIFFICULTY_META = {
    easy: { label: 'Fácil', clues: 42 },
    medium: { label: 'Medio', clues: 34 },
    hard: { label: 'Difícil', clues: 27 },
  };

  const MODE_META = {
    classic: { label: 'Clásico 9×9', shortLabel: 'CLÁSICO 9×9' },
    cube: { label: 'Modo Cubo (6 caras)', shortLabel: 'MODO CUBO' },
  };

  const CUBE_FACES = [
    { id: 'F1', name: 'Frontal' },
    { id: 'F2', name: 'Derecha' },
    { id: 'F3', name: 'Superior' },
    { id: 'F4', name: 'Izquierda' },
    { id: 'F5', name: 'Posterior' },
    { id: 'F6', name: 'Inferior' },
  ];

  // Solución canónica válida 9×9 y máscaras con solución única por dificultad
  const BASE_SOLUTION =
    '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

  const BASE_MASKS = {
    // 42 pistas iniciales (solución única verificada)
    easy:
      '110010101101110000010110110110110101000000010010011111010100001101011001111111001',
    // 34 pistas iniciales (solución única verificada)
    medium:
      '110110001010000100010100000110010100001001001101010001110110011101101010000100101',
    // 27 pistas iniciales (solución única verificada)
    hard:
      '101011001000000001010001111110001000110000000000000010101110100000011100000000110',
  };

  /* ========================================================================
     Estado global de la aplicación
     ======================================================================== */

  const state = {
    currentScreen: 'home',
    config: {
      difficulty: 'easy',
      mode: 'classic',
      startFace: 0,
    },
    session: null,
    timerId: null,
  };

  /* ========================================================================
     Referencias al DOM
     ======================================================================== */

  const dom = {
    brandHomeBtn: document.getElementById('brand-home-btn'),
    navButtons: Array.from(document.querySelectorAll('[data-nav-screen]')),
    screens: {
      home: document.getElementById('screen-home'),
      game: document.getElementById('screen-game'),
      summary: document.getElementById('screen-summary'),
    },
    headings: {
      home: document.getElementById('home-heading'),
      game: document.getElementById('game-heading'),
      summary: document.getElementById('summary-heading'),
    },

    // Pantalla 1: Inicio
    configForm: document.getElementById('config-form'),
    difficultyInputs: Array.from(document.querySelectorAll('input[name="difficulty"]')),
    modeInputs: Array.from(document.querySelectorAll('input[name="mode"]')),
    homeStatGames: document.getElementById('home-stat-games'),
    homeStatBest: document.getElementById('home-stat-best'),
    previewStage: document.getElementById('preview-stage'),
    previewModeTag: document.getElementById('preview-mode-tag'),
    previewHeading: document.getElementById('preview-heading'),
    previewDesc: document.getElementById('preview-desc'),
    classicSchematic: document.getElementById('classic-schematic'),
    cubeScene: document.getElementById('cube-scene'),
    cubeObject: document.getElementById('cube-object'),
    cubeFaceEls: Array.from(document.querySelectorAll('#cube-object .cube-face')),
    previewFaceCurrent: document.getElementById('preview-face-current'),
    previewFaceChips: Array.from(document.querySelectorAll('[data-preview-face]')),

    // Pantalla 2: Tablero
    backHomeBtn: document.getElementById('back-home-btn'),
    hudModeBadge: document.getElementById('hud-mode-badge'),
    hudDifficultyBadge: document.getElementById('hud-difficulty-badge'),
    hudProgress: document.getElementById('hud-progress'),
    hudErrors: document.getElementById('hud-errors'),
    metricErrorsBox: document.getElementById('metric-errors-box'),
    hudTimer: document.getElementById('hud-timer'),
    pauseTimerBtn: document.getElementById('pause-timer-btn'),
    pauseBtnSymbol: document.getElementById('pause-btn-symbol'),
    resumeGameBtn: document.getElementById('resume-game-btn'),
    boardPauseOverlay: document.getElementById('board-pause-overlay'),
    gameCubeBar: document.getElementById('game-cube-bar'),
    activeFaceLabel: document.getElementById('active-face-label'),
    nextFaceBtn: document.getElementById('next-face-btn'),
    cubeFaceTabs: document.getElementById('cube-face-tabs'),
    sudokuGrid: document.getElementById('sudoku-grid'),
    gameStatusMsg: document.getElementById('game-status-msg'),
    btnUndo: document.getElementById('btn-undo'),
    btnErase: document.getElementById('btn-erase'),
    btnNotes: document.getElementById('btn-notes'),
    notesStateBadge: document.getElementById('notes-state-badge'),
    btnHint: document.getElementById('btn-hint'),
    hintsCountBadge: document.getElementById('hints-count-badge'),
    numpadModeHint: document.getElementById('numpad-mode-hint'),
    numpadGrid: document.getElementById('numpad-grid'),
    finishGameBtn: document.getElementById('finish-game-btn'),
    restartSameBtn: document.getElementById('restart-same-btn'),

    // Pantalla 3: Resumen
    summaryStatusTag: document.getElementById('summary-status-tag'),
    summarySubtitle: document.getElementById('summary-subtitle'),
    summaryRankGrade: document.getElementById('summary-rank-grade'),
    summaryTime: document.getElementById('summary-time'),
    summaryMode: document.getElementById('summary-mode'),
    summaryDifficulty: document.getElementById('summary-difficulty'),
    summaryAccuracy: document.getElementById('summary-accuracy'),
    summaryErrors: document.getElementById('summary-errors'),
    summaryHints: document.getElementById('summary-hints'),
    summaryCells: document.getElementById('summary-cells'),
    summaryProgressBar: document.getElementById('summary-progress-bar'),
    summaryMoves: document.getElementById('summary-moves'),
    summaryCubeBreakdown: document.getElementById('summary-cube-breakdown'),
    summaryCubeGrid: document.getElementById('summary-cube-grid'),
    playAgainBtn: document.getElementById('play-again-btn'),
    changeConfigBtn: document.getElementById('change-config-btn'),
  };

  /* ========================================================================
     Utilidades puras (generación isomorfa de Sudoku, formato y almacenamiento)
     ======================================================================== */

  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Genera un tablero 9×9 válido aplicando transformaciones que preservan
   * las reglas del Sudoku (permutación de dígitos, bandas, pilas y transposición).
   */
  function generatePuzzleBoard(difficulty) {
    const maskStr = BASE_MASKS[difficulty] || BASE_MASKS.easy;
    const digitMap = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const bandOrder = shuffle([0, 1, 2]);
    const stackOrder = shuffle([0, 1, 2]);
    const rowOrder = bandOrder.flatMap((band) =>
      shuffle([0, 1, 2]).map((offset) => band * 3 + offset),
    );
    const colOrder = stackOrder.flatMap((stack) =>
      shuffle([0, 1, 2]).map((offset) => stack * 3 + offset),
    );
    const transpose = Math.random() < 0.5;

    const solution = new Array(81).fill(0);
    const values = new Array(81).fill(0);
    const given = new Array(81).fill(false);
    const notes = Array.from({ length: 81 }, () => new Set());
    const hinted = new Array(81).fill(false);

    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        const srcRow = rowOrder[transpose ? c : r];
        const srcCol = colOrder[transpose ? r : c];
        const srcIdx = srcRow * 9 + srcCol;
        const dstIdx = r * 9 + c;

        const baseDigit = Number(BASE_SOLUTION[srcIdx]);
        const mappedDigit = digitMap[baseDigit - 1];
        const isClue = maskStr[srcIdx] === '1';

        solution[dstIdx] = mappedDigit;
        given[dstIdx] = isClue;
        values[dstIdx] = isClue ? mappedDigit : 0;
      }
    }

    return {
      solution,
      values,
      given,
      notes,
      hinted,
      history: [],
    };
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function loadLocalStats() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { gamesPlayed: 0, bestTimeSeconds: null };
      }
      const parsed = JSON.parse(raw);
      return {
        gamesPlayed: Number.isFinite(parsed.gamesPlayed) ? parsed.gamesPlayed : 0,
        bestTimeSeconds:
          typeof parsed.bestTimeSeconds === 'number' && parsed.bestTimeSeconds >= 0
            ? parsed.bestTimeSeconds
            : null,
      };
    } catch {
      return { gamesPlayed: 0, bestTimeSeconds: null };
    }
  }

  function saveLocalStats(elapsedSeconds, completed) {
    const current = loadLocalStats();
    const updated = {
      gamesPlayed: current.gamesPlayed + 1,
      bestTimeSeconds: current.bestTimeSeconds,
    };

    if (
      completed &&
      (updated.bestTimeSeconds === null || elapsedSeconds < updated.bestTimeSeconds)
    ) {
      updated.bestTimeSeconds = elapsedSeconds;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignoramos silenciosamente si el navegador bloquea localStorage
    }
    renderHomeTelemetry();
  }

  function getRow(index) {
    return Math.floor(index / 9);
  }

  function getCol(index) {
    return index % 9;
  }

  function getBox(index) {
    return Math.floor(getRow(index) / 3) * 3 + Math.floor(getCol(index) / 3);
  }

  function isPeer(indexA, indexB) {
    if (indexA === indexB) return false;
    return (
      getRow(indexA) === getRow(indexB) ||
      getCol(indexA) === getCol(indexB) ||
      getBox(indexA) === getBox(indexB)
    );
  }

  function hasDuplicateConflict(face, index) {
    const val = face.values[index];
    if (val === 0) return false;
    for (let i = 0; i < 81; i += 1) {
      if (i !== index && face.values[i] === val && isPeer(index, i)) {
        return true;
      }
    }
    return false;
  }

  function isCellWrong(face, index) {
    const val = face.values[index];
    if (val === 0 || face.given[index]) return false;
    return val !== face.solution[index] || hasDuplicateConflict(face, index);
  }

  function countFaceSolved(face) {
    let correct = 0;
    for (let i = 0; i < 81; i += 1) {
      if (face.values[i] !== 0 && face.values[i] === face.solution[i]) {
        correct += 1;
      }
    }
    return correct;
  }

  function isFaceComplete(face) {
    return countFaceSolved(face) === 81;
  }

  /* ========================================================================
     Navegación entre las 3 pantallas
     ======================================================================== */

  function showScreen(screenName) {
    if (screenName === 'game' && !state.session) {
      startNewSession();
      return;
    }

    if (screenName === 'summary') {
      if (!state.session) {
        startNewSession({ openSummaryDirectly: true });
        return;
      }
      pauseTimerOnly();
      renderSummaryScreen();
    }

    if (screenName === 'home') {
      pauseTimerOnly();
      renderHomeTelemetry();
    }

    if (screenName === 'game' && state.session && !state.session.paused && !state.session.finished) {
      startTimer();
    }

    state.currentScreen = screenName;

    Object.entries(dom.screens).forEach(([key, section]) => {
      section.hidden = key !== screenName;
    });

    dom.navButtons.forEach((btn) => {
      const active = btn.dataset.navScreen === screenName;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    const heading = dom.headings[screenName];
    if (heading) {
      heading.focus({ preventScroll: true });
    }
  }

  /* ========================================================================
     Pantalla 1: Inicio y previsualización interactiva
     ======================================================================== */

  function renderHomeTelemetry() {
    const stats = loadLocalStats();
    dom.homeStatGames.textContent = String(stats.gamesPlayed);
    dom.homeStatBest.textContent =
      stats.bestTimeSeconds === null ? '--:--' : formatTime(stats.bestTimeSeconds);
  }

  function updateHomePreview() {
    const isCube = state.config.mode === 'cube';
    const face = CUBE_FACES[state.config.startFace];

    dom.previewStage.dataset.previewMode = state.config.mode;
    dom.classicSchematic.hidden = isCube;
    dom.cubeScene.hidden = !isCube;

    if (isCube) {
      dom.previewModeTag.textContent = 'VISTA PREVIA // MODO CUBO 3D';
      dom.previewHeading.textContent = 'Cubo táctico multicara';
      dom.previewDesc.textContent =
        'Alterna entre las 6 caras del cubo en cualquier momento sin perder notas ni historial.';
    } else {
      dom.previewModeTag.textContent = 'VISTA PREVIA // CLÁSICO 9×9';
      dom.previewHeading.textContent = 'Matriz táctica 9×9';
      dom.previewDesc.textContent =
        'Cuadrícula única semántica en HTML Grid con resaltado de fila, columna, bloque y validación.';
    }

    dom.cubeObject.dataset.activeFace = String(state.config.startFace);
    dom.previewFaceCurrent.textContent = `${face.id} · ${face.name}`;

    // Destaca visualmente la cara seleccionada en el cubo 3D
    const faceOrderInDom = [0, 1, 2, 3, 4, 5];
    dom.cubeFaceEls.forEach((el, idx) => {
      el.classList.toggle('is-highlighted', faceOrderInDom[idx] === state.config.startFace);
    });

    dom.previewFaceChips.forEach((chip) => {
      const chipIdx = Number(chip.dataset.previewFace);
      const selected = chipIdx === state.config.startFace;
      chip.classList.toggle('is-selected', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
  }

  /* ========================================================================
     Ciclo de vida de partida y cronómetro
     ======================================================================== */

  function createSession(config) {
    const faceList =
      config.mode === 'cube'
        ? CUBE_FACES.map((meta) => ({
            id: meta.id,
            name: meta.name,
            ...generatePuzzleBoard(config.difficulty),
          }))
        : [
            {
              id: 'CL',
              name: 'Clásico',
              ...generatePuzzleBoard(config.difficulty),
            },
          ];

    const startFace = config.mode === 'cube' ? config.startFace : 0;
    const firstEmpty = faceList[startFace].values.findIndex((v) => v === 0);

    return {
      difficulty: config.difficulty,
      mode: config.mode,
      faces: faceList,
      activeFaceIndex: startFace,
      selectedCell: firstEmpty >= 0 ? firstEmpty : 0,
      notesMode: false,
      elapsedSeconds: 0,
      paused: false,
      errors: 0,
      hintsUsed: 0,
      totalMoves: 0,
      validMoves: 0,
      completed: false,
      finished: false,
      recordedInStorage: false,
    };
  }

  function startNewSession(options = {}) {
    stopTimer();
    state.session = createSession(state.config);
    buildBoardGridDom();
    buildNumpadDom();
    renderGameScreen();
    setStatusMessage(
      state.session.mode === 'cube'
        ? `Modo Cubo desplegado en ${getActiveFace().id} (${getActiveFace().name}). Selecciona una celda.`
        : 'Tablero calibrado. Selecciona una celda vacía y elige un dígito del 1 al 9.',
      'normal',
    );

    if (options.openSummaryDirectly) {
      state.session.finished = true;
      showScreen('summary');
      return;
    }

    showScreen('game');
    startTimer();
  }

  function getActiveFace() {
    return state.session.faces[state.session.activeFaceIndex];
  }

  function startTimer() {
    stopTimer();
    state.timerId = window.setInterval(() => {
      if (!state.session || state.session.paused || state.session.finished) return;
      state.session.elapsedSeconds += 1;
      dom.hudTimer.textContent = formatTime(state.session.elapsedSeconds);
    }, 1000);
  }

  function pauseTimerOnly() {
    stopTimer();
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function togglePause(forcePaused) {
    if (!state.session || state.session.finished) return;
    const nextPaused = typeof forcePaused === 'boolean' ? forcePaused : !state.session.paused;
    state.session.paused = nextPaused;
    dom.boardPauseOverlay.hidden = !nextPaused;
    dom.pauseTimerBtn.setAttribute('aria-pressed', String(nextPaused));
    dom.pauseTimerBtn.setAttribute(
      'aria-label',
      nextPaused ? 'Reanudar cronómetro' : 'Pausar cronómetro',
    );
    dom.pauseBtnSymbol.textContent = nextPaused ? '▶' : 'II';

    if (nextPaused) {
      stopTimer();
      setStatusMessage('Partida en pausa. Pulsa Reanudar para continuar.', 'normal');
    } else {
      startTimer();
      setStatusMessage('Cronómetro reanudado.', 'normal');
    }
  }

  /* ========================================================================
     Pantalla 2: Renderizado del tablero semántico 9×9 y controles
     ======================================================================== */

  function buildBoardGridDom() {
    dom.sudokuGrid.innerHTML = '';

    for (let r = 0; r < 9; r += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'sudoku-row';
      rowEl.setAttribute('role', 'row');

      for (let c = 0; c < 9; c += 1) {
        const idx = r * 9 + c;
        const cellBtn = document.createElement('button');
        cellBtn.type = 'button';
        cellBtn.className = 'sudoku-cell';
        cellBtn.setAttribute('role', 'gridcell');
        cellBtn.dataset.index = String(idx);
        cellBtn.dataset.row = String(r + 1);
        cellBtn.dataset.col = String(c + 1);
        rowEl.appendChild(cellBtn);
      }

      dom.sudokuGrid.appendChild(rowEl);
    }
  }

  function buildNumpadDom() {
    dom.numpadGrid.innerHTML = '';
    for (let digit = 1; digit <= 9; digit += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.dataset.digit = String(digit);
      btn.setAttribute('aria-label', `Ingresar número ${digit}`);
      btn.innerHTML = `
        <span class="num-btn-digit">${digit}</span>
        <span class="num-btn-left" data-digit-left="${digit}">9 rest.</span>
      `;
      dom.numpadGrid.appendChild(btn);
    }
  }

  function renderGameScreen() {
    if (!state.session) return;

    const session = state.session;
    const face = getActiveFace();

    dom.hudModeBadge.textContent = MODE_META[session.mode].shortLabel;
    dom.hudDifficultyBadge.textContent = DIFFICULTY_META[session.difficulty].label.toUpperCase();
    dom.hudTimer.textContent = formatTime(session.elapsedSeconds);
    dom.hudErrors.textContent = String(session.errors);
    dom.metricErrorsBox.classList.toggle('has-errors', session.errors > 0);

    const solvedNow = countFaceSolved(face);
    dom.hudProgress.textContent = `${solvedNow}/81`;

    // Estado del botón Notas y Pistas
    dom.btnNotes.setAttribute('aria-pressed', String(session.notesMode));
    dom.notesStateBadge.textContent = session.notesMode ? 'ON' : 'OFF';
    dom.numpadModeHint.textContent = session.notesMode ? 'Modo Notas activo' : 'Entrada directa';
    dom.hintsCountBadge.textContent = String(session.hintsUsed);

    // Pausa
    dom.boardPauseOverlay.hidden = !session.paused;
    dom.pauseTimerBtn.setAttribute('aria-pressed', String(session.paused));
    dom.pauseBtnSymbol.textContent = session.paused ? '▶' : 'II';

    // Selector de caras en Modo Cubo
    renderCubeBar();
    renderGridCells();
    renderNumpadCounts();
  }

  function renderCubeBar() {
    const session = state.session;
    const isCube = session.mode === 'cube';
    dom.gameCubeBar.hidden = !isCube;
    if (!isCube) return;

    const activeFace = getActiveFace();
    dom.activeFaceLabel.textContent = `Cara ${activeFace.id} · ${activeFace.name}`;

    dom.cubeFaceTabs.innerHTML = '';
    session.faces.forEach((face, idx) => {
      const solved = countFaceSolved(face);
      const complete = solved === 81;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `cube-tab${complete ? ' is-face-complete' : ''}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(idx === session.activeFaceIndex));
      tab.dataset.faceIndex = String(idx);
      tab.innerHTML = `
        <span class="cube-tab-code">${face.id} · ${face.name}</span>
        <span class="cube-tab-meta">${solved}/81${complete ? ' ✓' : ''}</span>
      `;
      dom.cubeFaceTabs.appendChild(tab);
    });
  }

  function renderGridCells() {
    const session = state.session;
    const face = getActiveFace();
    const selectedIdx = session.selectedCell;
    const selectedValue = selectedIdx !== null ? face.values[selectedIdx] : 0;

    const cellButtons = dom.sudokuGrid.querySelectorAll('.sudoku-cell');
    cellButtons.forEach((cellEl) => {
      const idx = Number(cellEl.dataset.index);
      const val = face.values[idx];
      const isGiven = face.given[idx];
      const isSelected = idx === selectedIdx;
      const peer = selectedIdx !== null && isPeer(selectedIdx, idx);
      const sameVal = selectedValue !== 0 && val === selectedValue && idx !== selectedIdx;
      const wrong = isCellWrong(face, idx);
      const hinted = face.hinted[idx] && val === face.solution[idx];

      cellEl.className = 'sudoku-cell';
      if (isGiven) cellEl.classList.add('is-given');
      if (peer) cellEl.classList.add('is-peer');
      if (sameVal) cellEl.classList.add('is-same-value');
      if (hinted) cellEl.classList.add('is-hint');
      if (wrong) cellEl.classList.add('is-error');
      if (isSelected) cellEl.classList.add('is-selected');

      cellEl.setAttribute('aria-selected', String(isSelected));
      cellEl.tabIndex = isSelected ? 0 : -1;

      const rowNum = getRow(idx) + 1;
      const colNum = getCol(idx) + 1;

      if (val !== 0) {
        cellEl.textContent = String(val);
        let statusDesc = isGiven ? 'celda fija' : 'ingresado';
        if (hinted) statusDesc = 'pista';
        if (wrong) statusDesc = 'conflicto detectado';
        cellEl.setAttribute(
          'aria-label',
          `Fila ${rowNum}, Columna ${colNum}, valor ${val}, ${statusDesc}`,
        );
      } else if (face.notes[idx].size > 0) {
        const notesList = Array.from(face.notes[idx]).sort((a, b) => a - b);
        const notesGrid = document.createElement('span');
        notesGrid.className = 'cell-notes';
        notesGrid.setAttribute('aria-hidden', 'true');
        for (let n = 1; n <= 9; n += 1) {
          const noteSpan = document.createElement('span');
          noteSpan.className = 'cell-note';
          noteSpan.textContent = face.notes[idx].has(n) ? String(n) : '';
          notesGrid.appendChild(noteSpan);
        }
        cellEl.innerHTML = '';
        cellEl.appendChild(notesGrid);
        cellEl.setAttribute(
          'aria-label',
          `Fila ${rowNum}, Columna ${colNum}, vacía, notas ${notesList.join(', ')}`,
        );
      } else {
        cellEl.textContent = '';
        cellEl.setAttribute('aria-label', `Fila ${rowNum}, Columna ${colNum}, vacía`);
      }
    });
  }

  function renderNumpadCounts() {
    const face = getActiveFace();
    const counts = new Array(10).fill(0);

    for (let i = 0; i < 81; i += 1) {
      const val = face.values[i];
      if (val >= 1 && val <= 9 && val === face.solution[i]) {
        counts[val] += 1;
      }
    }

    const buttons = dom.numpadGrid.querySelectorAll('.num-btn');
    buttons.forEach((btn) => {
      const digit = Number(btn.dataset.digit);
      const remaining = Math.max(0, 9 - counts[digit]);
      const leftLabel = btn.querySelector('[data-digit-left]');
      if (leftLabel) {
        leftLabel.textContent = remaining === 0 ? 'OK' : `${remaining} rest.`;
      }
      btn.classList.toggle('is-complete', remaining === 0);
      btn.setAttribute(
        'aria-label',
        `Número ${digit}, faltan ${remaining} por colocar en el tablero`,
      );
    });
  }

  function setStatusMessage(message, tone = 'normal') {
    dom.gameStatusMsg.textContent = message;
    dom.gameStatusMsg.classList.remove('is-alert', 'is-success');
    if (tone === 'alert') {
      dom.gameStatusMsg.classList.add('is-alert');
    } else if (tone === 'success') {
      dom.gameStatusMsg.classList.add('is-success');
    }
  }

  /* ========================================================================
     Acciones de juego (entrada numérica, notas, borrar, deshacer, pista)
     ======================================================================== */

  function selectCell(index, focusElement = false) {
    if (!state.session || state.session.paused) return;
    const bounded = Math.max(0, Math.min(80, index));
    state.session.selectedCell = bounded;
    renderGridCells();
    if (focusElement) {
      const target = dom.sudokuGrid.querySelector(`[data-index="${bounded}"]`);
      if (target) target.focus();
    }
  }

  function pushHistory(face, index) {
    face.history.push({
      index,
      prevValue: face.values[index],
      prevNotes: Array.from(face.notes[index]),
      prevHinted: face.hinted[index],
    });
    if (face.history.length > 200) {
      face.history.shift();
    }
  }

  function clearDigitFromPeerNotes(face, index, digit) {
    for (let i = 0; i < 81; i += 1) {
      if (isPeer(index, i)) {
        face.notes[i].delete(digit);
      }
    }
  }

  function applyDigit(digit) {
    if (!state.session || state.session.paused || state.session.finished) return;
    const session = state.session;
    const face = getActiveFace();
    const idx = session.selectedCell;

    if (idx === null) {
      setStatusMessage('Primero selecciona una celda en el tablero.', 'normal');
      return;
    }

    if (face.given[idx]) {
      setStatusMessage('Celda fija del protocolo: no se puede sobrescribir.', 'alert');
      return;
    }

    if (session.notesMode) {
      if (face.values[idx] !== 0) {
        setStatusMessage('Borra el valor de la celda antes de anotar candidatos.', 'normal');
        return;
      }
      pushHistory(face, idx);
      if (face.notes[idx].has(digit)) {
        face.notes[idx].delete(digit);
        setStatusMessage(`Nota ${digit} retirada en F${getRow(idx) + 1}·C${getCol(idx) + 1}.`, 'normal');
      } else {
        face.notes[idx].add(digit);
        setStatusMessage(`Nota ${digit} agregada en F${getRow(idx) + 1}·C${getCol(idx) + 1}.`, 'normal');
      }
      renderGameScreen();
      return;
    }

    if (face.values[idx] === digit) {
      return;
    }

    pushHistory(face, idx);
    face.values[idx] = digit;
    face.notes[idx].clear();
    face.hinted[idx] = false;
    session.totalMoves += 1;

    const isValid = digit === face.solution[idx];
    if (isValid) {
      session.validMoves += 1;
      clearDigitFromPeerNotes(face, idx, digit);
      setStatusMessage(
        `Valor ${digit} validado en F${getRow(idx) + 1}·C${getCol(idx) + 1}.`,
        'success',
      );
    } else {
      session.errors += 1;
      setStatusMessage(
        `Conflicto lógico en F${getRow(idx) + 1}·C${getCol(idx) + 1}: el ${digit} no encaja aquí.`,
        'alert',
      );
    }

    renderGameScreen();
    checkBoardCompletion();
  }

  function eraseSelectedCell() {
    if (!state.session || state.session.paused || state.session.finished) return;
    const face = getActiveFace();
    const idx = state.session.selectedCell;
    if (idx === null) return;

    if (face.given[idx]) {
      setStatusMessage('No puedes borrar una celda fija inicial.', 'alert');
      return;
    }

    if (face.values[idx] === 0 && face.notes[idx].size === 0) {
      setStatusMessage('La celda seleccionada ya está vacía.', 'normal');
      return;
    }

    pushHistory(face, idx);
    face.values[idx] = 0;
    face.notes[idx].clear();
    face.hinted[idx] = false;
    setStatusMessage(`Celda F${getRow(idx) + 1}·C${getCol(idx) + 1} borrada.`, 'normal');
    renderGameScreen();
  }

  function undoLastMove() {
    if (!state.session || state.session.paused || state.session.finished) return;
    const face = getActiveFace();

    if (face.history.length === 0) {
      setStatusMessage('No hay movimientos recientes para deshacer en esta cara.', 'normal');
      return;
    }

    const snapshot = face.history.pop();
    face.values[snapshot.index] = snapshot.prevValue;
    face.notes[snapshot.index] = new Set(snapshot.prevNotes);
    face.hinted[snapshot.index] = snapshot.prevHinted;
    state.session.selectedCell = snapshot.index;

    setStatusMessage(
      `Movimiento revertido en F${getRow(snapshot.index) + 1}·C${getCol(snapshot.index) + 1}.`,
      'normal',
    );
    renderGameScreen();
  }

  function toggleNotesMode() {
    if (!state.session || state.session.paused || state.session.finished) return;
    state.session.notesMode = !state.session.notesMode;
    setStatusMessage(
      state.session.notesMode
        ? 'Modo Notas activado: marca posibles candidatos por celda.'
        : 'Modo Notas desactivado: entrada directa de números.',
      'normal',
    );
    renderGameScreen();
  }

  function applyHint() {
    if (!state.session || state.session.paused || state.session.finished) return;
    const session = state.session;
    const face = getActiveFace();

    let targetIdx = session.selectedCell;
    if (
      targetIdx === null ||
      face.given[targetIdx] ||
      face.values[targetIdx] === face.solution[targetIdx]
    ) {
      targetIdx = face.values.findIndex((val, idx) => !face.given[idx] && val !== face.solution[idx]);
    }

    if (targetIdx === -1) {
      setStatusMessage('Esta cara ya está completamente resuelta.', 'success');
      return;
    }

    pushHistory(face, targetIdx);
    const answer = face.solution[targetIdx];
    face.values[targetIdx] = answer;
    face.notes[targetIdx].clear();
    face.hinted[targetIdx] = true;
    session.selectedCell = targetIdx;
    session.hintsUsed += 1;
    clearDigitFromPeerNotes(face, targetIdx, answer);

    setStatusMessage(
      `Pista inyectada en F${getRow(targetIdx) + 1}·C${getCol(targetIdx) + 1}: valor ${answer}.`,
      'success',
    );
    renderGameScreen();
    checkBoardCompletion();
  }

  function switchCubeFace(faceIndex) {
    if (!state.session || state.session.mode !== 'cube') return;
    const totalFaces = state.session.faces.length;
    const nextIdx = ((faceIndex % totalFaces) + totalFaces) % totalFaces;
    state.session.activeFaceIndex = nextIdx;

    const nextFace = getActiveFace();
    const firstEmpty = nextFace.values.findIndex((v) => v === 0);
    state.session.selectedCell = firstEmpty >= 0 ? firstEmpty : 0;

    setStatusMessage(`Cambiado a cara ${nextFace.id} (${nextFace.name}).`, 'normal');
    renderGameScreen();
  }

  function checkBoardCompletion() {
    const session = state.session;
    if (!session) return;

    const allComplete = session.faces.every((face) => isFaceComplete(face));
    if (allComplete) {
      finalizeSession(true);
      return;
    }

    if (session.mode === 'cube' && isFaceComplete(getActiveFace())) {
      const doneFace = getActiveFace();
      setStatusMessage(
        `¡Cara ${doneFace.id} (${doneFace.name}) completada! Rota a otra cara para continuar el cubo.`,
        'success',
      );
    }
  }

  function finalizeSession(autoCompleted) {
    if (!state.session) return;
    stopTimer();
    const session = state.session;
    const allComplete = session.faces.every((face) => isFaceComplete(face));

    session.completed = autoCompleted || allComplete;
    session.finished = true;

    if (!session.recordedInStorage) {
      saveLocalStats(session.elapsedSeconds, session.completed);
      session.recordedInStorage = true;
    }

    showScreen('summary');
  }

  /* ========================================================================
     Pantalla 3: Resumen y estadísticas de sesión
     ======================================================================== */

  function computeAccuracy(session) {
    if (session.totalMoves === 0) {
      return session.errors === 0 ? 100 : 0;
    }
    return Math.round((session.validMoves / session.totalMoves) * 100);
  }

  function computeRank(session, accuracy, completionRatio) {
    if (session.completed && session.errors === 0 && session.hintsUsed === 0) return 'S';
    if (completionRatio >= 0.8 && accuracy >= 85) return 'A';
    if (completionRatio >= 0.45 && accuracy >= 65) return 'B';
    return 'C';
  }

  function renderSummaryScreen() {
    const session = state.session;
    if (!session) return;

    const totalCells = session.faces.length * 81;
    const solvedCells = session.faces.reduce((sum, face) => sum + countFaceSolved(face), 0);
    const completionRatio = totalCells > 0 ? solvedCells / totalCells : 0;
    const completionPercent = Math.round(completionRatio * 100);
    const accuracy = computeAccuracy(session);
    const rank = computeRank(session, accuracy, completionRatio);

    dom.summaryStatusTag.textContent = session.completed
      ? 'PROTOCOLO COMPLETADO // 100%'
      : 'SESIÓN FINALIZADA // REPORTE';
    dom.summarySubtitle.textContent = session.completed
      ? 'Sincronización lógica perfecta. Todas las celdas fueron validadas sin inconsistencias.'
      : `Avance registrado del ${completionPercent}%. Puedes iniciar una nueva partida o ajustar la configuración.`;

    dom.summaryRankGrade.textContent = rank;
    dom.summaryTime.textContent = formatTime(session.elapsedSeconds);
    dom.summaryMode.textContent = MODE_META[session.mode].label;
    dom.summaryDifficulty.textContent = DIFFICULTY_META[session.difficulty].label;
    dom.summaryAccuracy.textContent = `${accuracy}%`;
    dom.summaryErrors.textContent = String(session.errors);
    dom.summaryHints.textContent = String(session.hintsUsed);
    dom.summaryCells.textContent = `${solvedCells} / ${totalCells} (${completionPercent}%)`;
    dom.summaryProgressBar.style.width = `${completionPercent}%`;
    dom.summaryMoves.textContent = String(session.totalMoves);

    const isCube = session.mode === 'cube';
    dom.summaryCubeBreakdown.hidden = !isCube;
    if (isCube) {
      dom.summaryCubeGrid.innerHTML = '';
      session.faces.forEach((face) => {
        const solved = countFaceSolved(face);
        const pct = Math.round((solved / 81) * 100);
        const item = document.createElement('div');
        item.className = 'breakdown-item';
        item.innerHTML = `
          <div class="breakdown-item-top">
            <span class="breakdown-item-name">${face.id} · ${face.name}</span>
            <span class="breakdown-item-score">${solved}/81</span>
          </div>
          <div class="breakdown-item-bar" aria-hidden="true">
            <span style="width: ${pct}%"></span>
          </div>
        `;
        dom.summaryCubeGrid.appendChild(item);
      });
    }
  }

  /* ========================================================================
     Eventos e interacción por teclado y ratón
     ======================================================================== */

  function bindEvents() {
    // Cabecera y navegación
    dom.brandHomeBtn.addEventListener('click', () => showScreen('home'));

    dom.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.navScreen;
        if (target === 'summary' && state.session && !state.session.finished) {
          finalizeSession(false);
          return;
        }
        showScreen(target);
      });
    });

    // Pantalla 1: Configuración y previsualización
    dom.difficultyInputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (input.checked) {
          state.config.difficulty = input.value;
        }
      });
    });

    dom.modeInputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (input.checked) {
          state.config.mode = input.value;
          updateHomePreview();
        }
      });
    });

    dom.previewFaceChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.config.startFace = Number(chip.dataset.previewFace);
        state.config.mode = 'cube';
        const cubeRadio = dom.modeInputs.find((radio) => radio.value === 'cube');
        if (cubeRadio) cubeRadio.checked = true;
        updateHomePreview();
      });
    });

    dom.configForm.addEventListener('submit', (event) => {
      event.preventDefault();
      startNewSession();
    });

    // Pantalla 2: Tablero y herramientas
    dom.backHomeBtn.addEventListener('click', () => showScreen('home'));
    dom.pauseTimerBtn.addEventListener('click', () => togglePause());
    dom.resumeGameBtn.addEventListener('click', () => togglePause(false));

    dom.nextFaceBtn.addEventListener('click', () => {
      if (!state.session) return;
      switchCubeFace(state.session.activeFaceIndex + 1);
    });

    dom.cubeFaceTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.cube-tab');
      if (!tab) return;
      switchCubeFace(Number(tab.dataset.faceIndex));
    });

    dom.sudokuGrid.addEventListener('click', (event) => {
      const cell = event.target.closest('.sudoku-cell');
      if (!cell) return;
      selectCell(Number(cell.dataset.index), false);
    });

    dom.numpadGrid.addEventListener('click', (event) => {
      const btn = event.target.closest('.num-btn');
      if (!btn) return;
      applyDigit(Number(btn.dataset.digit));
    });

    dom.btnUndo.addEventListener('click', undoLastMove);
    dom.btnErase.addEventListener('click', eraseSelectedCell);
    dom.btnNotes.addEventListener('click', toggleNotesMode);
    dom.btnHint.addEventListener('click', applyHint);

    dom.finishGameBtn.addEventListener('click', () => finalizeSession(false));
    dom.restartSameBtn.addEventListener('click', () => startNewSession());

    // Pantalla 3: Resumen
    dom.playAgainBtn.addEventListener('click', () => startNewSession());
    dom.changeConfigBtn.addEventListener('click', () => showScreen('home'));

    // Atajos de teclado accesibles en la Pantalla 2
    document.addEventListener('keydown', (event) => {
      if (state.currentScreen !== 'game' || !state.session || state.session.paused) return;

      const idx = state.session.selectedCell ?? 0;
      const row = getRow(idx);
      const col = getCol(idx);

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        selectCell(((row + 8) % 9) * 9 + col, true);
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        selectCell(((row + 1) % 9) * 9 + col, true);
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        selectCell(row * 9 + ((col + 8) % 9), true);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        selectCell(row * 9 + ((col + 1) % 9), true);
        return;
      }

      if (/^[1-9]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        applyDigit(Number(event.key));
        return;
      }

      if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
        event.preventDefault();
        eraseSelectedCell();
        return;
      }

      if ((event.key === 'z' || event.key === 'Z') && (event.ctrlKey || event.metaKey || !event.altKey)) {
        event.preventDefault();
        undoLastMove();
        return;
      }

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        toggleNotesMode();
        return;
      }

      if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        applyHint();
      }
    });
  }

  /* ========================================================================
     Inicialización
     ======================================================================== */

  function init() {
    bindEvents();
    renderHomeTelemetry();
    updateHomePreview();
    showScreen('home');
  }

  init();
})();
