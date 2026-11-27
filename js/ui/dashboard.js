/**
  * mordix_ai — متحكم لوحة التحكم والبطاقات التعليمية (Dashboard UI Controller)
 * يقوم بتصيير بطاقات المواد ديناميكياً للطورين المعتمدين (4AM و 3AS آداب وفلسفة)
 * مع مؤشرات التقدم، متابعة التعلم، المحفوظات، وحاسبة المعدل الشاملة
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.DashboardController = exports;
    root.showDashboard = exports.showDashboard;
    root.renderDashboardSubjects = exports.renderDashboardSubjects;
    root.updateActiveSubjectCardUI = exports.updateActiveSubjectCardUI;
    root.updateSubjectCardsDynamicData = exports.updateSubjectCardsDynamicData;
    root.formatLessonCount = exports.formatLessonCount;
    root.setActiveHeaderTab = exports.setActiveHeaderTab;
    root.openLevelGradeCalculator = exports.openLevelGradeCalculator;
    root.resumeLastActivity = exports.resumeLastActivity;
    root.openBookmarkItem = exports.openBookmarkItem;
    root.removeBookmarkItem = exports.removeBookmarkItem;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * تنسيق عدد الدروس بقواعد الجموع العربية السليمة
   */
  function formatLessonCount(count) {
    if (count === 1) return 'درس واحد';
    if (count === 2) return 'درسان';
    if (count >= 3 && count <= 10) return `${count} دروس`;
    return `${count} درساً`;
  }

  /**
   * تحديث إحصائيات الترحيب والمبدل السريع للمستويات الثلاثة المعتمدة
   */
  function updateDashboardHeroAndSwitcher(levelId) {
    if (typeof document === 'undefined') return;
    const lvl = levelId || (window.appState && window.appState.level) || '3as';

    // تمييز زر المستوى النشط في المبدل السريع (4am | 1as | 3as)
    document.querySelectorAll('[data-quick-level]').forEach(btn => {
      const btnLvl = btn.getAttribute('data-quick-level');
      if (btnLvl === lvl) {
        btn.className = 'px-3.5 py-2 rounded-xl text-xs font-extrabold bg-white text-slate-900 shadow-md transition-all cursor-pointer';
      } else {
        btn.className = 'px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 transition-all cursor-pointer';
      }
    });

    // إحصائيات المستوى من PlatformStore و StudentProgress
    const stats = (window.PlatformStore && window.PlatformStore.getLevelStats)
      ? window.PlatformStore.getLevelStats(lvl)
      : { totalLessons: 0, totalVideos: 0, totalResources: 0 };

    const progress = (window.StudentProgress && window.StudentProgress.getLevelProgress)
      ? window.StudentProgress.getLevelProgress(lvl)
      : { completedLessons: 0, totalLessons: stats.totalLessons, percent: 0 };

    const lessonsEl = document.getElementById('dash-stat-lessons');
    const videosEl = document.getElementById('dash-stat-videos');
    const resourcesEl = document.getElementById('dash-stat-resources');
    const progressEl = document.getElementById('dash-stat-progress');

    if (lessonsEl) lessonsEl.textContent = String(stats.totalLessons || 0);
    if (videosEl) videosEl.textContent = String(stats.totalVideos || 0);
    if (resourcesEl) resourcesEl.textContent = String(stats.totalResources || 0);
    if (progressEl) progressEl.textContent = `${progress.percent || 0}%`;

    // تحديث وصف بطاقة حاسبة المعدل السريعة حسب المستوى
    const calcDescEl = document.getElementById('quick-calc-subtitle');
    if (calcDescEl) {
      if (lvl === '4am') {
        calcDescEl.textContent = 'المعدل الفصلي وشهادة التعليم المتوسط BEM (11 مادة)';
      } else {
        calcDescEl.textContent = 'المعدل الفصلي ومحاكاة شهادة البكالوريا BAC (7 مواد)';
      }
    }
  }

  /**
   * تصيير بطاقة متابعة التعلم وقائمة المحفوظات للمستوى الحالي
   */
  function renderContinueAndBookmarks(levelId) {
    if (typeof document === 'undefined') return;
    const lvl = levelId || (window.appState && window.appState.level) || '3as';

    // 1. بطاقة متابعة من حيث توقفت
    const continueSection = document.getElementById('dashboard-continue-card');
    if (continueSection) {
      const last = (window.StudentProgress && window.StudentProgress.getLastActivity)
        ? window.StudentProgress.getLastActivity(lvl)
        : null;

      if (!last || (!last.lesson && !last.resourceId)) {
        continueSection.classList.add('hidden');
      } else {
        continueSection.classList.remove('hidden');
        const labelEl = document.getElementById('continue-activity-title');
        const subEl = document.getElementById('continue-activity-subtitle');
        const titleText = last.video || last.lesson || last.resourceTitle || last.subject;
        const subText = last.subject
          ? `${last.subject}${last.lesson && last.video ? ` • ${last.lesson}` : ''}`
          : 'استئناف المراجعة';

        if (labelEl) labelEl.textContent = titleText;
        if (subEl) subEl.textContent = subText;
      }
    }

    // 2. قسم المحفوظات والمفضلة
    const bookmarksSection = document.getElementById('dashboard-bookmarks-section');
    const bookmarksList = document.getElementById('dashboard-bookmarks-list');
    if (bookmarksSection && bookmarksList) {
      const items = (window.StudentProgress && window.StudentProgress.getBookmarks)
        ? window.StudentProgress.getBookmarks(lvl)
        : [];

      if (!items || items.length === 0) {
        bookmarksSection.classList.add('hidden');
        bookmarksList.innerHTML = '';
      } else {
        bookmarksSection.classList.remove('hidden');
        bookmarksList.innerHTML = items.slice(0, 8).map((item, idx) => {
          const kindLabel = item.kind === 'lesson' ? 'درس محفوظ' : 'وثيقة محفوظة';
          const safeKind = escapeHtml(item.kind);
          const safeId = escapeHtml(item.id);
          return `
            <div class="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between gap-3 hover:border-brand-500 transition-all shadow-xs">
              <button type="button" onclick="openBookmarkItem(${idx})" class="min-w-0 flex-1 text-right cursor-pointer group">
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-md ${item.kind === 'lesson' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${kindLabel}</span>
                  <span class="text-[11px] font-semibold text-slate-400 truncate">${escapeHtml(item.subject)}</span>
                </div>
                <p class="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-brand-700 truncate">${escapeHtml(item.title)}</p>
              </button>
              <button type="button" onclick="removeBookmarkItem('${safeKind}', '${safeId}')" title="إزالة من المفضلة" aria-label="إزالة من المفضلة"
                class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer">
                <svg class="w-4 h-4 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          `;
        }).join('');
      }
    }
  }

  function resumeLastActivity() {
    const lvl = (window.appState && window.appState.level) || '3as';
    const last = window.StudentProgress ? window.StudentProgress.getLastActivity(lvl) : null;
    if (!last) return;

    if (window.appState) {
      window.appState.level = last.level || lvl;
      if (last.subject) window.appState.currentSubject = last.subject;
      if (last.lesson) window.appState.currentLesson = last.lesson;
    }

    if (last.screen === 'player' && last.video && typeof window.playVideoLesson === 'function') {
      window.playVideoLesson(last.video, last.channel || '');
    } else if (last.screen === 'resource-viewer' && last.resourceId && typeof window.openResourceViewer === 'function') {
      window.openResourceViewer(last.resourceId, 'problem');
    } else if (last.lesson && typeof window.openLessonHub === 'function') {
      window.openLessonHub(last.lesson);
    } else if (last.subject && typeof window.openSubjectDetail === 'function') {
      window.openSubjectDetail(last.subject, last.level || lvl);
    }
  }

  function openBookmarkItem(idx) {
    const lvl = (window.appState && window.appState.level) || '3as';
    const items = window.StudentProgress ? window.StudentProgress.getBookmarks(lvl) : [];
    const item = items[idx];
    if (!item) return;

    if (window.appState) {
      window.appState.level = item.level || lvl;
      if (item.subject) window.appState.currentSubject = item.subject;
    }

    if (item.kind === 'lesson' && typeof window.openLessonHub === 'function') {
      window.openLessonHub(item.title);
    } else if (item.kind === 'resource' && item.resourceId && typeof window.openResourceViewer === 'function') {
      window.openResourceViewer(item.resourceId, 'problem');
    }
  }

  function removeBookmarkItem(kind, id) {
    if (!window.StudentProgress) return;
    window.StudentProgress.toggleBookmark({ kind, id });
    const lvl = (window.appState && window.appState.level) || '3as';
    renderContinueAndBookmarks(lvl);
  }

  /**
   * فتح حاسبة المعدل المناسبة للمستوى النشط (4AM أو 3AS)
   */
  function openLevelGradeCalculator() {
    const lvl = (window.appState && window.appState.level) || '3as';
    if (lvl === '4am' && typeof window.openGradeCalculatorHub === 'function') {
      window.openGradeCalculatorHub();
    } else if (typeof window.openDynamicCalculator === 'function') {
      window.openDynamicCalculator('3as');
    } else if (typeof window.openGradeCalculatorHub === 'function') {
      window.openGradeCalculatorHub();
    }
  }

  /**
   * تصيير قالب بطاقة مادة واحدة ديناميكياً مع شريط التقدم
   */
  function renderSubjectCard(subject, levelId) {
    if (!subject) return '';

    const subjId = subject.id || '';
    const subjName = subject.name || subject.title || '';
    const coeff = typeof subject.coefficient === 'number' ? subject.coefficient : 2;
    const lessons = (window.PlatformStore && window.PlatformStore.getLessons)
      ? window.PlatformStore.getLessons(subjId || subjName, levelId)
      : (subject.lessons || []);
    const lessonCount = (lessons && lessons.length) ? lessons.length : 0;
    const resCount = (window.PlatformStore && window.PlatformStore.getResourcesBySubject)
      ? window.PlatformStore.getResourcesBySubject(subjId || subjName, levelId).length
      : 0;
    const prog = (window.StudentProgress && window.StudentProgress.getSubjectProgress)
      ? window.StudentProgress.getSubjectProgress(levelId, subjName)
      : { completed: 0, total: lessonCount, percent: 0 };

    const imgSrc = subject.image || 'assets/subjects/Philosophy.png';
    const safeArg = escapeHtml((subjId || subjName).replace(/'/g, "\\'"));
    const safeLvl = escapeHtml((levelId || '3as').replace(/'/g, "\\'"));

    return `
      <div onclick="openSubjectDetail('${safeArg}', '${safeLvl}')" 
           data-subject="${escapeHtml(subjName)}" 
           data-subject-id="${escapeHtml(subjId)}" 
           role="button" 
           tabindex="0" 
           class="mordix-subject-card subject-card group">
        <div class="flex items-center gap-3.5 min-w-0 flex-1">
          <div class="mordix-subject-emblem-wrap">
            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(subjName)}" class="mordix-subject-emblem" loading="lazy" width="96" height="96">
          </div>
          <div class="mordix-subject-info flex-1">
            <h3 class="mordix-subject-title font-heading">${escapeHtml(subjName)}</h3>
            <p class="mordix-subject-meta" data-subject-meta="${escapeHtml(subjName)}">
              معامل ${coeff} • ${formatLessonCount(lessonCount)}${resCount > 0 ? ` • ${resCount} وثيقة` : ''}
            </p>
            ${lessonCount > 0 ? `
              <div class="mt-2 flex items-center gap-2">
                <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden max-w-[120px]">
                  <div class="h-full bg-emerald-500 rounded-full transition-all duration-300" style="width: ${prog.percent}%"></div>
                </div>
                <span class="text-[10px] font-bold text-slate-400">${prog.completed}/${lessonCount}</span>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="mordix-subject-action">
          <span class="mordix-subject-btn">
            <span>دخول المادة</span>
            <svg class="w-4 h-4 stroke-current stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 18-6-6 6-6"></path>
            </svg>
          </span>
        </div>
      </div>
    `.trim();
  }

  /**
   * تصيير شبكة المواد للطور المختار ديناميكياً (Data-Driven Dashboard Grid)
   */
  function renderDashboardSubjects(levelId) {
    if (typeof document === 'undefined') return;

    const lvl = levelId || (window.appState && window.appState.level) || '3as';
    const container = document.getElementById('dashboard-subjects-container');

    if (container) {
      let subjects = [];
      if (window.LevelRegistry) {
        subjects = window.LevelRegistry.getSubjects(lvl);
      }
      if (!subjects || subjects.length === 0) {
        if (window.PlatformStore) subjects = window.PlatformStore.getAllSubjects(lvl);
      }

      container.innerHTML = (subjects || []).map(s => renderSubjectCard(s, lvl)).join('\n');
    }

    // دعم احتياطي للحاويات القديمة
    const grid3as = document.getElementById('dashboard-subjects-3as');
    const grid4am = document.getElementById('dashboard-subjects-4am');

    if (grid3as) grid3as.classList.toggle('hidden', lvl !== '3as');
    if (grid4am) grid4am.classList.toggle('hidden', lvl !== '4am');

    updateDashboardHeroAndSwitcher(lvl);
    renderContinueAndBookmarks(lvl);
  }

  /**
   * تمييز المادة النشطة في لوحة التحكم
   */
  function updateActiveSubjectCardUI() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const cards = document.querySelectorAll('[data-subject]');
    if (!cards || !cards.forEach) return;
    cards.forEach(card => {
      if (window.appState && card.getAttribute('data-subject') === window.appState.currentSubject) {
        card.classList.add('is-active-subject');
      } else {
        card.classList.remove('is-active-subject');
      }
    });
  }

  /**
   * تحديث الأرقام الوصفية في بطاقات المواد ديناميكياً
   */
  function updateSubjectCardsDynamicData() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const cards = document.querySelectorAll('[data-subject]');
    if (!cards || !cards.forEach) return;

    cards.forEach(card => {
      const subjectName = card.getAttribute('data-subject');
      if (!subjectName) return;
      const subjId = card.getAttribute('data-subject-id');
      const is4am = (card.closest && card.closest('#dashboard-subjects-4am')) || (subjId && subjId.endsWith('_4am'));
      const levelKey = is4am ? '4am' : ((window.appState && window.appState.level) || '3as');

      if (window.PlatformStore) {
        const subj = window.PlatformStore.getSubject(subjId || subjectName, levelKey);
        const lessons = window.PlatformStore.getLessons(subjId || subjectName, levelKey);
        const resCount = window.PlatformStore.getResourcesBySubject(subjId || subjectName, levelKey).length;
        const coeff = (subj && typeof subj.coefficient === 'number') ? subj.coefficient : 2;
        const lessonCount = (lessons && lessons.length) ? lessons.length : ((subj && subj.lessons) ? subj.lessons.length : 0);

        const metaEl = card.querySelector('[data-subject-meta]');
        if (metaEl) {
          metaEl.textContent = `معامل ${coeff} • ${formatLessonCount(lessonCount)}${resCount > 0 ? ` • ${resCount} وثيقة` : ''}`;
        }
      }
    });
  }

  /**
   * تبديل التبويب النشط في رأس الصفحة
   */
  function setActiveHeaderTab(tabName) {
    if (typeof document === 'undefined') return;
    const tabSubjects = document.getElementById('tab-subjects');
    const tabAccount = document.getElementById('tab-account');
    const tabSubs = document.getElementById('tab-subs');

    if (tabSubjects) tabSubjects.classList.remove('active');
    if (tabAccount) tabAccount.classList.remove('active');
    if (tabSubs) tabSubs.classList.remove('active');

    if (tabName === 'subjects' && tabSubjects) tabSubjects.classList.add('active');
    else if (tabName === 'account' && tabAccount) tabAccount.classList.add('active');
    else if (tabName === 'subs' && tabSubs) tabSubs.classList.add('active');
  }

  /**
   * عرض شاشة لوحة التحكم الرئيسية
   */
  function showDashboard(isPopState = false) {
    if (typeof window.hideAllScreens === 'function') {
      window.hideAllScreens();
    }

    const screenDashboard = document.getElementById('screen-dashboard');
    if (screenDashboard) {
      screenDashboard.classList.remove('hidden');
      screenDashboard.classList.add('animate-fadeIn');
    }

    if (window.StudentProfile) {
      const profile = window.StudentProfile.load();
      if (profile) {
        window.StudentProfile.applyToUI(profile);
      }
    }

    const lvl = (window.appState && window.appState.level) || '3as';
    renderDashboardSubjects(lvl);

    setActiveHeaderTab('subjects');
    updateActiveSubjectCardUI();
    updateSubjectCardsDynamicData();

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('dashboard');
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // دعم إمكانية الوصول والتنقل عبر لوحة المفاتيح
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeEl = document.activeElement;
        if (activeEl && activeEl.matches && activeEl.matches('.subject-card[tabindex="0"], .mordix-subject-card[tabindex="0"], .calc-hub-card[tabindex="0"]')) {
          e.preventDefault();
          activeEl.click();
        }
      }
    });
  }

  return {
    formatLessonCount,
    renderSubjectCard,
    renderDashboardSubjects,
    updateActiveSubjectCardUI,
    updateSubjectCardsDynamicData,
    setActiveHeaderTab,
    showDashboard,
    openLevelGradeCalculator,
    resumeLastActivity,
    openBookmarkItem,
    removeBookmarkItem
  };
});
