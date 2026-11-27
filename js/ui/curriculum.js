/**
 * mordix_ai — متحكم المناهج والدروس والفيديوهات والتمارين (Curriculum UI Controller)
 * يدير استعراض تفاصيل المواد، فهرس الدروس، تتبع الإنجاز، فضاء الدرس، قائمة التشغيل المدمجة، وبنك التمارين
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.CurriculumController = exports;
    root.openSubjectDetail = exports.openSubjectDetail;
    root.openLessonsIndex = exports.openLessonsIndex;
    root.openPhilosophyLessonsIndex = exports.openPhilosophyLessonsIndex;
    root.renderLessons = exports.renderLessons;
    root.filterLessonsList = exports.filterLessonsList;
    root.onLessonsSearchInput = exports.onLessonsSearchInput;
    root.toggleLessonCompletedByIdx = exports.toggleLessonCompletedByIdx;
    root.toggleLessonBookmarkByIdx = exports.toggleLessonBookmarkByIdx;
    root.openLessonHub = exports.openLessonHub;
    root.toggleCurrentLessonCompleted = exports.toggleCurrentLessonCompleted;
    root.toggleCurrentLessonBookmark = exports.toggleCurrentLessonBookmark;
    root.openLessonVideos = exports.openLessonVideos;
    root.renderChannelsVideos = exports.renderChannelsVideos;
    root.filterVideosByChannel = exports.filterVideosByChannel;
    root.playLessonVideoByIdx = exports.playLessonVideoByIdx;
    root.playVideoLesson = exports.playVideoLesson;
    root.playPrevLessonVideo = exports.playPrevLessonVideo;
    root.playNextLessonVideo = exports.playNextLessonVideo;
    root.toggleCurrentVideoWatched = exports.toggleCurrentVideoWatched;
    root.openLessonExercises = exports.openLessonExercises;
    root.renderExercises = exports.renderExercises;
    root.openExerciseByIndex = exports.openExerciseByIndex;
    root.openExerciseModal = exports.openExerciseModal;
    root.closeExerciseModal = exports.closeExerciseModal;
    root.backToCurrentSubject = exports.backToCurrentSubject;
    root.backToCurrentLessons = exports.backToCurrentLessons;
    root.backToCurrentLessonHub = exports.backToCurrentLessonHub;
    root.backToSubjects = exports.backToSubjects;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  let _lessonsCache = [];
  let _lessonsSearchQuery = '';
  let _lessonsStatusFilter = 'all'; // 'all' | 'todo' | 'done' | 'bookmarked'
  let _selectedChannelFilter = 'all';
  let _flatVideosCache = [];
  let _currentVideoIdx = -1;
  let _currentExercises = [];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeArabic(text) {
    return String(text || '')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[إأآا]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ـ/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function getDOM() {
    return {
      screenSubjectDetail: document.getElementById('screen-subject-detail'),
      screenLessonsIndex: document.getElementById('screen-lessons-index'),
      screenLessonHub: document.getElementById('screen-lesson-hub'),
      screenLessonVideos: document.getElementById('screen-lesson-videos'),
      screenVideoPlayer: document.getElementById('screen-video-player'),
      screenLessonExercises: document.getElementById('screen-lesson-exercises'),
      lessonsListContainer: document.getElementById('lessons-list-container'),
      channelsVideosContainer: document.getElementById('channels-videos-container')
    };
  }

  /**
   * تحديث الشريط المائل في الزاوية بقيمة المعامل أو الحجم الساعي الحقيقي للمادة
   */
  function updateSubjectRibbons(subj) {
    if (typeof document === 'undefined' || !subj) return;
    const text = (subj.duration && String(subj.duration).trim())
      ? String(subj.duration).trim()
      : `معامل ${subj.coefficient || 2}`;

    const durationEl = document.getElementById('subject-detail-duration');
    if (durationEl) durationEl.textContent = text;

    if (document.querySelectorAll) {
      document.querySelectorAll('.corner-ribbon').forEach(el => {
        el.textContent = text;
      });
    }
  }

  function updateLessonsProgressBar(subjName, lvl) {
    if (typeof document === 'undefined') return;
    const barEl = document.getElementById('lessons-progress-bar');
    const txtEl = document.getElementById('lessons-progress-text');
    if (!barEl && !txtEl) return;

    const prog = (window.StudentProgress && window.StudentProgress.getSubjectProgress)
      ? window.StudentProgress.getSubjectProgress(lvl, subjName)
      : { completed: 0, total: 0, percent: 0 };

    if (barEl) barEl.style.width = `${prog.percent}%`;
    if (txtEl) txtEl.textContent = `تم إنجاز ${prog.completed} من ${prog.total} درس (${prog.percent}%)`;
  }

  function updateLessonsFilterButtons() {
    if (typeof document === 'undefined') return;
    ['all', 'todo', 'done', 'bookmarked'].forEach(mode => {
      const btn = document.getElementById(`lessons-filter-${mode}`);
      if (!btn) return;
      if (mode === _lessonsStatusFilter) {
        btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-700 text-white border border-brand-700 cursor-pointer transition-all';
      } else {
        btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer transition-all';
      }
    });
  }

  /**
   * تصيير قائمة دروس مادة معينة مع دعم البحث والتصفية وتتبع التقدم
   */
  function renderLessons(subjectTitle) {
    const dom = getDOM();
    if (!dom.lessonsListContainer) return;

    const lvl = (window.appState && window.appState.level) || '3as';
    const allLessons = window.PlatformStore ? window.PlatformStore.getLessons(subjectTitle, lvl) : [];
    _lessonsCache = allLessons || [];

    updateLessonsProgressBar(subjectTitle, lvl);
    updateLessonsFilterButtons();

    if (!_lessonsCache || _lessonsCache.length === 0) {
      dom.lessonsListContainer.innerHTML = `
        <div class="text-center py-12 px-6 bg-slate-50/80 rounded-2xl border border-slate-200">
          <div class="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <svg class="w-6 h-6 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path>
            </svg>
          </div>
          <h4 class="text-sm font-bold text-slate-800 mb-1">لا توجد دروس مسجلة حالياً</h4>
          <p class="text-xs text-slate-500">جاري إدراج المنهاج الرسمي لمادة ${escapeHtml(subjectTitle)}.</p>
        </div>
      `;
      return;
    }

    const normQuery = normalizeArabic(_lessonsSearchQuery);
    const filteredEntries = [];

    _lessonsCache.forEach((lesson, idx) => {
      const isDone = window.StudentProgress
        ? window.StudentProgress.isLessonCompleted(lvl, subjectTitle, lesson.title)
        : false;
      const bmId = `${lvl}::${subjectTitle}::${lesson.title}`;
      const isSaved = window.StudentProgress
        ? window.StudentProgress.isBookmarked('lesson', bmId)
        : false;

      if (_lessonsStatusFilter === 'done' && !isDone) return;
      if (_lessonsStatusFilter === 'todo' && isDone) return;
      if (_lessonsStatusFilter === 'bookmarked' && !isSaved) return;
      if (normQuery && !normalizeArabic(lesson.title).includes(normQuery)) return;

      filteredEntries.push({ lesson, idx, isDone, isSaved });
    });

    if (filteredEntries.length === 0) {
      dom.lessonsListContainer.innerHTML = `
        <div class="text-center py-10 px-6 bg-slate-50/80 rounded-2xl border border-slate-200">
          <h4 class="text-sm font-bold text-slate-800 mb-1">لا توجد دروس مطابقة للتصفية الحالية</h4>
          <p class="text-xs text-slate-500">جرّب مسح نص البحث أو اختيار عرض جميع الدروس.</p>
        </div>
      `;
      return;
    }

    dom.lessonsListContainer.innerHTML = filteredEntries.map(({ lesson, idx, isDone, isSaved }) => {
      const safeTitle = (lesson.title || '').replace(/'/g, "\\'");
      const isActive = window.appState && lesson.title === window.appState.currentLesson;
      return `
        <div onclick="openLessonHub('${safeTitle}')" class="lesson-row-card p-3 sm:p-4 flex items-center justify-between gap-3 ${isActive ? 'is-active-lesson' : ''}" title="انقر لفتح فضاء الدرس وفيديوهاته" role="button" tabindex="0">
          <div class="flex items-center gap-2.5 sm:gap-3.5 overflow-hidden flex-1">
            <button type="button" onclick="event.stopPropagation(); toggleLessonCompletedByIdx(${idx})"
              title="${isDone ? 'إلغاء علامة الإنجاز' : 'تحديد الدرس كمكتمل'}"
              aria-label="${isDone ? 'إلغاء علامة الإنجاز' : 'تحديد الدرس كمكتمل'}"
              class="w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${isDone ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs' : (isActive ? 'border-brand-600 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-500 hover:border-emerald-500')}">
              ${isDone ? `
                <svg class="w-4 h-4 stroke-current stroke-[2.8]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              ` : `<span class="text-xs font-bold">${lesson.id || (idx + 1)}</span>`}
            </button>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm sm:text-base font-bold ${isActive ? 'text-brand-900 font-extrabold' : 'text-slate-800'} truncate">
                  ${escapeHtml(lesson.title)}
                </h3>
                ${isDone ? '<span class="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">مكتمل</span>' : ''}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button type="button" onclick="event.stopPropagation(); toggleLessonBookmarkByIdx(${idx})"
              title="${isSaved ? 'إزالة من المفضلة' : 'حفظ الدرس في المفضلة'}"
              aria-label="${isSaved ? 'إزالة من المفضلة' : 'حفظ الدرس في المفضلة'}"
              class="w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${isSaved ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-white border-slate-200 text-slate-400 hover:text-amber-600 hover:border-amber-300'}">
              <svg class="w-4 h-4 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round">
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
              </svg>
            </button>
            <div class="stat-pill px-2 py-1 hidden sm:flex items-center gap-1.5" title="${lesson.teachers} أساتذة محاضرين">
              <span class="text-xs font-bold text-slate-700">${lesson.teachers}</span>
              <svg class="w-4 h-4 text-indigo-600 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="3" width="13" height="10" rx="1.5"></rect>
                <line x1="12" y1="7" x2="19" y2="7"></line>
                <line x1="15.5" y1="13" x2="15.5" y2="21"></line>
                <circle cx="4.5" cy="6" r="2"></circle>
                <path d="M2 19v-4a2.5 2.5 0 0 1 5 0v4"></path>
              </svg>
            </div>
            <div class="stat-pill px-2.5 py-1 flex items-center gap-1.5" title="${lesson.videos} مقطع فيديو">
              <span class="text-xs sm:text-sm font-bold text-slate-700">${lesson.videos}</span>
              <svg class="w-4 h-4 text-red-600 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3" width="20" height="13" rx="2"></rect>
                <polygon points="10 7 15 9.5 10 12 10 7" fill="currentColor"></polygon>
                <line x1="7" y1="20" x2="17" y2="20"></line>
                <line x1="12" y1="16" x2="12" y2="20"></line>
              </svg>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function filterLessonsList(mode) {
    _lessonsStatusFilter = mode || 'all';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    renderLessons(subjName);
  }

  function onLessonsSearchInput(val) {
    _lessonsSearchQuery = val || '';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    renderLessons(subjName);
  }

  function toggleLessonCompletedByIdx(idx) {
    const lesson = _lessonsCache[idx];
    if (!lesson || !window.StudentProgress) return;
    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    window.StudentProgress.toggleLessonCompleted(lvl, subjName, lesson.title);
    renderLessons(subjName);
  }

  function toggleLessonBookmarkByIdx(idx) {
    const lesson = _lessonsCache[idx];
    if (!lesson || !window.StudentProgress) return;
    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    window.StudentProgress.toggleBookmark({
      id: `${lvl}::${subjName}::${lesson.title}`,
      kind: 'lesson',
      level: lvl,
      subject: subjName,
      title: lesson.title
    });
    renderLessons(subjName);
  }

  /**
   * فتح شاشة فهرس الدروس
   */
  function openLessonsIndex(subjectTitle, isPopState = false) {
    let targetSubj = null;
    const lvl = (window.appState && window.appState.level) || '3as';

    if (typeof subjectTitle === 'string' && subjectTitle.trim() !== '' && window.PlatformStore) {
      const raw = subjectTitle.trim();
      targetSubj = window.PlatformStore.getSubject(raw, lvl);
      if (targetSubj) {
        if (window.appState) {
          window.appState.currentSubject = targetSubj.name;
          if (targetSubj.levelId) {
            window.appState.level = targetSubj.levelId;
          }
        }
        try { sessionStorage.setItem('currentSubject', targetSubj.name); } catch (e) {}
      }
    }

    if (!targetSubj && window.PlatformStore) {
      targetSubj = window.PlatformStore.getSubject(null, lvl);
      if (targetSubj && window.appState) {
        window.appState.currentSubject = targetSubj.name;
      }
    }

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenLessonsIndex) {
      dom.screenLessonsIndex.classList.remove('hidden');
      dom.screenLessonsIndex.classList.add('animate-fadeIn');
    }

    if (targetSubj) updateSubjectRibbons(targetSubj);

    _lessonsSearchQuery = '';
    _lessonsStatusFilter = 'all';
    const searchInput = document.getElementById('lessons-search-input');
    if (searchInput) searchInput.value = '';

    const activeLvl = (window.appState && window.appState.level) || lvl;
    const currentSubjName = targetSubj ? targetSubj.name : ((window.appState && window.appState.currentSubject) || '');
    const lessons = window.PlatformStore ? window.PlatformStore.getLessons(currentSubjName, activeLvl) : [];

    const titleEl = document.getElementById('lessons-index-title') || document.getElementById('lessons-index-subject-title');
    if (titleEl) {
      titleEl.textContent = `فهرس الدروس (${lessons.length})`;
    }

    const breadcrumbSubj = document.getElementById('lessons-breadcrumb-subject-text');
    if (breadcrumbSubj) {
      breadcrumbSubj.textContent = `المادة: ${currentSubjName}`;
    }

    const subtitleEl = document.getElementById('lessons-index-subtitle');
    if (subtitleEl) {
      const lDef = window.LevelRegistry ? window.LevelRegistry.getLevel(activeLvl) : null;
      const lName = lDef ? lDef.name : '';
      subtitleEl.textContent = `المحتوى المفصل لمادة ${currentSubjName} (${lName})`;
    }

    const backBtnText = document.getElementById('lessons-back-btn-text');
    if (backBtnText) {
      backBtnText.textContent = `العودة لفضاء مادة ${currentSubjName}`;
    }

    renderLessons(currentSubjName);

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('lessons');
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openPhilosophyLessonsIndex() {
    openLessonsIndex('الفلسفة');
  }

  /**
   * فتح شاشة تفاصيل المادة (Subject Detail)
   */
  function openSubjectDetail(subjectNameOrId, levelIdOrIsPopState = null, isPopState = false) {
    let lvl = (window.appState && window.appState.level) || '3as';
    let popState = isPopState;

    if (typeof levelIdOrIsPopState === 'boolean') {
      popState = levelIdOrIsPopState;
    } else if (typeof levelIdOrIsPopState === 'string' && levelIdOrIsPopState.trim() !== '') {
      lvl = levelIdOrIsPopState.trim();
      if (window.appState) window.appState.level = lvl;
    }

    if (typeof window.destroyCurrentVideoPlayer === 'function') {
      window.destroyCurrentVideoPlayer();
    }

    let subj = window.PlatformStore ? window.PlatformStore.getSubject(subjectNameOrId, lvl) : null;

    // دعم احتياطي عبر سجل المستويات المركزي في حال تعذر العثور على المادة
    if (!subj && typeof window !== 'undefined' && window.LevelRegistry) {
      const reg = window.LevelRegistry.getSubject(lvl, subjectNameOrId);
      if (reg) {
        subj = {
          id: reg.id,
          levelId: lvl,
          name: reg.name,
          title: reg.name,
          legacyName: reg.legacyName || reg.name,
          coefficient: reg.coefficient || 2,
          icon: reg.icon || 'book-open',
          image: reg.image || '',
          description: reg.description || '',
          lessons: [],
          channelsData: {},
          exercisesData: {},
          reviews: [],
          summaries: [],
          baccalaureate: [],
          exams: []
        };
      }
    }

    if (!subj) return;

    const resolvedLvl = subj.levelId || lvl;
    const lessons = window.PlatformStore ? window.PlatformStore.getLessons(subj.name, resolvedLvl) : [];

    if (window.appState) {
      window.appState.currentSubject = subj.name;
      window.appState.level = resolvedLvl;
      lvl = resolvedLvl;
      if (lessons && lessons.length > 0) {
        window.appState.currentLesson = lessons[0].title;
        try { sessionStorage.setItem('currentLesson', lessons[0].title); } catch (e) {}
      }
    }

    try { sessionStorage.setItem('currentSubject', subj.name); } catch (e) {}

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenSubjectDetail) {
      dom.screenSubjectDetail.classList.remove('hidden');
      dom.screenSubjectDetail.classList.add('animate-fadeIn');
    }

    updateSubjectRibbons(subj);

    // تحديث العناوين والشارات
    const titleEl = document.getElementById('subject-detail-title') || document.getElementById('active-subject-badge');
    if (titleEl) titleEl.textContent = subj.name;

    const descEl = document.getElementById('subject-detail-desc');
    if (descEl) descEl.textContent = subj.description || '';

    const coeffEl = document.getElementById('subject-detail-coeff');
    if (coeffEl) coeffEl.textContent = `معامل ${subj.coefficient || 2}`;

    const activeBadge = document.getElementById('active-subject-badge');
    if (activeBadge && activeBadge !== titleEl) {
      const spanInside = document.getElementById('subject-detail-title');
      if (spanInside) spanInside.textContent = subj.name;
      else activeBadge.textContent = subj.name;
    }

    // تحديث الطور والمستوى والشعبة الخاصة بالمادة ديناميكياً
    const lDef = window.LevelRegistry ? window.LevelRegistry.getLevel(lvl) : null;
    const levelName = lDef ? lDef.name : 'الثالثة ثانوي';
    const branchName = (lvl === '4am')
      ? (lDef && lDef.exam ? `${lDef.exam.name} (${lDef.exam.shortName || 'BEM'})` : 'شهادة التعليم المتوسط (BEM)')
      : ((window.appState && window.appState.branch) || (lDef ? lDef.branch : 'آداب وفلسفة'));

    const branchBadge = document.getElementById('subject-detail-branch');
    if (branchBadge) branchBadge.textContent = branchName;

    const levelBadge = document.getElementById('subject-detail-level');
    if (levelBadge) levelBadge.textContent = levelName;

    const bacText = document.getElementById('subject-detail-bac-text');
    if (bacText) {
      bacText.textContent = (lvl === '4am') ? 'شهادة BEM' : 'البكالوريا';
    }

    const countEl = document.getElementById('subject-detail-lessons-count');
    if (countEl) {
      countEl.textContent = `${lessons.length} درس`;
    }

    const imgEl = document.getElementById('subject-detail-emblem');
    if (imgEl && subj.image) {
      imgEl.src = subj.image;
      imgEl.alt = subj.name;
    }

    // تحديث عدادات الأقسام الخمسة وشريط تقدم المادة
    if (window.PlatformStore) {
      const subjResources = window.PlatformStore.getResourcesBySubject(subj.id || subj.name, lvl) || [];
      const sumCount = subjResources.filter(r => r.type === 'summary' || r.type === 'document').length;
      const examCount = subjResources.filter(r => r.type === 'exam').length;
      const bacType = lvl === '4am' ? 'bem' : 'bac';
      const bacCount = subjResources.filter(r => r.type === bacType).length;
      const revCount = subjResources.filter(r => r.type === 'review').length;

      const setCatCount = (id, count, unit) => {
        const el = document.getElementById(id);
        if (el) el.textContent = `${count} ${unit}`;
      };
      setCatCount('cat-count-lessons', lessons.length, 'درس');
      setCatCount('cat-count-summaries', sumCount, 'ملخص ووثيقة');
      setCatCount('cat-count-exams', examCount, 'نموذج');
      setCatCount('cat-count-bac', bacCount, lvl === '4am' ? 'دورة BEM' : 'دورة');
      setCatCount('cat-count-reviews', revCount, 'مراجعة');
    }

    const progBar = document.getElementById('subject-detail-progress-bar');
    const progTxt = document.getElementById('subject-detail-progress-text');
    if (progBar || progTxt) {
      const prog = (window.StudentProgress && window.StudentProgress.getSubjectProgress)
        ? window.StudentProgress.getSubjectProgress(lvl, subj.name)
        : { completed: 0, total: lessons.length, percent: 0 };
      if (progBar) progBar.style.width = `${prog.percent}%`;
      if (progTxt) progTxt.textContent = `${prog.completed} / ${prog.total} درس مكتمل (${prog.percent}%)`;
    }

    // تصيير أول 5 دروس كمعاينة سريعة
    const previewList = document.getElementById('subject-detail-lessons-preview');
    if (previewList) {
      previewList.innerHTML = lessons.slice(0, 5).map(l => {
        const safeTitle = (l.title || '').replace(/'/g, "\\'");
        return `
          <div onclick="openLessonHub('${safeTitle}')" class="p-3 bg-white rounded-xl border border-slate-200/80 hover:border-brand-500 flex items-center justify-between cursor-pointer transition-colors">
            <span class="text-sm font-bold text-slate-800">${escapeHtml(l.title)}</span>
            <span class="text-xs text-slate-400 font-semibold">${l.videos} فيديو</span>
          </div>
        `;
      }).join('');
    }

    if (!popState && window.AppRouter) {
      window.AppRouter.push('subject');
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * استخراج عنوان الدرس النشط مع المعالجة الاحتياطية المتدرجة
   */
  function resolveActiveLessonTitle(explicitTitle) {
    if (explicitTitle && typeof explicitTitle === 'string' && explicitTitle.trim() !== '' && explicitTitle !== 'undefined') {
      return explicitTitle.trim();
    }
    if (window.appState && window.appState.currentLesson && window.appState.currentLesson !== 'undefined') {
      return window.appState.currentLesson;
    }
    try {
      const stored = sessionStorage.getItem('currentLesson');
      if (stored && stored !== 'undefined') return stored;
    } catch (e) {}

    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    if (window.PlatformStore && subjName) {
      const lessons = window.PlatformStore.getLessons(subjName, lvl);
      if (lessons && lessons.length > 0 && lessons[0].title) {
        return lessons[0].title;
      }
    }
    return '';
  }

  function syncLessonHubActionButtons() {
    if (typeof document === 'undefined') return;
    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    const lessonTitle = (window.appState && window.appState.currentLesson) || '';

    const compBtn = document.getElementById('hub-toggle-complete-btn');
    const compTxt = document.getElementById('hub-toggle-complete-text');
    const isDone = window.StudentProgress
      ? window.StudentProgress.isLessonCompleted(lvl, subjName, lessonTitle)
      : false;

    if (compBtn) {
      compBtn.className = isDone
        ? 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white border border-emerald-700 shadow-xs transition-all cursor-pointer'
        : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 transition-all cursor-pointer';
    }
    if (compTxt) compTxt.textContent = isDone ? 'تم إنجاز هذا الدرس' : 'تحديد الدرس كمكتمل';

    const bmBtn = document.getElementById('hub-toggle-bookmark-btn');
    const bmTxt = document.getElementById('hub-toggle-bookmark-text');
    const bmId = `${lvl}::${subjName}::${lessonTitle}`;
    const isSaved = window.StudentProgress
      ? window.StudentProgress.isBookmarked('lesson', bmId)
      : false;

    if (bmBtn) {
      bmBtn.className = isSaved
        ? 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 shadow-xs transition-all cursor-pointer'
        : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition-all cursor-pointer';
    }
    if (bmTxt) bmTxt.textContent = isSaved ? 'محفوظ في المفضلة' : 'حفظ في المفضلة';
  }

  function toggleCurrentLessonCompleted() {
    if (!window.StudentProgress || !window.appState) return;
    window.StudentProgress.toggleLessonCompleted(window.appState.level, window.appState.currentSubject, window.appState.currentLesson);
    syncLessonHubActionButtons();
  }

  function toggleCurrentLessonBookmark() {
    if (!window.StudentProgress || !window.appState) return;
    const lvl = window.appState.level || '3as';
    const subj = window.appState.currentSubject || '';
    const lesson = window.appState.currentLesson || '';
    window.StudentProgress.toggleBookmark({
      id: `${lvl}::${subj}::${lesson}`,
      kind: 'lesson',
      level: lvl,
      subject: subj,
      title: lesson
    });
    syncLessonHubActionButtons();
  }

  /**
   * فتح فضاء الدرس الموحد (Lesson Hub)
   */
  function openLessonHub(lessonTitleOrIsPopState = null, isPopState = false) {
    let popState = isPopState;
    let explicit = null;
    if (typeof lessonTitleOrIsPopState === 'boolean') {
      popState = lessonTitleOrIsPopState;
    } else if (typeof lessonTitleOrIsPopState === 'string' && lessonTitleOrIsPopState.trim()) {
      explicit = lessonTitleOrIsPopState.trim();
    }

    const activeLesson = resolveActiveLessonTitle(explicit);
    if (window.appState && activeLesson) {
      window.appState.currentLesson = activeLesson;
      try { sessionStorage.setItem('currentLesson', activeLesson); } catch (e) {}
    }

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenLessonHub) {
      dom.screenLessonHub.classList.remove('hidden');
      dom.screenLessonHub.classList.add('animate-fadeIn');
    }

    const titleEl = document.getElementById('lesson-hub-title');
    if (titleEl) titleEl.textContent = activeLesson;

    const subjEl = document.getElementById('lesson-hub-subject');
    if (subjEl && window.appState) subjEl.textContent = window.appState.currentSubject;

    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';

    if (window.PlatformStore) {
      const subjObj = window.PlatformStore.getSubject(subjName, lvl);
      if (subjObj) updateSubjectRibbons(subjObj);
    }

    const videos = window.PlatformStore ? window.PlatformStore.getLessonVideos(subjName, activeLesson, lvl) : [];
    let videoCount = 0;
    videos.forEach(ch => { videoCount += (ch.videos || []).length; });

    const vidCountEl = document.getElementById('hub-videos-count-badge') || document.getElementById('lesson-hub-videos-count');
    if (vidCountEl) vidCountEl.textContent = `${videoCount} مقطع فيديو وشرح`;

    const exs = window.PlatformStore ? window.PlatformStore.getLessonExercises(subjName, activeLesson, lvl) : [];
    const exCountEl = document.getElementById('hub-exercises-count-badge') || document.getElementById('lesson-hub-exercises-count');
    if (exCountEl) exCountEl.textContent = `${exs.length} تمارين وتطبيقات ونماذج`;

    if (window.StudentProgress && activeLesson) {
      window.StudentProgress.recordActivity({
        level: lvl,
        subject: subjName,
        lesson: activeLesson,
        screen: 'hub'
      });
    }
    syncLessonHubActionButtons();

    if (!popState && window.AppRouter) {
      window.AppRouter.push('hub', { lesson: activeLesson, subject: subjName });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderChannelFilterPills(channels) {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('videos-channel-filter');
    if (!container) return;

    if (!channels || channels.length <= 1) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');
    const pills = [{ label: 'كل الأساتذة والقنوات', value: 'all' }].concat(
      channels.map(ch => ({ label: `${ch.channel} (${(ch.videos || []).length})`, value: ch.channel }))
    );

    container.innerHTML = pills.map(p => {
      const isActive = _selectedChannelFilter === p.value;
      const safeVal = (p.value || '').replace(/'/g, "\\'");
      return `
        <button type="button" onclick="filterVideosByChannel('${safeVal}')"
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${isActive ? 'bg-red-600 text-white border-red-600 shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border-slate-200'}">
          ${escapeHtml(p.label)}
        </button>
      `;
    }).join('');
  }

  function filterVideosByChannel(channelName) {
    _selectedChannelFilter = channelName || 'all';
    const activeLesson = resolveActiveLessonTitle(null);
    renderChannelsVideos(activeLesson);
  }

  /**
   * تصيير قنوات وفيديوهات الدرس مع تصفية الأساتذة وتتبع المشاهدة
   */
  function renderChannelsVideos(lessonName) {
    const dom = getDOM();
    if (!dom.channelsVideosContainer) return;

    const activeLesson = resolveActiveLessonTitle(lessonName);
    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    const channels = window.PlatformStore ? window.PlatformStore.getLessonVideos(subjName, activeLesson, lvl) : [];

    // بناء فهرس مسطح لكافة الفيديوهات لدعم المشغل وقائمة التشغيل
    _flatVideosCache = [];
    (channels || []).forEach(ch => {
      (ch.videos || []).forEach(v => {
        if (v && v.title) {
          _flatVideosCache.push({ video: v, channel: ch.channel || '' });
        }
      });
    });

    renderChannelFilterPills(channels);

    if (!channels || channels.length === 0) {
      dom.channelsVideosContainer.innerHTML = `
        <div class="col-span-full text-center py-12 px-6 bg-slate-50/80 rounded-2xl border border-slate-200">
          <h4 class="text-sm font-bold text-slate-800 mb-1">لا توجد شروحات مرئية مسجلة حالياً</h4>
          <p class="text-xs text-slate-500">جاري ربط شروحات الأساتذة لهذا الدرس.</p>
        </div>
      `;
      return;
    }

    const visibleChannels = (_selectedChannelFilter === 'all')
      ? channels
      : channels.filter(c => c.channel === _selectedChannelFilter);

    let runningFlatIdx = 0;
    const channelOffsets = new Map();
    channels.forEach(c => {
      channelOffsets.set(c.channel, runningFlatIdx);
      runningFlatIdx += (c.videos || []).filter(v => v && v.title).length;
    });

    dom.channelsVideosContainer.innerHTML = visibleChannels.map(channel => {
      const vids = (channel.videos || []).filter(v => v && v.title);
      const baseOffset = channelOffsets.get(channel.channel) || 0;

      return `
        <div class="channel-card bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs mb-4">
          <div class="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
            <div class="w-10 h-10 rounded-full bg-brand-50 border border-brand-200 flex items-center justify-center font-bold text-brand-700 shrink-0">
              ${escapeHtml((channel.channel || 'أ')[0])}
            </div>
            <div>
              <h4 class="font-bold text-slate-900 text-sm sm:text-base">${escapeHtml(channel.channel)}</h4>
              <p class="text-xs text-slate-500">${vids.length} شروحات متوفرة</p>
            </div>
          </div>
          <div class="grid grid-cols-1 gap-2.5">
            ${vids.map((vid, vIdx) => {
              const flatIdx = baseOffset + vIdx;
              const isWatched = window.StudentProgress
                ? window.StudentProgress.isVideoWatched(lvl, subjName, activeLesson, vid.title)
                : false;
              const isActiveVid = window.appState &&
                window.appState.currentVideo === vid.title &&
                window.appState.currentChannel === channel.channel;

              let watchUrl = '';
              if (window.VideoPlayerService) {
                const urls = window.VideoPlayerService.resolveVideoUrls(vid, channel.channel);
                watchUrl = urls.watchUrl || '';
              }

              return `
                <div class="video-item-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isActiveVid ? 'is-active-video' : ''}">
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap mb-0.5">
                      <span class="text-xs sm:text-sm font-semibold text-slate-800">${escapeHtml(vid.title)}</span>
                      ${isWatched ? '<span class="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">تمت المشاهدة</span>' : ''}
                    </div>
                    ${vid.duration ? `<span class="text-[11px] text-slate-400 font-medium">المدة: ${escapeHtml(vid.duration)}</span>` : ''}
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button type="button" onclick="playLessonVideoByIdx(${flatIdx})" class="px-3.5 py-1.5 bg-brand-700 text-white hover:bg-brand-800 font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs">
                      <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                      مشاهدة
                    </button>
                    ${watchUrl ? `
                      <a href="${escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"></path></svg>
                        يوتيوب
                      </a>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function playLessonVideoByIdx(flatIdx) {
    const entry = _flatVideosCache[flatIdx];
    if (!entry) return;
    _currentVideoIdx = flatIdx;
    playVideoLesson(entry.video.title, entry.channel);
  }

  /**
   * فتح شاشة فيديوهات الدرس
   */
  function openLessonVideos(lessonTitleOrIsPopState = null, isPopState = false) {
    let popState = isPopState;
    let explicit = null;
    if (typeof lessonTitleOrIsPopState === 'boolean') {
      popState = lessonTitleOrIsPopState;
    } else if (typeof lessonTitleOrIsPopState === 'string' && lessonTitleOrIsPopState.trim()) {
      explicit = lessonTitleOrIsPopState.trim();
    }

    const activeLesson = resolveActiveLessonTitle(explicit);
    if (window.appState && activeLesson) {
      window.appState.currentLesson = activeLesson;
      try { sessionStorage.setItem('currentLesson', activeLesson); } catch (e) {}
    }

    _selectedChannelFilter = 'all';

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenLessonVideos) {
      dom.screenLessonVideos.classList.remove('hidden');
      dom.screenLessonVideos.classList.add('animate-fadeIn');
    }

    const titleEl = document.getElementById('videos-list-title') || document.getElementById('lesson-videos-title');
    if (titleEl) titleEl.textContent = `فهرس فيديوهات: ${activeLesson}`;

    const breadcrumbLesson = document.getElementById('videos-breadcrumb-lesson-text');
    if (breadcrumbLesson) breadcrumbLesson.textContent = `عنوان الدرس: ${activeLesson}`;

    const subtitleEl = document.getElementById('videos-list-subtitle');
    if (subtitleEl && window.appState) {
      subtitleEl.textContent = `شروحات ومحاضرات درس ${activeLesson} لمادة ${window.appState.currentSubject}`;
    }

    renderChannelsVideos(activeLesson);

    if (!popState && window.AppRouter) {
      window.AppRouter.push('videos', { lesson: activeLesson, subject: (window.appState ? window.appState.currentSubject : '') });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderPlayerPlaylist(subjName, currentLesson, lvl, activeVideoTitle, activeChannelName) {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('player-playlist-container');
    const prevBtn = document.getElementById('btn-prev-video');
    const nextBtn = document.getElementById('btn-next-video');

    const channels = window.PlatformStore ? window.PlatformStore.getLessonVideos(subjName, currentLesson, lvl) : [];
    _flatVideosCache = [];
    (channels || []).forEach(ch => {
      (ch.videos || []).forEach(v => {
        if (v && v.title) {
          _flatVideosCache.push({ video: v, channel: ch.channel || '' });
        }
      });
    });

    _currentVideoIdx = _flatVideosCache.findIndex(
      item => item.video.title === activeVideoTitle && (!activeChannelName || item.channel === activeChannelName)
    );
    if (_currentVideoIdx < 0 && _flatVideosCache.length > 0) {
      _currentVideoIdx = _flatVideosCache.findIndex(item => item.video.title === activeVideoTitle);
    }

    if (prevBtn) {
      prevBtn.disabled = _currentVideoIdx <= 0;
    }
    if (nextBtn) {
      nextBtn.disabled = _currentVideoIdx < 0 || _currentVideoIdx >= (_flatVideosCache.length - 1);
    }

    if (!container) return;

    if (_flatVideosCache.length === 0) {
      container.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">لا توجد مقاطع أخرى في هذا الدرس.</p>';
      return;
    }

    container.innerHTML = _flatVideosCache.map((item, idx) => {
      const isCurrent = idx === _currentVideoIdx;
      const isWatched = window.StudentProgress
        ? window.StudentProgress.isVideoWatched(lvl, subjName, currentLesson, item.video.title)
        : false;
      return `
        <button type="button" onclick="playLessonVideoByIdx(${idx})"
          class="w-full text-right p-2.5 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${isCurrent ? 'bg-red-50 border-red-400 shadow-xs' : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-brand-400'}">
          <span class="w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${isCurrent ? 'bg-red-600 text-white' : (isWatched ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500')}">
            ${idx + 1}
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-bold ${isCurrent ? 'text-red-900' : 'text-slate-800'} line-clamp-2 leading-snug">${escapeHtml(item.video.title)}</p>
            <div class="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
              <span class="truncate">${escapeHtml(item.channel)}</span>
              ${item.video.duration ? `<span>• ${escapeHtml(item.video.duration)}</span>` : ''}
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function syncPlayerWatchedButton(lvl, subjName, currentLesson, videoTitle) {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('player-toggle-watched-btn');
    const txt = document.getElementById('player-toggle-watched-text');
    if (!btn) return;
    const isWatched = window.StudentProgress
      ? window.StudentProgress.isVideoWatched(lvl, subjName, currentLesson, videoTitle)
      : false;
    btn.className = isWatched
      ? 'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold border border-emerald-700 transition-all cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs font-bold border border-slate-200 transition-all cursor-pointer';
    if (txt) txt.textContent = isWatched ? 'تمت المشاهدة' : 'تحديد كمشاهد';
  }

  function toggleCurrentVideoWatched() {
    if (!window.StudentProgress || !window.appState) return;
    const lvl = window.appState.level || '3as';
    const subjName = window.appState.currentSubject || '';
    const lesson = window.appState.currentLesson || '';
    const vid = window.appState.currentVideo || '';
    window.StudentProgress.toggleVideoWatched(lvl, subjName, lesson, vid);
    syncPlayerWatchedButton(lvl, subjName, lesson, vid);
    renderPlayerPlaylist(subjName, lesson, lvl, vid, window.appState.currentChannel || '');
  }

  function playPrevLessonVideo() {
    if (_currentVideoIdx > 0) {
      playLessonVideoByIdx(_currentVideoIdx - 1);
    }
  }

  function playNextLessonVideo() {
    if (_currentVideoIdx >= 0 && _currentVideoIdx < _flatVideosCache.length - 1) {
      playLessonVideoByIdx(_currentVideoIdx + 1);
    }
  }

  /**
   * تشغيل مقطع فيديو لدرس داخل المشغل الموحد مع قائمة التشغيل
   */
  function playVideoLesson(videoTitle, channelName, isPopState = false) {
    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenVideoPlayer) {
      dom.screenVideoPlayer.classList.remove('hidden');
      dom.screenVideoPlayer.classList.add('animate-fadeIn');
    }

    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    const currentLesson = resolveActiveLessonTitle(null);

    let vidObj = { title: videoTitle };
    if (window.PlatformStore) {
      const channels = window.PlatformStore.getLessonVideos(subjName, currentLesson, lvl);
      const ch = channels.find(c => c.channel === channelName) || channels.find(c => (c.videos || []).some(v => v.title === videoTitle));
      if (ch && ch.videos) {
        const found = ch.videos.find(v => v.title === videoTitle);
        if (found) vidObj = found;
        if (!channelName && ch.channel) channelName = ch.channel;
      }
    }

    let urls = { watchUrl: '', embedUrl: '', youtubeId: null };
    if (window.VideoPlayerService) {
      urls = window.VideoPlayerService.resolveVideoUrls(vidObj, channelName);
    }

    if (window.appState) {
      window.appState.currentLesson = currentLesson;
      window.appState.currentVideo = videoTitle;
      window.appState.currentChannel = channelName || '';
      window.appState.currentYouTubeUrl = urls.watchUrl;
      window.appState.currentEmbedUrl = urls.embedUrl;
      window.appState.isPlaying = true;
    }

    // تحديث جميع معرفات المشغل الحقيقية في index.html
    const playerTitleEl = document.getElementById('player-video-title') || document.getElementById('video-player-title');
    if (playerTitleEl) playerTitleEl.textContent = videoTitle;

    const legacyTitleEl = document.getElementById('video-player-title');
    if (legacyTitleEl && legacyTitleEl !== playerTitleEl) legacyTitleEl.textContent = videoTitle;

    const playerChannelEl = document.getElementById('player-channel-title') || document.getElementById('video-player-channel');
    if (playerChannelEl) playerChannelEl.textContent = channelName ? `قناة: ${channelName}` : 'منصة mordix_ai';

    const legacyChEl = document.getElementById('video-player-channel');
    if (legacyChEl && legacyChEl !== playerChannelEl) legacyChEl.textContent = channelName || '';

    const breadcrumbTitleEl = document.getElementById('player-breadcrumb-title');
    if (breadcrumbTitleEl) breadcrumbTitleEl.textContent = videoTitle;

    const directBtn = document.getElementById('btn-open-youtube');
    if (directBtn) {
      directBtn.href = urls.watchUrl || '#';
      directBtn.classList.toggle('opacity-50', !urls.watchUrl);
    }

    if (window.StudentProgress && videoTitle) {
      window.StudentProgress.markVideoWatched(lvl, subjName, currentLesson, videoTitle);
      window.StudentProgress.recordActivity({
        level: lvl,
        subject: subjName,
        lesson: currentLesson,
        video: videoTitle,
        channel: channelName || '',
        screen: 'player'
      });
    }

    renderPlayerPlaylist(subjName, currentLesson, lvl, videoTitle, channelName || '');
    syncPlayerWatchedButton(lvl, subjName, currentLesson, videoTitle);

    if (window.VideoPlayerService) {
      window.VideoPlayerService.playEmbed();
    }

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('player');
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * تصيير تمارين الدرس
   */
  function renderExercises(lessonTitle) {
    const container = document.getElementById('exercises-container') || document.getElementById('lesson-exercises-container');
    if (!container) return;

    const activeLesson = resolveActiveLessonTitle(lessonTitle);
    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    const exs = window.PlatformStore ? window.PlatformStore.getLessonExercises(subjName, activeLesson, lvl) : [];
    _currentExercises = exs || [];

    if (!_currentExercises || _currentExercises.length === 0) {
      container.innerHTML = `
        <div class="col-span-full text-center py-12 px-6 bg-slate-50/80 rounded-2xl border border-slate-200">
          <h4 class="text-sm font-bold text-slate-800 mb-1">لا توجد تمارين مسجلة حالياً لهذا الدرس</h4>
          <p class="text-xs text-slate-500">جاري إدراج التمارين والمسائل التدريبية قريباً.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = _currentExercises.map((ex, idx) => {
      const num = idx + 1;
      const title = ex.title || `تمرين ${num}`;
      const badgeLabel = ex.method || ex.type || 'تمرين تطبيقي';
      const hasLinkedResource = !!(ex.resourceId && window.PlatformStore && window.PlatformStore.getResourceById(ex.resourceId));
      const safeResId = hasLinkedResource ? String(ex.resourceId).replace(/'/g, "\\'") : '';
      const pdfUrl = ex.directPdfUrl || ex.url || ex.source_url || '';

      return `
        <div class="exercise-item-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div>
            <div class="flex items-center justify-between mb-3 gap-2">
              <span class="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                ${num}
              </span>
              <div class="flex items-center gap-2">
                ${ex.hasSolution ? '<span class="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-bold">مع الحل</span>' : ''}
                <span class="text-xs bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-md font-semibold">${escapeHtml(badgeLabel)}</span>
              </div>
            </div>
            <h4 class="font-bold text-slate-900 text-sm sm:text-base mb-2">${escapeHtml(title)}</h4>
            <p class="text-xs text-slate-600 line-clamp-3 leading-relaxed">${escapeHtml(ex.question || ex.problem || (ex.teacher ? `إعداد الأستاذ: ${ex.teacher}` : 'انقر لعرض نص التمرين والحل النموذجي'))}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${hasLinkedResource ? `
              <button type="button" onclick="openResourceViewer('${safeResId}', 'problem')" class="flex-1 py-2 px-3 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer text-center">
                عرض التمرين والحل
              </button>
            ` : `
              <button type="button" onclick="openExerciseByIndex(${idx})" class="flex-1 py-2 px-3 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer text-center">
                عرض نص التمرين
              </button>
            `}
            ${pdfUrl ? `
              <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors border border-slate-200">
                فتح PDF
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function openExerciseByIndex(idx) {
    const ex = _currentExercises[idx];
    if (!ex) return;

    if (ex.resourceId && window.PlatformStore && window.PlatformStore.getResourceById(ex.resourceId) && typeof window.openResourceViewer === 'function') {
      window.openResourceViewer(ex.resourceId, 'problem');
      return;
    }

    const num = idx + 1;
    const title = ex.title || `تمرين ${num}`;
    const qText = ex.question || ex.problem || 'التمرين متاح عبر الوثيقة المرفقة.';
    const rubric = Array.isArray(ex.rubric) ? ex.rubric : [];
    const pdfUrl = ex.directPdfUrl || ex.url || ex.source_url || '';
    openExerciseModal(num, title, qText, rubric, pdfUrl, ex.method || ex.type || 'تمرين تطبيقي');
  }

  /**
   * فتح شاشة تمارين الدرس
   */
  function openLessonExercises(lessonTitleOrIsPopState = null, isPopState = false) {
    let popState = isPopState;
    let explicit = null;
    if (typeof lessonTitleOrIsPopState === 'boolean') {
      popState = lessonTitleOrIsPopState;
    } else if (typeof lessonTitleOrIsPopState === 'string' && lessonTitleOrIsPopState.trim()) {
      explicit = lessonTitleOrIsPopState.trim();
    }

    const activeLesson = resolveActiveLessonTitle(explicit);
    if (window.appState && activeLesson) {
      window.appState.currentLesson = activeLesson;
      try { sessionStorage.setItem('currentLesson', activeLesson); } catch (e) {}
    }

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenLessonExercises) {
      dom.screenLessonExercises.classList.remove('hidden');
      dom.screenLessonExercises.classList.add('animate-fadeIn');
    }

    const lvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || '';
    const exs = window.PlatformStore ? window.PlatformStore.getLessonExercises(subjName, activeLesson, lvl) : [];

    const titleEl = document.getElementById('exercises-list-title') || document.getElementById('lesson-exercises-title');
    if (titleEl) {
      titleEl.textContent = `قائمة التمارين (${exs.length})`;
    }

    const breadcrumbLesson = document.getElementById('exercises-breadcrumb-lesson-text');
    if (breadcrumbLesson) {
      breadcrumbLesson.textContent = `عنوان الدرس: ${activeLesson}`;
    }

    const subtitleEl = document.getElementById('exercises-list-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent = `تطبيقات وتمارين ونماذج لدرس ${activeLesson} لمادة ${subjName}`;
    }

    renderExercises(activeLesson);

    if (!popState && window.AppRouter) {
      window.AppRouter.push('exercises', { lesson: activeLesson, subject: subjName });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openExerciseModal(exNumber, exTitle, questionText, rubric = [], pdfUrl = '', tagLabel = 'تمرين تطبيقي') {
    const modal = document.getElementById('exercise-detail-modal') || document.getElementById('exercise-modal');
    if (!modal) return;

    const tagEl = document.getElementById('exercise-modal-tag');
    const titleEl = document.getElementById('exercise-modal-title');
    const qEl = document.getElementById('exercise-modal-question') || document.getElementById('exercise-modal-body');
    const rubricBox = document.getElementById('exercise-modal-rubric-box');
    const rubricList = document.getElementById('exercise-modal-rubric-list');
    const pdfBtn = document.getElementById('exercise-modal-pdf-btn');

    if (tagEl) tagEl.textContent = tagLabel || 'تمرين تطبيقي';
    if (titleEl) titleEl.textContent = `${exTitle || 'تمرين'} (${exNumber})`;
    if (qEl) qEl.textContent = questionText || 'نص التمرين غير متوفر حالياً.';

    if (rubricBox && rubricList) {
      if (Array.isArray(rubric) && rubric.length > 0) {
        rubricBox.classList.remove('hidden');
        rubricList.innerHTML = rubric.map(item => `<li>${escapeHtml(item)}</li>`).join('');
      } else {
        rubricBox.classList.add('hidden');
        rubricList.innerHTML = '';
      }
    }

    if (pdfBtn) {
      if (pdfUrl) {
        pdfBtn.href = pdfUrl;
        pdfBtn.classList.remove('hidden');
      } else {
        pdfBtn.href = '#';
        pdfBtn.classList.add('hidden');
      }
    }

    modal.classList.remove('hidden');
  }

  function closeExerciseModal() {
    const modal = document.getElementById('exercise-detail-modal') || document.getElementById('exercise-modal');
    if (modal) modal.classList.add('hidden');
  }

  function backToCurrentSubject() {
    const lvl = (window.appState && window.appState.level) || '3as';
    let subj = (window.appState && window.appState.currentSubject);
    if (!subj && window.LevelRegistry) {
      const lDef = window.LevelRegistry.getLevel(lvl);
      if (lDef && lDef.subjects && lDef.subjects.length > 0) subj = lDef.subjects[0].name;
    }
    openSubjectDetail(subj || 'الفلسفة');
  }

  function backToCurrentLessons() {
    const lvl = (window.appState && window.appState.level) || '3as';
    let subj = (window.appState && window.appState.currentSubject);
    if (!subj && window.LevelRegistry) {
      const lDef = window.LevelRegistry.getLevel(lvl);
      if (lDef && lDef.subjects && lDef.subjects.length > 0) subj = lDef.subjects[0].name;
    }
    openLessonsIndex(subj || 'الفلسفة');
  }

  function backToCurrentLessonHub() {
    const activeLesson = resolveActiveLessonTitle(null);
    openLessonHub(activeLesson);
  }

  function backToSubjects() {
    if (typeof window.showDashboard === 'function') {
      window.showDashboard();
    }
  }

  return {
    openSubjectDetail,
    openLessonsIndex,
    openPhilosophyLessonsIndex,
    renderLessons,
    filterLessonsList,
    onLessonsSearchInput,
    toggleLessonCompletedByIdx,
    toggleLessonBookmarkByIdx,
    openLessonHub,
    toggleCurrentLessonCompleted,
    toggleCurrentLessonBookmark,
    openLessonVideos,
    renderChannelsVideos,
    filterVideosByChannel,
    playLessonVideoByIdx,
    playVideoLesson,
    playPrevLessonVideo,
    playNextLessonVideo,
    toggleCurrentVideoWatched,
    openLessonExercises,
    renderExercises,
    openExerciseByIndex,
    openExerciseModal,
    closeExerciseModal,
    backToCurrentSubject,
    backToCurrentLessons,
    backToCurrentLessonHub,
    backToSubjects
  };
});
