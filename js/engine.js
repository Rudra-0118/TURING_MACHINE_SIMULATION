/**
 * Turing Machine Engine
 * Core computation logic for simulating a deterministic single-tape Turing Machine.
 */

class TuringMachine {
  constructor() {
    this.tape = [];
    this.headPosition = 0;
    this.currentState = 'q0';
    this.startState = 'q0';
    this.acceptStates = new Set();
    this.rejectStates = new Set();
    this.transitions = new Map(); // key: "state,symbol" -> { newState, writeSymbol, direction }
    this.stepCount = 0;
    this.halted = false;
    this.accepted = null; // null = running, true = accepted, false = rejected
    this.history = [];
    this.initialTape = [];
    this.initialHeadPosition = 0;
    this.blankSymbol = '_';
    this.states = new Set();
    this.alphabet = new Set();
  }

  /**
   * Parse and load transition rules from a text string.
   * Format per line: currentState, readSymbol -> newState, writeSymbol, direction
   * Lines starting with # or empty lines are ignored.
   * Special directives:
   *   #start: q0
   *   #accept: q_accept, q_yes
   *   #reject: q_reject, q_no
   */
  loadRules(rulesText) {
    this.transitions.clear();
    this.states.clear();
    this.alphabet.clear();
    this.acceptStates.clear();
    this.rejectStates.clear();
    this.startState = 'q0';

    const errors = [];
    const lines = rulesText.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();

      // Skip empty lines
      if (raw === '') continue;

      // Handle directives
      if (raw.startsWith('#start:')) {
        this.startState = raw.substring(7).trim();
        this.states.add(this.startState);
        continue;
      }
      if (raw.startsWith('#accept:')) {
        const states = raw.substring(8).split(',').map(s => s.trim()).filter(s => s);
        states.forEach(s => { this.acceptStates.add(s); this.states.add(s); });
        continue;
      }
      if (raw.startsWith('#reject:')) {
        const states = raw.substring(8).split(',').map(s => s.trim()).filter(s => s);
        states.forEach(s => { this.rejectStates.add(s); this.states.add(s); });
        continue;
      }

      // Skip comment lines
      if (raw.startsWith('#') || raw.startsWith('//')) continue;

      // Parse transition rule
      const arrowParts = raw.split('->');
      if (arrowParts.length !== 2) {
        errors.push({ line: i + 1, message: `Invalid syntax. Expected "state, symbol -> newState, writeSymbol, direction"` });
        continue;
      }

      const leftParts = arrowParts[0].split(',').map(s => s.trim());
      const rightParts = arrowParts[1].split(',').map(s => s.trim());

      if (leftParts.length !== 2) {
        errors.push({ line: i + 1, message: `Left side should have exactly 2 parts: state, symbol` });
        continue;
      }
      if (rightParts.length !== 3) {
        errors.push({ line: i + 1, message: `Right side should have exactly 3 parts: newState, writeSymbol, direction` });
        continue;
      }

      const [currentState, readSymbol] = leftParts;
      const [newState, writeSymbol, dirRaw] = rightParts;
      const direction = dirRaw.toUpperCase();

      if (!currentState) {
        errors.push({ line: i + 1, message: `Current state cannot be empty` });
        continue;
      }
      if (!readSymbol && readSymbol !== '0') {
        errors.push({ line: i + 1, message: `Read symbol cannot be empty` });
        continue;
      }
      if (!newState) {
        errors.push({ line: i + 1, message: `New state cannot be empty` });
        continue;
      }
      if (direction !== 'L' && direction !== 'R' && direction !== 'S') {
        errors.push({ line: i + 1, message: `Direction must be L (left), R (right), or S (stay). Got "${dirRaw}"` });
        continue;
      }

      const key = `${currentState},${readSymbol}`;
      if (this.transitions.has(key)) {
        errors.push({ line: i + 1, message: `Duplicate transition for (${currentState}, ${readSymbol}). This makes the machine non-deterministic.` });
        continue;
      }

      this.transitions.set(key, { newState, writeSymbol, direction });
      this.states.add(currentState);
      this.states.add(newState);
      this.alphabet.add(readSymbol);
      this.alphabet.add(writeSymbol);
    }

    // Remove blank symbol from alphabet display
    this.alphabet.delete(this.blankSymbol);

    return { success: errors.length === 0, errors };
  }

  /**
   * Initialize the tape with an input string.
   */
  setInput(inputStr) {
    this.tape = [];
    if (inputStr.length === 0) {
      this.tape.push(this.blankSymbol);
    } else {
      for (const ch of inputStr) {
        this.tape.push(ch);
      }
    }
    this.headPosition = 0;
    this.currentState = this.startState;
    this.stepCount = 0;
    this.halted = false;
    this.accepted = null;
    this.history = [];
    this.initialTape = [...this.tape];
    this.initialHeadPosition = 0;
  }

  /**
   * Ensure tape extends as needed (infinite tape simulation).
   */
  _ensureTape() {
    while (this.headPosition < 0) {
      this.tape.unshift(this.blankSymbol);
      this.headPosition++;
      this.initialHeadPosition++;
    }
    while (this.headPosition >= this.tape.length) {
      this.tape.push(this.blankSymbol);
    }
  }

  /**
   * Execute a single step of the Turing Machine.
   * Returns an object describing the action taken, or null if halted.
   */
  step() {
    if (this.halted) return null;

    this._ensureTape();

    const readSymbol = this.tape[this.headPosition];
    const key = `${this.currentState},${readSymbol}`;
    const transition = this.transitions.get(key);

    const stepInfo = {
      step: this.stepCount + 1,
      fromState: this.currentState,
      readSymbol: readSymbol,
      headPosition: this.headPosition,
      toState: null,
      writeSymbol: null,
      direction: null,
      halted: false,
      accepted: null,
      reason: ''
    };

    if (!transition) {
      // No transition found — halt
      this.halted = true;
      if (this.acceptStates.has(this.currentState)) {
        this.accepted = true;
        stepInfo.reason = `Halted in accept state "${this.currentState}"`;
      } else if (this.rejectStates.has(this.currentState)) {
        this.accepted = false;
        stepInfo.reason = `Halted in reject state "${this.currentState}"`;
      } else {
        this.accepted = false;
        stepInfo.reason = `No transition for (${this.currentState}, "${readSymbol}") — halted`;
      }
      stepInfo.halted = true;
      stepInfo.accepted = this.accepted;
      stepInfo.toState = this.currentState;
      stepInfo.writeSymbol = readSymbol;
      stepInfo.direction = 'S';
      this.history.push(stepInfo);
      return stepInfo;
    }

    // Execute transition
    stepInfo.toState = transition.newState;
    stepInfo.writeSymbol = transition.writeSymbol;
    stepInfo.direction = transition.direction;

    // Write symbol
    this.tape[this.headPosition] = transition.writeSymbol;

    // Move head
    if (transition.direction === 'R') {
      this.headPosition++;
    } else if (transition.direction === 'L') {
      this.headPosition--;
    }
    // 'S' = stay

    // Update state
    this.currentState = transition.newState;
    this.stepCount++;

    this._ensureTape();

    // Check if new state is accept/reject
    if (this.acceptStates.has(this.currentState)) {
      // Check if there's a transition from accept state — if not, halt
      const nextKey = `${this.currentState},${this.tape[this.headPosition]}`;
      if (!this.transitions.has(nextKey)) {
        this.halted = true;
        this.accepted = true;
        stepInfo.halted = true;
        stepInfo.accepted = true;
        stepInfo.reason = `Reached accept state "${this.currentState}"`;
      }
    } else if (this.rejectStates.has(this.currentState)) {
      const nextKey = `${this.currentState},${this.tape[this.headPosition]}`;
      if (!this.transitions.has(nextKey)) {
        this.halted = true;
        this.accepted = false;
        stepInfo.halted = true;
        stepInfo.accepted = false;
        stepInfo.reason = `Reached reject state "${this.currentState}"`;
      }
    }

    this.history.push(stepInfo);
    return stepInfo;
  }

  /**
   * Reset the machine to its initial state.
   */
  reset() {
    this.tape = [...this.initialTape];
    this.headPosition = this.initialHeadPosition;
    this.currentState = this.startState;
    this.stepCount = 0;
    this.halted = false;
    this.accepted = null;
    this.history = [];
  }

  /**
   * Get a snapshot of the current machine state.
   */
  getSnapshot() {
    return {
      tape: [...this.tape],
      headPosition: this.headPosition,
      currentState: this.currentState,
      stepCount: this.stepCount,
      halted: this.halted,
      accepted: this.accepted,
      states: [...this.states],
      transitions: this._getTransitionsArray()
    };
  }

  /**
   * Convert transitions map to an array for diagram rendering.
   */
  _getTransitionsArray() {
    const arr = [];
    this.transitions.forEach((val, key) => {
      const [fromState, readSymbol] = key.split(',');
      arr.push({
        fromState,
        readSymbol,
        toState: val.newState,
        writeSymbol: val.writeSymbol,
        direction: val.direction
      });
    });
    return arr;
  }

  /**
   * Get execution history.
   */
  getHistory() {
    return [...this.history];
  }
}

// Export for use in other modules
window.TuringMachine = TuringMachine;
