/**
 * Turing Machine Simulator — UI Controller
 * Handles DOM rendering, animations, state diagram, and user interactions.
 */

(function () {
  'use strict';

  // ============ State ============
  let tm = null; // TuringMachine instance
  let isRunning = false;
  let runInterval = null;
  let speed = 500; // ms between steps
  let cinematicMode = false;

  // ============ DOM Elements ============
  const dom = {};

  function cacheDom() {
    dom.presetSelect = document.getElementById('presetSelect');
    dom.presetDescription = document.getElementById('presetDescription');
    dom.ruleEditor = document.getElementById('ruleEditor');
    dom.validationMsg = document.getElementById('validationMsg');
    dom.tapeInput = document.getElementById('tapeInput');
    dom.loadBtn = document.getElementById('loadBtn');
    dom.playBtn = document.getElementById('playBtn');
    dom.stepBtn = document.getElementById('stepBtn');
    dom.resetBtn = document.getElementById('resetBtn');
    dom.speedSlider = document.getElementById('speedSlider');
    dom.speedValue = document.getElementById('speedValue');
    dom.tapeCells = document.getElementById('tapeCells');
    dom.tapeViewport = document.getElementById('tapeViewport');
    dom.stepCounter = document.getElementById('stepCounter');
    dom.currentStateDisplay = document.getElementById('currentStateDisplay');
    dom.headSymbol = document.getElementById('headSymbol');
    dom.diagramCanvas = document.getElementById('diagramCanvas');
    dom.logContainer = document.getElementById('logContainer');
    dom.machineResult = document.getElementById('machineResult');
    dom.resultHint = document.getElementById('resultHint');
    dom.helpToggle = document.getElementById('helpToggle');
    dom.helpContent = document.getElementById('helpContent');
    dom.cinematicToggle = document.getElementById('cinematicToggle');
    dom.rulesPanel = document.getElementById('rulesPanel');
    dom.tapePanel = document.getElementById('tapePanel');
    dom.controlsPanel = document.getElementById('controlsPanel');
    dom.diagramPanel = document.getElementById('diagramPanel');
    dom.logPanel = document.getElementById('logPanel');
    dom.statusPanel = document.getElementById('statusPanel');
  }

  // ============ Initialization ============
  function init() {
    cacheDom();
    tm = new TuringMachine();

    // Event listeners
    dom.presetSelect.addEventListener('change', onPresetChange);
    dom.loadBtn.addEventListener('click', onLoad);
    dom.playBtn.addEventListener('click', onPlayPause);
    dom.stepBtn.addEventListener('click', onStep);
    dom.resetBtn.addEventListener('click', onReset);
    dom.speedSlider.addEventListener('input', onSpeedChange);
    dom.helpToggle.addEventListener('click', toggleHelp);
    if (dom.cinematicToggle) {
      dom.cinematicToggle.addEventListener('change', onCinematicToggle);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);
    wireButtonSprings();

    // Load first preset
    loadPreset('binaryIncrement');

    // Initial render
    onLoad();
  }

  // ============ Presets ============
  function onPresetChange() {
    const key = dom.presetSelect.value;
    if (key && PRESETS[key]) {
      loadPreset(key);
      onLoad();
    }
  }

  function loadPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;

    dom.presetSelect.value = key;
    dom.presetDescription.textContent = preset.description;
    dom.ruleEditor.value = preset.rules;
    dom.tapeInput.value = preset.input;
  }

  // ============ Load / Validate ============
  function onLoad() {
    stopRunning();
    setButtonBusy(dom.loadBtn, true);

    const rulesText = dom.ruleEditor.value;
    const result = tm.loadRules(rulesText);

    if (!result.success) {
      showValidation('error', result.errors.map(e => `Line ${e.line}: ${e.message}`).join('\n'));
      disableControls(true);
      setButtonBusy(dom.loadBtn, false);
      return;
    }

    showValidation('success', `✓ ${tm.transitions.size} transitions loaded · ${tm.states.size} states · Start: ${tm.startState}`);

    const input = dom.tapeInput.value;
    tm.setInput(input);

    disableControls(false);
    renderTape();
    renderDiagram();
    renderLog();
    updateStatus();
    hideResult();
    updatePanelHighlights();
    setButtonBusy(dom.loadBtn, false);
  }

  function showValidation(type, msg) {
    dom.validationMsg.className = `validation-msg show ${type}`;
    dom.validationMsg.textContent = msg;
  }

  function disableControls(disabled) {
    dom.playBtn.disabled = disabled;
    dom.stepBtn.disabled = disabled;
    dom.resetBtn.disabled = disabled;
  }

  function setButtonBusy(button, isBusy) {
    if (!button) return;
    button.classList.toggle('is-busy', isBusy);
  }

  function wireButtonSprings() {
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach((btn) => {
      btn.addEventListener('pointerdown', () => {
        btn.classList.remove('spring-press');
        void btn.offsetWidth;
        btn.classList.add('spring-press');
      });
      btn.addEventListener('animationend', () => {
        btn.classList.remove('spring-press');
      });
    });
  }

  function onCinematicToggle() {
    cinematicMode = !!dom.cinematicToggle?.checked;
    document.body.classList.toggle('cinematic-mode', cinematicMode);
  }

  function updatePanelHighlights() {
    const panels = [
      dom.rulesPanel,
      dom.tapePanel,
      dom.controlsPanel,
      dom.diagramPanel,
      dom.logPanel,
      dom.statusPanel
    ];
    panels.forEach((panel) => panel?.classList.remove('is-active-panel'));

    if (tm.halted) {
      dom.statusPanel?.classList.add('is-active-panel');
      return;
    }

    dom.tapePanel?.classList.add('is-active-panel');
    dom.controlsPanel?.classList.add('is-active-panel');
    dom.diagramPanel?.classList.add('is-active-panel');
    if (isRunning) {
      dom.logPanel?.classList.add('is-active-panel');
    }
  }

  // ============ Tape Rendering ============
  function renderTape() {
    const prevActiveCell = dom.tapeCells.querySelector('.tape-cell.active');
    const prevCenterX = prevActiveCell
      ? prevActiveCell.getBoundingClientRect().left + prevActiveCell.getBoundingClientRect().width / 2
      : null;

    const snapshot = tm.getSnapshot();
    const tape = snapshot.tape;
    const head = snapshot.headPosition;

    // Add extra blank cells for visual context
    const padLeft = 3;
    const padRight = 3;
    const displayTape = [];
    const startIdx = -padLeft;

    for (let i = startIdx; i < tape.length + padRight; i++) {
      if (i < 0 || i >= tape.length) {
        displayTape.push({ symbol: '_', index: i, isBlank: true });
      } else {
        displayTape.push({ symbol: tape[i], index: i, isBlank: tape[i] === tm.blankSymbol });
      }
    }

    let html = '';
    displayTape.forEach(cell => {
      const isActive = cell.index === head;
      const classes = ['tape-cell'];
      if (cell.isBlank || cell.symbol === '_') classes.push('blank');
      if (isActive) classes.push('active');

      html += `<div class="${classes.join(' ')}" data-index="${cell.index}">
        ${cell.symbol}
        <span class="tape-index">${cell.index}</span>
      </div>`;
    });

    dom.tapeCells.innerHTML = html;

    // FLIP animation for tape sliding + keep active cell centered
    requestAnimationFrame(() => {
      const activeCell = dom.tapeCells.querySelector('.tape-cell.active');
      if (activeCell) {
        const activeRect = activeCell.getBoundingClientRect();
        const newCenterX = activeRect.left + activeRect.width / 2;

        if (prevCenterX !== null) {
          const deltaX = prevCenterX - newCenterX;
          if (Math.abs(deltaX) > 0.5) {
            dom.tapeCells.style.transition = 'none';
            dom.tapeCells.style.transform = `translateX(${deltaX}px)`;
            dom.tapeCells.getBoundingClientRect();
            dom.tapeCells.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
            dom.tapeCells.style.transform = 'translateX(0px)';
          }
        }

        activeCell.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  function flashWrittenCell() {
    const activeCell = dom.tapeCells.querySelector('.tape-cell.active');
    if (activeCell) {
      activeCell.classList.add('written');
      setTimeout(() => activeCell.classList.remove('written'), 450);
    }
  }

  // ============ Controls ============
  function onStep() {
    if (tm.halted) return;

    const result = tm.step();
    if (!result) return;

    renderTape();
    if (result.writeSymbol !== result.readSymbol) {
      flashWrittenCell();
    }
    appendLogEntry(result);
    updateStatus();
    renderDiagram();

    if (result.halted) {
      stopRunning();
      showResult(result.accepted);
      dom.playBtn.disabled = true;
      dom.stepBtn.disabled = true;
    }
    updatePanelHighlights();
  }

  function onPlayPause() {
    if (isRunning) {
      stopRunning();
    } else {
      startRunning();
    }
  }

  function startRunning() {
    if (tm.halted) return;
    isRunning = true;
    dom.playBtn.innerHTML = 'Pause';
    dom.playBtn.classList.remove('btn-primary');
    dom.playBtn.classList.add('btn-secondary');
    dom.stepBtn.disabled = true;
    updatePanelHighlights();

    runInterval = setInterval(() => {
      onStep();
      if (tm.halted) {
        stopRunning();
      }
    }, speed);
  }

  function stopRunning() {
    isRunning = false;
    if (runInterval) {
      clearInterval(runInterval);
      runInterval = null;
    }
    dom.playBtn.innerHTML = 'Play';
    dom.playBtn.classList.add('btn-primary');
    dom.playBtn.classList.remove('btn-secondary');
    if (!tm.halted) {
      dom.stepBtn.disabled = false;
    }
    updatePanelHighlights();
  }

  function onReset() {
    stopRunning();
    tm.reset();
    renderTape();
    renderLog();
    updateStatus();
    renderDiagram();
    hideResult();
    disableControls(false);
    updatePanelHighlights();
  }

  function onSpeedChange() {
    const val = parseInt(dom.speedSlider.value);
    // Map slider (1–100) to delay (1000ms – 50ms), exponential curve
    speed = Math.round(1050 - val * 10);
    if (speed < 50) speed = 50;

    const stepsPerSec = (1000 / speed).toFixed(1);
    dom.speedValue.textContent = `${stepsPerSec}/s`;

    if (isRunning) {
      stopRunning();
      startRunning();
    }
  }

  // ============ Status Display ============
  function updateStatus() {
    const snapshot = tm.getSnapshot();
    dom.stepCounter.textContent = snapshot.stepCount;
    dom.currentStateDisplay.textContent = snapshot.currentState;
    dom.headSymbol.textContent = snapshot.tape[snapshot.headPosition] || '_';

    dom.currentStateDisplay.className = 'value state-name';
    if (snapshot.halted) {
      if (snapshot.accepted) {
        dom.currentStateDisplay.classList.add('accepted');
      } else {
        dom.currentStateDisplay.classList.add('rejected');
      }
    }
  }

  function showResult(accepted) {
    dom.machineResult.className = `machine-result show ${accepted ? 'accepted' : 'rejected'}`;
    dom.machineResult.textContent = accepted ? '✓ ACCEPTED' : '✗ REJECTED';
    if (dom.resultHint) dom.resultHint.style.display = 'none';
  }

  function hideResult() {
    dom.machineResult.className = 'machine-result';
    dom.machineResult.textContent = '';
    if (dom.resultHint) dom.resultHint.style.display = '';
  }

  // ============ Execution Log ============
  function renderLog() {
    dom.logContainer.innerHTML = '<div class="log-empty">Execute steps to see the computation trace</div>';
  }

  function appendLogEntry(step) {
    // Remove empty message
    const empty = dom.logContainer.querySelector('.log-empty');
    if (empty) empty.remove();

    const entry = document.createElement('div');
    entry.className = 'log-entry' + (step.halted ? ` halt-entry ${step.accepted ? 'accept' : 'reject'}` : '');

    const prevLatest = dom.logContainer.querySelector('.log-entry.latest');
    if (prevLatest) prevLatest.classList.remove('latest');

    if (step.halted) {
      entry.innerHTML = `
        <span class="step-num">#${step.step}</span>
        <span>${step.reason}</span>
      `;
    } else {
      entry.innerHTML = `
        <span class="step-num">#${step.step}</span>
        <span class="log-state">${step.fromState}</span>
        <span class="log-read">R:'${step.readSymbol}'</span>
        →
        <span class="log-write">W:'${step.writeSymbol}'</span>
        <span class="log-move">${step.direction === 'R' ? '→' : step.direction === 'L' ? '←' : '•'}</span>
        <span class="log-state">${step.toState}</span>
      `;
    }

    dom.logContainer.appendChild(entry);
    entry.classList.add('latest');
    dom.logContainer.scrollTop = dom.logContainer.scrollHeight;
  }

  // ============ State Transition Diagram ============
  function renderDiagram() {
    const canvas = dom.diagramCanvas;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();

    // Set canvas size for high DPI
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;

    ctx.clearRect(0, 0, W, H);

    const snapshot = tm.getSnapshot();
    const states = snapshot.states;
    const transitions = snapshot.transitions;

    if (states.length === 0) {
      ctx.fillStyle = '#5a5a78';
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Load rules to see state diagram', W / 2, H / 2);
      return;
    }

    // Layout states in a circle — adapt sizes for many states
    const cx = W / 2;
    const cy = H / 2;
    const n = states.length;
    const radius = Math.min(W, H) * (n > 6 ? 0.38 : 0.34);
    const nodeRadius = n > 6 ? 18 : 22;

    const statePositions = {};

    states.forEach((state, i) => {
      const angle = (2 * Math.PI * i / n) - Math.PI / 2;
      statePositions[state] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle)
      };
    });

    // Group transitions by (from, to)
    const edgeMap = {};
    transitions.forEach(t => {
      const key = `${t.fromState}||${t.toState}`;
      if (!edgeMap[key]) edgeMap[key] = [];
      edgeMap[key].push(t);
    });

    // Draw transitions (edges)
    Object.keys(edgeMap).forEach(key => {
      const ts = edgeMap[key];
      const from = statePositions[ts[0].fromState];
      const to = statePositions[ts[0].toState];
      if (!from || !to) return;

      const isSelf = ts[0].fromState === ts[0].toState;
      const label = ts.map(t => `${t.readSymbol}/${t.writeSymbol},${t.direction}`).join('\n');

      // Check if this transition is the current one
      const isActive = ts.some(t => t.fromState === snapshot.currentState);

      if (isSelf) {
        drawSelfLoop(ctx, from, nodeRadius, label, isActive);
      } else {
        // Check for reverse edge
        const reverseKey = `${ts[0].toState}||${ts[0].fromState}`;
        const hasReverse = edgeMap[reverseKey] !== undefined;
        drawEdge(ctx, from, to, nodeRadius, label, isActive, hasReverse ? 12 : 0);
      }
    });

    // Draw state nodes
    states.forEach(state => {
      const pos = statePositions[state];
      const isCurrent = state === snapshot.currentState;
      const isAccept = tm.acceptStates.has(state);
      const isReject = tm.rejectStates.has(state);
      const isStart = state === tm.startState;

      drawStateNode(ctx, pos, state, isCurrent, isAccept, isReject, isStart, nodeRadius);
    });
  }

  function drawStateNode(ctx, pos, label, isCurrent, isAccept, isReject, isStart, r) {
    ctx.save();

    // Glow for current state
    if (isCurrent) {
      ctx.shadowColor = 'rgba(0, 229, 255, 0.6)';
      ctx.shadowBlur = 20;
    }

    // Fill
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);

    if (isCurrent) {
      ctx.fillStyle = 'rgba(0, 229, 255, 0.15)';
    } else if (isAccept) {
      ctx.fillStyle = 'rgba(105, 240, 174, 0.08)';
    } else if (isReject) {
      ctx.fillStyle = 'rgba(255, 82, 82, 0.08)';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    }
    ctx.fill();

    // Border
    ctx.lineWidth = isCurrent ? 2.5 : 1.5;
    if (isCurrent) {
      ctx.strokeStyle = '#00e5ff';
    } else if (isAccept) {
      ctx.strokeStyle = '#69f0ae';
    } else if (isReject) {
      ctx.strokeStyle = '#ff5252';
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    }
    ctx.stroke();

    // Double circle for accept states
    if (isAccept) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#69f0ae';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;

    // Start arrow
    if (isStart) {
      ctx.beginPath();
      const arrowLen = 25;
      const ax = pos.x - r - arrowLen;
      const ay = pos.y;
      ctx.moveTo(ax, ay);
      ctx.lineTo(pos.x - r, ay);
      ctx.strokeStyle = '#ffd740';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(pos.x - r, ay);
      ctx.lineTo(pos.x - r - 8, ay - 5);
      ctx.lineTo(pos.x - r - 8, ay + 5);
      ctx.closePath();
      ctx.fillStyle = '#ffd740';
      ctx.fill();
    }

    // Label
    ctx.font = `600 ${r > 20 ? '11' : '9'}px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isCurrent ? '#00e5ff' : '#e8e8f0';

    // Truncate long labels
    let displayLabel = label;
    if (label.length > 8) {
      displayLabel = label.substring(0, 7) + '…';
    }
    ctx.fillText(displayLabel, pos.x, pos.y);

    ctx.restore();
  }

  function drawEdge(ctx, from, to, nodeRadius, label, isActive, offset) {
    ctx.save();

    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / dist;
    const ny = dy / dist;

    // Perpendicular offset for bidirectional edges
    const px = -ny * offset;
    const py = nx * offset;

    const startX = from.x + nx * nodeRadius + px;
    const startY = from.y + ny * nodeRadius + py;
    const endX = to.x - nx * nodeRadius + px;
    const endY = to.y - ny * nodeRadius + py;

    // Draw line
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    // Slight curve
    const midX = (startX + endX) / 2 + px * 0.5;
    const midY = (startY + endY) / 2 + py * 0.5;
    ctx.quadraticCurveTo(midX, midY, endX, endY);

    ctx.strokeStyle = isActive ? 'rgba(0, 229, 255, 0.7)' : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.stroke();

    // Arrowhead
    const angle = Math.atan2(endY - midY, endX - midX);
    const arrowLen = 8;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - arrowLen * Math.cos(angle - 0.4), endY - arrowLen * Math.sin(angle - 0.4));
    ctx.lineTo(endX - arrowLen * Math.cos(angle + 0.4), endY - arrowLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fillStyle = isActive ? 'rgba(0, 229, 255, 0.8)' : 'rgba(255, 255, 255, 0.2)';
    ctx.fill();

    // Label
    const labelLines = label.split('\n');
    ctx.font = `500 9px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? '#00e5ff' : '#9a9ab0';
    labelLines.forEach((line, i) => {
      ctx.fillText(line, midX + px * 0.5, midY + py * 0.5 - 6 + i * 12);
    });

    ctx.restore();
  }

  function drawSelfLoop(ctx, pos, nodeRadius, label, isActive) {
    ctx.save();

    const loopRadius = 18;
    const loopY = pos.y - nodeRadius - loopRadius;

    ctx.beginPath();
    ctx.arc(pos.x, loopY, loopRadius, 0.3 * Math.PI, 0.7 * Math.PI);
    ctx.strokeStyle = isActive ? 'rgba(0, 229, 255, 0.7)' : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.stroke();

    // Arrowhead
    const arrowAngle = 0.7 * Math.PI;
    const ax = pos.x + loopRadius * Math.cos(arrowAngle);
    const ay = loopY + loopRadius * Math.sin(arrowAngle);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 6, ay - 6);
    ctx.lineTo(ax - 4, ay - 4);
    ctx.closePath();
    ctx.fillStyle = isActive ? 'rgba(0, 229, 255, 0.8)' : 'rgba(255, 255, 255, 0.2)';
    ctx.fill();

    // Label
    const labelLines = label.split('\n');
    ctx.font = `500 9px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? '#00e5ff' : '#9a9ab0';
    labelLines.forEach((line, i) => {
      ctx.fillText(line, pos.x, loopY - loopRadius - 4 + i * 11);
    });

    ctx.restore();
  }

  // ============ Help Toggle ============
  function toggleHelp() {
    dom.helpContent.classList.toggle('open');
    const icon = dom.helpToggle.querySelector('.chevron');
    if (icon) icon.textContent = dom.helpContent.classList.contains('open') ? '▴' : '▾';
  }

  // ============ Keyboard Shortcuts ============
  function handleKeyboard(e) {
    // Don't capture when typing in inputs
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;

    switch (e.key) {
      case ' ':
      case 'p':
        e.preventDefault();
        onPlayPause();
        break;
      case 's':
      case 'ArrowRight':
        e.preventDefault();
        onStep();
        break;
      case 'r':
        e.preventDefault();
        onReset();
        break;
      case 'l':
        e.preventDefault();
        onLoad();
        break;
    }
  }

  // ============ Window Resize ============
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      renderDiagram();
    }, 200);
  });

  // ============ Boot ============
  document.addEventListener('DOMContentLoaded', init);

})();
