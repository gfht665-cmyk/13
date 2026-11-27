/**
  * mordix_ai — واجهة حاسبة المعدلات وشهادة BEM والطورين المعتمدين (Calculators UI Controller)
 * يربط مدخلات شاشة الحساب الفصلي وشهادة BEM وحاسبة 3AS بمحرك الحسابات الرياضي النقي
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.CalculatorsUIController = exports;
    root.openGradeCalculatorHub = exports.openGradeCalculatorHub;
    root.openTrimesterCalculator = exports.openTrimesterCalculator;
    root.openBemCalculator = exports.openBemCalculator;
    root.onTrimesterInputChange = exports.onTrimesterInputChange;
    root.recomputeTrimesterOverall = exports.recomputeTrimesterOverall;
    root.resetTrimesterCalculator = exports.resetTrimesterCalculator;
    root.fillSampleTrimesterGrades = exports.fillSampleTrimesterGrades;
    root.onBemInputChange = exports.onBemInputChange;
    root.recomputeBemOverall = exports.recomputeBemOverall;
    root.resetBemCalculator = exports.resetBemCalculator;
    root.fillSampleBemGrades = exports.fillSampleBemGrades;
    root.openDynamicCalculator = exports.openDynamicCalculator;
    root.setDynamicCalcMode = exports.setDynamicCalcMode;
    root.onDynamicCalcInputChange = exports.onDynamicCalcInputChange;
    root.resetDynamicCalculator = exports.resetDynamicCalculator;
    root.fillSampleDynamicGrades = exports.fillSampleDynamicGrades;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const SPECS = (typeof window !== 'undefined' && window.GradeCalculatorEngine && window.GradeCalculatorEngine.SUBJECTS_4AM_SPECS) || [
    { id: 'arabic_4am', coef: 5 },
    { id: 'math_4am', coef: 4 },
    { id: 'history_geography_4am', coef: 3 },
    { id: 'french_4am', coef: 3 },
    { id: 'english_4am', coef: 2 },
    { id: 'physics_4am', coef: 2 },
    { id: 'science_4am', coef: 2 },
    { id: 'islamic_4am', coef: 2 },
    { id: 'civics_4am', coef: 1 },
    { id: 'pe_4am', coef: 1 },
    { id: 'art_4am', coef: 1 },
  ];

  let _dynLevelId = '3as';
  let _dynMode = 'trimester'; // 'trimester' | 'exam'
  let _dynSpecs = [];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function openGradeCalculatorHub(isPopState = false) {
    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();
    const screen = document.getElementById('screen-grade-calculator-hub');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('animate-fadeIn');
    }
    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('grade-calculator-hub');
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openTrimesterCalculator(isPopState = false) {
    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();
    const screen = document.getElementById('screen-grade-calculator-trimester');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('animate-fadeIn');
    }
    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('grade-calculator-trimester');
    }
    recomputeTrimesterOverall();
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openBemCalculator(isPopState = false) {
    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();
    const screen = document.getElementById('screen-grade-calculator-bem');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('animate-fadeIn');
    }
    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('grade-calculator-bem');
    }
    recomputeBemOverall();
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function onTrimesterInputChange(subjectId) {
    const evalInput = document.getElementById('trim-eval-' + subjectId);
    const quiz1Input = document.getElementById('trim-quiz1-' + subjectId);
    const quiz2Input = document.getElementById('trim-quiz2-' + subjectId);
    const examInput = document.getElementById('trim-exam-' + subjectId);
    const subavgEl = document.getElementById('trim-subavg-' + subjectId);
    const subptsEl = document.getElementById('trim-subpts-' + subjectId);

    const spec = SPECS.find(s => s.id === subjectId);
    const coef = spec ? spec.coef : 1;

    const res = (window.GradeCalculatorEngine)
      ? window.GradeCalculatorEngine.calculateTrimesterSubject(
          evalInput ? evalInput.value : '',
          quiz1Input ? quiz1Input.value : '',
          quiz2Input ? quiz2Input.value : '',
          examInput ? examInput.value : '',
          coef
        )
      : { isComplete: false };

    if (window.GradeCalculatorEngine) {
      const pEval = window.GradeCalculatorEngine.parseGrade(evalInput ? evalInput.value : '');
      const pQuiz1 = window.GradeCalculatorEngine.parseGrade(quiz1Input ? quiz1Input.value : '');
      const pQuiz2 = window.GradeCalculatorEngine.parseGrade(quiz2Input ? quiz2Input.value : '');
      const pExam = window.GradeCalculatorEngine.parseGrade(examInput ? examInput.value : '');

      if (evalInput) evalInput.classList.toggle('calc-input-error', !pEval.valid);
      if (quiz1Input) quiz1Input.classList.toggle('calc-input-error', !pQuiz1.valid);
      if (quiz2Input) quiz2Input.classList.toggle('calc-input-error', !pQuiz2.valid);
      if (examInput) examInput.classList.toggle('calc-input-error', !pExam.valid);
    }

    if (res.isComplete) {
      if (subavgEl) subavgEl.textContent = res.subjectAvg.toFixed(2);
      if (subptsEl) subptsEl.textContent = res.points.toFixed(2);
    } else {
      if (subavgEl) subavgEl.textContent = '—';
      if (subptsEl) subptsEl.textContent = '—';
    }

    recomputeTrimesterOverall();
  }

  function recomputeTrimesterOverall() {
    const entries = SPECS.map(spec => {
      const evalInput = document.getElementById('trim-eval-' + spec.id);
      const quiz1Input = document.getElementById('trim-quiz1-' + spec.id);
      const quiz2Input = document.getElementById('trim-quiz2-' + spec.id);
      const examInput = document.getElementById('trim-exam-' + spec.id);
      return {
        id: spec.id,
        coef: spec.coef,
        eval: evalInput ? evalInput.value : '',
        quiz1: quiz1Input ? quiz1Input.value : '',
        quiz2: quiz2Input ? quiz2Input.value : '',
        exam: examInput ? examInput.value : ''
      };
    });

    const result = (window.GradeCalculatorEngine)
      ? window.GradeCalculatorEngine.calculateTrimesterOverall(entries, 26)
      : { status: 'empty' };

    const avgEl = document.getElementById('trim-total-average');
    const ptsEl = document.getElementById('trim-total-points');
    const coefEl = document.getElementById('trim-total-coef');
    const appEl = document.getElementById('trim-appreciation');
    const progEl = document.getElementById('trim-progress-text');

    if (result.status === 'complete') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = result.totalPoints.toFixed(2) + ' / 520';
      if (coefEl) coefEl.textContent = '26';
      if (progEl) progEl.textContent = 'اكتمل إدخال جميع المواد (11 من 11)';
      if (appEl && result.appreciation) {
        appEl.textContent = result.appreciation.text;
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full ' + result.appreciation.cls;
      }
    } else if (result.status === 'partial') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = result.totalPoints.toFixed(2) + ' / ' + (result.totalCoef * 20);
      if (coefEl) coefEl.textContent = result.totalCoef.toString();
      if (progEl) progEl.textContent = 'تم ملء ' + result.completedCount + ' من 11 مادة (معدل جزئي)';
      if (appEl) {
        appEl.textContent = 'حساب جزئي — يرجى ملء باقي المواد';
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-amber-300 border border-amber-500/40';
      }
    } else {
      if (avgEl) avgEl.textContent = '—';
      if (ptsEl) ptsEl.textContent = '— / 520';
      if (coefEl) coefEl.textContent = '26';
      if (progEl) progEl.textContent = 'تم ملء 0 من 11 مادة';
      if (appEl) {
        appEl.textContent = 'بانتظار إدخال العلامات';
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700';
      }
    }
  }

  function resetTrimesterCalculator() {
    SPECS.forEach(spec => {
      ['eval', 'quiz1', 'quiz2', 'exam'].forEach(f => {
        const el = document.getElementById('trim-' + f + '-' + spec.id);
        if (el) {
          el.value = '';
          el.classList.remove('calc-input-error');
        }
      });
      const subavgEl = document.getElementById('trim-subavg-' + spec.id);
      const subptsEl = document.getElementById('trim-subpts-' + spec.id);
      if (subavgEl) subavgEl.textContent = '—';
      if (subptsEl) subptsEl.textContent = '—';
    });
    recomputeTrimesterOverall();
  }

  function fillSampleTrimesterGrades() {
    const sample = {
      arabic_4am: { eval: '17', quiz1: '16.5', quiz2: '', exam: '16' },
      math_4am: { eval: '18', quiz1: '17', quiz2: '18.5', exam: '17.5' },
      history_geography_4am: { eval: '16', quiz1: '15', quiz2: '', exam: '15.5' },
      french_4am: { eval: '15.5', quiz1: '14', quiz2: '', exam: '15' },
      english_4am: { eval: '17', quiz1: '16', quiz2: '', exam: '16.5' },
      physics_4am: { eval: '16.5', quiz1: '16', quiz2: '', exam: '16' },
      science_4am: { eval: '17', quiz1: '15.5', quiz2: '', exam: '16.5' },
      islamic_4am: { eval: '19', quiz1: '18.5', quiz2: '', exam: '18.5' },
      civics_4am: { eval: '18', quiz1: '17', quiz2: '', exam: '17' },
      pe_4am: { eval: '18', quiz1: '18', quiz2: '', exam: '18.5' },
      art_4am: { eval: '17.5', quiz1: '17', quiz2: '', exam: '17' },
    };

    SPECS.forEach(spec => {
      const s = sample[spec.id];
      if (s) {
        const evalEl = document.getElementById('trim-eval-' + spec.id);
        const q1El = document.getElementById('trim-quiz1-' + spec.id);
        const q2El = document.getElementById('trim-quiz2-' + spec.id);
        const examEl = document.getElementById('trim-exam-' + spec.id);
        if (evalEl) evalEl.value = s.eval;
        if (q1El) q1El.value = s.quiz1;
        if (q2El) q2El.value = s.quiz2;
        if (examEl) examEl.value = s.exam;
        onTrimesterInputChange(spec.id);
      }
    });
  }

  function onBemInputChange(subjectId) {
    const markInput = document.getElementById('bem-mark-' + subjectId);
    const subptsEl = document.getElementById('bem-subpts-' + subjectId);

    const spec = SPECS.find(s => s.id === subjectId);
    const coef = spec ? spec.coef : 1;

    const res = (window.GradeCalculatorEngine)
      ? window.GradeCalculatorEngine.calculateBemSubject(markInput ? markInput.value : '', coef)
      : { isComplete: false };

    if (window.GradeCalculatorEngine) {
      const pMark = window.GradeCalculatorEngine.parseGrade(markInput ? markInput.value : '');
      if (markInput) markInput.classList.toggle('calc-input-error', !pMark.valid);
    }

    if (res.isComplete) {
      if (subptsEl) subptsEl.textContent = res.points.toFixed(2) + ' / ' + (coef * 20);
    } else {
      if (subptsEl) subptsEl.textContent = '— / ' + (coef * 20);
    }

    recomputeBemOverall();
  }

  function recomputeBemOverall() {
    const entries = SPECS.map(spec => {
      const markInput = document.getElementById('bem-mark-' + spec.id);
      return {
        id: spec.id,
        coef: spec.coef,
        mark: markInput ? markInput.value : ''
      };
    });

    const result = (window.GradeCalculatorEngine)
      ? window.GradeCalculatorEngine.calculateBemOverall(entries, 26)
      : { status: 'empty' };

    const avgEl = document.getElementById('bem-total-average');
    const ptsEl = document.getElementById('bem-total-points');
    const coefEl = document.getElementById('bem-total-coef');
    const decEl = document.getElementById('bem-decision-banner');
    const appEl = document.getElementById('bem-appreciation');
    const progEl = document.getElementById('bem-progress-text');

    if (result.status === 'complete') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = result.totalPoints.toFixed(2) + ' / 520';
      if (coefEl) coefEl.textContent = '26';
      if (progEl) progEl.textContent = 'اكتمل إدخال علامات جميع المواد الـ 11';

      if (decEl) {
        decEl.textContent = result.decisionText;
        decEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full ' +
          (result.isPass ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-rose-600 text-white font-bold');
      }

      if (appEl && result.appreciation) {
        appEl.classList.remove('hidden');
        appEl.textContent = 'التقدير: ' + result.appreciation.text;
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full ' + result.appreciation.cls;
      }
    } else if (result.status === 'partial') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = result.totalPoints.toFixed(2) + ' / ' + (result.totalCoef * 20);
      if (coefEl) coefEl.textContent = result.totalCoef.toString();
      if (progEl) progEl.textContent = 'تم ملء ' + result.completedCount + ' من 11 مادة (معدل جزئي)';

      if (decEl) {
        decEl.textContent = result.decisionText;
        decEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-amber-300 border border-amber-500/40';
      }
      if (appEl) appEl.classList.add('hidden');
    } else {
      if (avgEl) avgEl.textContent = '—';
      if (ptsEl) ptsEl.textContent = '— / 520';
      if (coefEl) coefEl.textContent = '26';
      if (progEl) progEl.textContent = 'تم ملء 0 من 11 مادة';
      if (decEl) {
        decEl.textContent = 'بانتظار إدخال العلامات';
        decEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700';
      }
      if (appEl) appEl.classList.add('hidden');
    }
  }

  function resetBemCalculator() {
    SPECS.forEach(spec => {
      const markInput = document.getElementById('bem-mark-' + spec.id);
      const subptsEl = document.getElementById('bem-subpts-' + spec.id);
      if (markInput) {
        markInput.value = '';
        markInput.classList.remove('calc-input-error');
      }
      if (subptsEl) subptsEl.textContent = '— / ' + (spec.coef * 20);
    });
    recomputeBemOverall();
  }

  function fillSampleBemGrades() {
    const sample = {
      arabic_4am: '16.5',
      math_4am: '17.5',
      history_geography_4am: '15',
      french_4am: '15',
      english_4am: '16.5',
      physics_4am: '16',
      science_4am: '16.5',
      islamic_4am: '18.5',
      civics_4am: '17.5',
      pe_4am: '18',
      art_4am: '17.5',
    };

    SPECS.forEach(spec => {
      const val = sample[spec.id];
      if (val) {
        const el = document.getElementById('bem-mark-' + spec.id);
        if (el) {
          el.value = val;
          onBemInputChange(spec.id);
        }
      }
    });
  }

  /* ============================================================
     حاسبة المعدل الديناميكية للثالثة ثانوي آداب وفلسفة (3AS)
     ============================================================ */
  function getDynamicSpecsForLevel(levelId) {
    if (typeof window !== 'undefined' && window.LevelRegistry) {
      const subjs = window.LevelRegistry.getSubjects(levelId) || [];
      if (subjs.length > 0) {
        return subjs.map(s => ({
          id: s.id,
          name: s.name || s.title,
          coef: s.coefficient || 2,
          image: s.image || 'assets/subjects/Philosophy.png'
        }));
      }
    }
    return [];
  }

  function renderDynamicCalculatorRows() {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('dyn-calc-rows');
    if (!container) return;

    if (_dynMode === 'exam') {
      container.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-8';
      container.innerHTML = _dynSpecs.map(spec => `
        <div class="calc-bem-card bg-slate-50/70 hover:bg-slate-100/80 border border-slate-200 rounded-2xl p-4 transition-all">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-10 h-10 shrink-0 rounded-xl bg-white border border-slate-200/80 p-1 flex items-center justify-center shadow-xs">
              <img src="${escapeHtml(spec.image)}" alt="${escapeHtml(spec.name)}" class="w-full h-full object-contain" loading="lazy" width="40" height="40">
            </div>
            <div class="min-w-0 flex-1">
              <h4 class="font-bold text-slate-800 text-sm font-heading truncate">${escapeHtml(spec.name)}</h4>
              <span class="inline-block text-[10px] font-bold text-brand-800 bg-brand-50 border border-brand-200/80 px-2 py-0.5 rounded-md">المعامل: ${spec.coef}</span>
            </div>
          </div>
          <div class="space-y-2">
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1" for="dyn-mark-${escapeHtml(spec.id)}">علامة البكالوريا (من 20)</label>
              <input id="dyn-mark-${escapeHtml(spec.id)}" type="text" inputmode="decimal" maxlength="5" placeholder="0.00"
                class="calc-input w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold text-base text-slate-800 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-300"
                oninput="onDynamicCalcInputChange('${escapeHtml(spec.id)}')">
            </div>
            <div class="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold">
              <span class="text-slate-500">النقاط المحصلة:</span>
              <span id="dyn-subpts-${escapeHtml(spec.id)}" class="font-bold text-brand-700 font-mono">— / ${spec.coef * 20}</span>
            </div>
          </div>
        </div>
      `).join('');
    } else {
      container.className = 'space-y-3 mb-8';
      container.innerHTML = _dynSpecs.map(spec => `
        <div class="calc-subject-row bg-slate-50/70 hover:bg-slate-100/80 border border-slate-200 rounded-2xl p-3.5 sm:p-4 transition-all">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-[210px]">
              <div class="w-11 h-11 shrink-0 rounded-xl bg-white border border-slate-200/80 p-1 flex items-center justify-center shadow-xs">
                <img src="${escapeHtml(spec.image)}" alt="${escapeHtml(spec.name)}" class="w-full h-full object-contain" loading="lazy" width="44" height="44">
              </div>
              <div>
                <h4 class="font-bold text-slate-800 text-sm font-heading">${escapeHtml(spec.name)}</h4>
                <span class="inline-block text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md mt-0.5">المعامل: ${spec.coef}</span>
              </div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 max-w-xl">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1" for="dyn-eval-${escapeHtml(spec.id)}">التقويم (0-20)</label>
                <input id="dyn-eval-${escapeHtml(spec.id)}" type="text" inputmode="decimal" maxlength="5" placeholder="0.00"
                  class="calc-input w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-300"
                  oninput="onDynamicCalcInputChange('${escapeHtml(spec.id)}')">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1" for="dyn-quiz1-${escapeHtml(spec.id)}">الفرض 1 (0-20)</label>
                <input id="dyn-quiz1-${escapeHtml(spec.id)}" type="text" inputmode="decimal" maxlength="5" placeholder="0.00"
                  class="calc-input w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-300"
                  oninput="onDynamicCalcInputChange('${escapeHtml(spec.id)}')">
              </div>
              <div>
                <label class="block text-[11px] font-medium text-slate-500 mb-1" for="dyn-quiz2-${escapeHtml(spec.id)}">الفرض 2 (اختياري)</label>
                <input id="dyn-quiz2-${escapeHtml(spec.id)}" type="text" inputmode="decimal" maxlength="5" placeholder="—"
                  class="calc-input w-full px-2.5 py-2 rounded-xl border border-dashed border-slate-300 bg-white/80 text-center font-semibold text-sm text-slate-800 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-300"
                  oninput="onDynamicCalcInputChange('${escapeHtml(spec.id)}')">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1" for="dyn-exam-${escapeHtml(spec.id)}">الاختبار (×2)</label>
                <input id="dyn-exam-${escapeHtml(spec.id)}" type="text" inputmode="decimal" maxlength="5" placeholder="0.00"
                  class="calc-input w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-300"
                  oninput="onDynamicCalcInputChange('${escapeHtml(spec.id)}')">
              </div>
            </div>
            <div class="flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200">
              <div class="text-center min-w-[76px]">
                <span class="block text-[10px] text-slate-500 font-bold mb-0.5">معدل المادة</span>
                <span id="dyn-subavg-${escapeHtml(spec.id)}" class="inline-block text-sm font-extrabold text-brand-700 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-lg w-full text-center">—</span>
              </div>
              <div class="text-center min-w-[76px]">
                <span class="block text-[10px] text-slate-500 font-bold mb-0.5">النقاط (×${spec.coef})</span>
                <span id="dyn-subpts-${escapeHtml(spec.id)}" class="inline-block text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-lg w-full text-center">—</span>
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }
  }

  function updateDynamicCalcHeader() {
    if (typeof document === 'undefined') return;
    const titleEl = document.getElementById('dyn-calc-title');
    const subtitleEl = document.getElementById('dyn-calc-subtitle');
    const modeSwitcher = document.getElementById('dyn-calc-mode-switcher');
    const trimTab = document.getElementById('dyn-mode-trimester');
    const examTab = document.getElementById('dyn-mode-exam');

    const totalCoef = _dynSpecs.reduce((acc, s) => acc + s.coef, 0);
    if (titleEl) {
      titleEl.textContent = _dynMode === 'exam'
        ? 'محاكاة معدل شهادة البكالوريا (BAC — آداب وفلسفة)'
        : 'حاسبة المعدل الفصلي — الثالثة ثانوي (آداب وفلسفة)';
    }
    if (subtitleEl) {
      subtitleEl.textContent = `عدد المواد: ${_dynSpecs.length} • مجموع المعاملات الرسمي: ${totalCoef}`;
    }

    if (modeSwitcher) {
      modeSwitcher.classList.remove('hidden');
    }
    if (trimTab && examTab) {
      if (_dynMode === 'trimester') {
        trimTab.className = 'px-4 py-2 rounded-xl text-xs font-bold bg-brand-700 text-white border border-brand-700 cursor-pointer';
        examTab.className = 'px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer';
      } else {
        examTab.className = 'px-4 py-2 rounded-xl text-xs font-bold bg-brand-700 text-white border border-brand-700 cursor-pointer';
        trimTab.className = 'px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer';
      }
    }
  }

  function openDynamicCalculator(levelId = null, mode = 'trimester', isPopState = false) {
    const lvl = levelId || (window.appState && window.appState.level) || '3as';
    if (lvl === '4am') {
      openGradeCalculatorHub(isPopState);
      return;
    }

    _dynLevelId = '3as';
    _dynMode = (mode === 'exam') ? 'exam' : 'trimester';
    _dynSpecs = getDynamicSpecsForLevel('3as');

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();
    const screen = document.getElementById('screen-grade-calculator-dynamic');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('animate-fadeIn');
    }

    updateDynamicCalcHeader();
    renderDynamicCalculatorRows();
    recomputeDynamicCalcOverall();

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('grade-calculator-dynamic', { level: _dynLevelId, mode: _dynMode });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function setDynamicCalcMode(mode) {
    if (_dynLevelId !== '3as') return;
    _dynMode = mode === 'exam' ? 'exam' : 'trimester';
    updateDynamicCalcHeader();
    renderDynamicCalculatorRows();
    recomputeDynamicCalcOverall();
  }

  function onDynamicCalcInputChange(subjectId) {
    const spec = _dynSpecs.find(s => s.id === subjectId);
    const coef = spec ? spec.coef : 1;

    if (_dynMode === 'exam') {
      const markEl = document.getElementById('dyn-mark-' + subjectId);
      const ptsEl = document.getElementById('dyn-subpts-' + subjectId);
      const res = window.GradeCalculatorEngine
        ? window.GradeCalculatorEngine.calculateBemSubject(markEl ? markEl.value : '', coef)
        : { isComplete: false };
      if (window.GradeCalculatorEngine && markEl) {
        const p = window.GradeCalculatorEngine.parseGrade(markEl.value);
        markEl.classList.toggle('calc-input-error', !p.valid);
      }
      if (ptsEl) {
        ptsEl.textContent = res.isComplete ? `${res.points.toFixed(2)} / ${coef * 20}` : `— / ${coef * 20}`;
      }
    } else {
      const evalEl = document.getElementById('dyn-eval-' + subjectId);
      const q1El = document.getElementById('dyn-quiz1-' + subjectId);
      const q2El = document.getElementById('dyn-quiz2-' + subjectId);
      const examEl = document.getElementById('dyn-exam-' + subjectId);
      const avgEl = document.getElementById('dyn-subavg-' + subjectId);
      const ptsEl = document.getElementById('dyn-subpts-' + subjectId);

      const res = window.GradeCalculatorEngine
        ? window.GradeCalculatorEngine.calculateTrimesterSubject(
            evalEl ? evalEl.value : '',
            q1El ? q1El.value : '',
            q2El ? q2El.value : '',
            examEl ? examEl.value : '',
            coef
          )
        : { isComplete: false };

      if (window.GradeCalculatorEngine) {
        [evalEl, q1El, q2El, examEl].forEach(el => {
          if (!el) return;
          const p = window.GradeCalculatorEngine.parseGrade(el.value);
          el.classList.toggle('calc-input-error', !p.valid);
        });
      }

      if (avgEl) avgEl.textContent = res.isComplete ? res.subjectAvg.toFixed(2) : '—';
      if (ptsEl) ptsEl.textContent = res.isComplete ? res.points.toFixed(2) : '—';
    }

    recomputeDynamicCalcOverall();
  }

  function recomputeDynamicCalcOverall() {
    if (typeof document === 'undefined' || !window.GradeCalculatorEngine) return;
    const totalMaxCoef = _dynSpecs.reduce((acc, s) => acc + s.coef, 0) || 1;
    const maxPts = totalMaxCoef * 20;

    let result;
    if (_dynMode === 'exam') {
      const entries = _dynSpecs.map(s => {
        const el = document.getElementById('dyn-mark-' + s.id);
        return { id: s.id, coef: s.coef, mark: el ? el.value : '' };
      });
      result = window.GradeCalculatorEngine.calculateBemOverall(entries, totalMaxCoef);
    } else {
      const entries = _dynSpecs.map(s => ({
        id: s.id,
        coef: s.coef,
        eval: (document.getElementById('dyn-eval-' + s.id) || {}).value || '',
        quiz1: (document.getElementById('dyn-quiz1-' + s.id) || {}).value || '',
        quiz2: (document.getElementById('dyn-quiz2-' + s.id) || {}).value || '',
        exam: (document.getElementById('dyn-exam-' + s.id) || {}).value || ''
      }));
      result = window.GradeCalculatorEngine.calculateTrimesterOverall(entries, totalMaxCoef);
    }

    const avgEl = document.getElementById('dyn-total-average');
    const ptsEl = document.getElementById('dyn-total-points');
    const coefEl = document.getElementById('dyn-total-coef');
    const appEl = document.getElementById('dyn-appreciation');
    const progEl = document.getElementById('dyn-progress-text');

    if (result.status === 'complete') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = `${result.totalPoints.toFixed(2)} / ${maxPts}`;
      if (coefEl) coefEl.textContent = String(totalMaxCoef);
      if (progEl) progEl.textContent = `اكتمل إدخال جميع المواد (${_dynSpecs.length} من ${_dynSpecs.length})`;
      if (appEl && result.appreciation) {
        const prefix = _dynMode === 'exam' ? (result.isPass ? 'ناجح — ' : 'غير ناجح — ') : '';
        appEl.textContent = prefix + result.appreciation.text;
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full ' + result.appreciation.cls;
      }
    } else if (result.status === 'partial') {
      if (avgEl) avgEl.textContent = result.average.toFixed(2);
      if (ptsEl) ptsEl.textContent = `${result.totalPoints.toFixed(2)} / ${result.totalCoef * 20}`;
      if (coefEl) coefEl.textContent = String(result.totalCoef);
      if (progEl) progEl.textContent = `تم ملء ${result.completedCount} من ${_dynSpecs.length} مادة (معدل جزئي)`;
      if (appEl) {
        appEl.textContent = 'حساب جزئي — يرجى ملء باقي المواد';
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-amber-300 border border-amber-500/40';
      }
    } else {
      if (avgEl) avgEl.textContent = '—';
      if (ptsEl) ptsEl.textContent = `— / ${maxPts}`;
      if (coefEl) coefEl.textContent = String(totalMaxCoef);
      if (progEl) progEl.textContent = `تم ملء 0 من ${_dynSpecs.length} مادة`;
      if (appEl) {
        appEl.textContent = 'بانتظار إدخال العلامات';
        appEl.className = 'inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700';
      }
    }
  }

  function resetDynamicCalculator() {
    _dynSpecs.forEach(s => {
      if (_dynMode === 'exam') {
        const el = document.getElementById('dyn-mark-' + s.id);
        const ptsEl = document.getElementById('dyn-subpts-' + s.id);
        if (el) { el.value = ''; el.classList.remove('calc-input-error'); }
        if (ptsEl) ptsEl.textContent = `— / ${s.coef * 20}`;
      } else {
        ['eval', 'quiz1', 'quiz2', 'exam'].forEach(f => {
          const el = document.getElementById(`dyn-${f}-${s.id}`);
          if (el) { el.value = ''; el.classList.remove('calc-input-error'); }
        });
        const avgEl = document.getElementById('dyn-subavg-' + s.id);
        const ptsEl = document.getElementById('dyn-subpts-' + s.id);
        if (avgEl) avgEl.textContent = '—';
        if (ptsEl) ptsEl.textContent = '—';
      }
    });
    recomputeDynamicCalcOverall();
  }

  function fillSampleDynamicGrades() {
    _dynSpecs.forEach((s, i) => {
      const base = 14 + (i % 4);
      if (_dynMode === 'exam') {
        const el = document.getElementById('dyn-mark-' + s.id);
        if (el) {
          el.value = String(base + 0.5);
          onDynamicCalcInputChange(s.id);
        }
      } else {
        const evalEl = document.getElementById('dyn-eval-' + s.id);
        const q1El = document.getElementById('dyn-quiz1-' + s.id);
        const examEl = document.getElementById('dyn-exam-' + s.id);
        if (evalEl) evalEl.value = String(base + 1);
        if (q1El) q1El.value = String(base);
        if (examEl) examEl.value = String(base + 0.5);
        onDynamicCalcInputChange(s.id);
      }
    });
  }

  return {
    openGradeCalculatorHub,
    openTrimesterCalculator,
    openBemCalculator,
    onTrimesterInputChange,
    recomputeTrimesterOverall,
    resetTrimesterCalculator,
    fillSampleTrimesterGrades,
    onBemInputChange,
    recomputeBemOverall,
    resetBemCalculator,
    fillSampleBemGrades,
    openDynamicCalculator,
    setDynamicCalcMode,
    onDynamicCalcInputChange,
    recomputeDynamicCalcOverall,
    resetDynamicCalculator,
    fillSampleDynamicGrades
  };
});
