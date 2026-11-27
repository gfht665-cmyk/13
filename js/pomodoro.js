/**
 * mordix_ai — مؤقت التركيز والمذاكرة بومودورو (Pomodoro Study Timer Service)
 * مؤقت محلي خالص مع تنبيه صوتي لطيف عبر Web Audio API
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.StudyTimer = exports;
    root.openStudyTimer = exports.open.bind(exports);
    root.closeStudyTimer = exports.close.bind(exports);
    root.startPauseStudyTimer = exports.startPause.bind(exports);
    root.resetStudyTimer = exports.reset.bind(exports);
    root.setStudyTimerMode = exports.setMode.bind(exports);
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const MODES = {
    focus: { label: 'جلسة تركيز', minutes: 25 },
    deep: { label: 'مذاكرة عميقة', minutes: 50 },
    short: { label: 'استراحة قصيرة', minutes: 5 },
    long: { label: 'استراحة طويلة', minutes: 15 }
  };

  let _mode = 'focus';
  let _totalSeconds = MODES.focus.minutes * 60;
  let _remainingSeconds = _totalSeconds;
  let _isRunning = false;
  let _intervalId = null;

  function formatTime(secs) {
    const safe = Math.max(0, Math.floor(secs));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function playChime() {
    try {
      const AudioCtx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.18);
        gain.gain.setValueAtTime(0.08, now + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.18);
        osc.stop(now + i * 0.18 + 0.36);
      });
    } catch (e) {}
  }

  function updateUI() {
    if (typeof document === 'undefined') return;
    const formatted = formatTime(_remainingSeconds);

    const displayEl = document.getElementById('pomodoro-display');
    if (displayEl) displayEl.textContent = formatted;

    const modeLabelEl = document.getElementById('pomodoro-mode-label');
    if (modeLabelEl) modeLabelEl.textContent = MODES[_mode].label;

    const btnToggle = document.getElementById('pomodoro-start-btn');
    if (btnToggle) {
      btnToggle.textContent = _isRunning ? 'إيقاف مؤقت' : 'بدء المؤقت';
    }

    const ringEl = document.getElementById('pomodoro-progress-ring');
    if (ringEl) {
      const radius = 54;
      const circumference = 2 * Math.PI * radius;
      const ratio = _totalSeconds > 0 ? (_remainingSeconds / _totalSeconds) : 0;
      ringEl.style.strokeDasharray = `${circumference}`;
      ringEl.style.strokeDashoffset = `${circumference * (1 - ratio)}`;
    }

    const sessionsEl = document.getElementById('pomodoro-sessions-count');
    if (sessionsEl && typeof window !== 'undefined' && window.StudentProgress) {
      sessionsEl.textContent = String(window.StudentProgress.getFocusSessions());
    }

    const pillEl = document.getElementById('header-timer-pill');
    const pillTextEl = document.getElementById('header-timer-text');
    if (pillEl && pillTextEl) {
      pillTextEl.textContent = formatted;
      pillEl.classList.toggle('hidden', !_isRunning && _remainingSeconds === _totalSeconds);
    }

    Object.keys(MODES).forEach(m => {
      const btn = document.getElementById(`pomodoro-mode-${m}`);
      if (!btn) return;
      if (m === _mode) {
        btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-700 text-white border border-brand-700 cursor-pointer transition-all';
      } else {
        btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 cursor-pointer transition-all';
      }
    });
  }

  function tick() {
    if (_remainingSeconds > 0) {
      _remainingSeconds--;
      updateUI();
      return;
    }

    clearInterval(_intervalId);
    _intervalId = null;
    _isRunning = false;
    playChime();

    if ((_mode === 'focus' || _mode === 'deep') && typeof window !== 'undefined' && window.StudentProgress) {
      window.StudentProgress.incrementFocusSessions();
    }

    _remainingSeconds = _totalSeconds;
    updateUI();
  }

  const StudyTimer = {
    MODES,

    getState() {
      return {
        mode: _mode,
        totalSeconds: _totalSeconds,
        remainingSeconds: _remainingSeconds,
        isRunning: _isRunning,
        formatted: formatTime(_remainingSeconds)
      };
    },

    open() {
      if (typeof document === 'undefined') return;
      const modal = document.getElementById('pomodoro-modal');
      if (modal) {
        modal.classList.remove('hidden');
        updateUI();
      }
    },

    close() {
      if (typeof document === 'undefined') return;
      const modal = document.getElementById('pomodoro-modal');
      if (modal) modal.classList.add('hidden');
    },

    startPause() {
      if (_isRunning) {
        clearInterval(_intervalId);
        _intervalId = null;
        _isRunning = false;
      } else {
        _isRunning = true;
        _intervalId = setInterval(tick, 1000);
      }
      updateUI();
      return _isRunning;
    },

    reset() {
      if (_intervalId) {
        clearInterval(_intervalId);
        _intervalId = null;
      }
      _isRunning = false;
      _totalSeconds = MODES[_mode].minutes * 60;
      _remainingSeconds = _totalSeconds;
      updateUI();
    },

    setMode(mode) {
      if (!MODES[mode]) return;
      _mode = mode;
      this.reset();
    },

    init() {
      updateUI();
    }
  };

  return StudyTimer;
});
