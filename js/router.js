/**
 * mordix_ai — نظام التوجيه وتاريخ المتصفح (Browser History & Router)
 * يدير التنقل وحفظ الحالة وسجل المتصفح بدون اقتران مع تفاصيل المواد
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AppRouter = factory();
    root.pushNavigationState = root.AppRouter.push.bind(root.AppRouter);
    root.handleNavigationPop = root.AppRouter.handlePop.bind(root.AppRouter);
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const screenHandlers = new Map();

  const AppRouter = {
    /**
     * تسجيل معالج لعرض شاشة معينة (Screen Handler)
     */
    registerHandler(screenName, handlerFn) {
      if (typeof handlerFn === 'function') {
        screenHandlers.set(screenName, handlerFn);
      }
    },

    /**
     * دفع حالة جديدة في سجل المتصفح (pushState)
     */
    push(screenName, extraData = {}) {
      try {
        if (typeof window !== 'undefined' && window.history && window.history.pushState) {
          const stateData = {
            screen: screenName,
            ...(window.appState ? {
              subject: window.appState.currentSubject,
              lesson: window.appState.currentLesson,
              video: window.appState.currentVideo,
              channel: window.appState.currentChannel,
              level: window.appState.level
            } : {}),
            ...extraData
          };
          window.history.pushState(stateData, '');
        }
      } catch (e) {
        // حماية عند العمل داخل بيئات مقيدة
      }
    },

    /**
     * استبدال الحالة الحالية في سجل المتصفح (replaceState)
     */
    replace(screenName, extraData = {}) {
      try {
        if (typeof window !== 'undefined' && window.history && window.history.replaceState) {
          const stateData = {
            screen: screenName,
            ...(window.appState ? {
              subject: window.appState.currentSubject,
              lesson: window.appState.currentLesson,
              video: window.appState.currentVideo,
              channel: window.appState.currentChannel,
              level: window.appState.level
            } : {}),
            ...extraData
          };
          window.history.replaceState(stateData, '');
        }
      } catch (e) {}
    },

    /**
     * العودة خطوة للخلف
     */
    back() {
      if (typeof window !== 'undefined' && window.history) {
        window.history.back();
      }
    },

    /**
     * معالجة حدث الرجوع أو التقدم بالمتصفح (popstate)
     */
    handlePop(state) {
      const currentState = state || (typeof window !== 'undefined' && window.history ? window.history.state : null);

      if (currentState && currentState.screen) {
        // تحديث الحالة النشطة إذا كانت متوفرة
        if (typeof window !== 'undefined' && window.appState) {
          if (currentState.subject) {
            window.appState.currentSubject = currentState.subject;
            try { sessionStorage.setItem('currentSubject', window.appState.currentSubject); } catch (e) {}
          }
          if (currentState.lesson) {
            window.appState.currentLesson = currentState.lesson;
            try { sessionStorage.setItem('currentLesson', window.appState.currentLesson); } catch (e) {}
          }
          if (currentState.video) window.appState.currentVideo = currentState.video;
          if (currentState.channel) window.appState.currentChannel = currentState.channel;
          if (currentState.level) window.appState.level = currentState.level;
        }

        // استدعاء المعالج المسجل للشاشة إن وجد
        const handler = screenHandlers.get(currentState.screen);
        if (handler) {
          handler(currentState);
          return;
        }

        // مسار بديل متوافق مع الدوال العامة الحالية
        this._dispatchLegacyScreen(currentState.screen, currentState);
      } else {
        if (typeof window !== 'undefined' && typeof window.showDashboard === 'function') {
          window.showDashboard(true);
        }
      }
    },

    /**
     * توجيه الحالات القديمة المتوافقة
     */
    _dispatchLegacyScreen(screen, state) {
      if (typeof window === 'undefined') return;

      switch (screen) {
        case 'dashboard':
          if (typeof window.showDashboard === 'function') window.showDashboard(true);
          break;
        case 'subject':
          if (typeof window.openSubjectDetail === 'function') {
            window.openSubjectDetail(window.appState.currentSubject, true);
          }
          break;
        case 'lessons':
          if (typeof window.openLessonsIndex === 'function') {
            window.openLessonsIndex(window.appState.currentSubject, true);
          }
          break;
        case 'hub':
          if (typeof window.openLessonHub === 'function') {
            window.openLessonHub(window.appState.currentLesson, true);
          }
          break;
        case 'videos':
          if (typeof window.openLessonVideos === 'function') {
            window.openLessonVideos(window.appState.currentLesson, true);
          }
          break;
        case 'exercises':
          if (typeof window.openLessonExercises === 'function') {
            window.openLessonExercises(window.appState.currentLesson, true);
          }
          break;
        case 'player':
          if (typeof window.playVideoLesson === 'function') {
            window.playVideoLesson(window.appState.currentVideo, window.appState.currentChannel, true);
          }
          break;
        case 'resource-index':
          if (typeof window.openResourceIndex === 'function') {
            window.openResourceIndex(state.type || 'all', window.appState.currentSubject, true);
          }
          break;
        case 'resource-viewer':
          if (typeof window.openResourceViewer === 'function') {
            window.openResourceViewer(state.resourceId, state.tab || 'problem', true);
          }
          break;
        case 'grade-calculator-hub':
          if (typeof window.openGradeCalculatorHub === 'function') window.openGradeCalculatorHub(true);
          break;
        case 'grade-calculator-trimester':
          if (typeof window.openTrimesterCalculator === 'function') window.openTrimesterCalculator(true);
          break;
        case 'grade-calculator-bem':
          if (typeof window.openBemCalculator === 'function') window.openBemCalculator(true);
          break;
        case 'grade-calculator-dynamic':
          if (typeof window.openDynamicCalculator === 'function') {
            window.openDynamicCalculator(state.level || (window.appState && window.appState.level) || '3as', state.mode || 'trimester', true);
          }
          break;
        default:
          if (typeof window.showDashboard === 'function') window.showDashboard(true);
      }
    },

    /**
     * تهيئة الاستماع لحدث popstate
     */
    init() {
      if (typeof window !== 'undefined') {
        window.addEventListener('popstate', (e) => {
          if (typeof window.destroyCurrentVideoPlayer === 'function') {
            window.destroyCurrentVideoPlayer();
          }
          this.handlePop(e.state || (window.history ? window.history.state : null));
        });
      }
    }
  };

  // تهيئة مستمع المتصفح
  AppRouter.init();

  return AppRouter;
});
