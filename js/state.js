/**
 * mordix_ai — إدارة الحالة وملف الطالب (State & Student Profile Management)
 * يوفر واجهة معيارية لإدارة حالة التطبيق والتخزين المحلي
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.AppState = exports.AppState;
    root.StudentProfile = exports.StudentProfile;
    root.appState = exports.appState;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const STUDENT_KEY = 'mordix_ai_student';
  const ALLOWED_LEVELS = ['4am', '3as'];

  // كائن الحالة العامة
  const appState = {
    currentStep: 1, // 1: الطور, 2: السنة, 3: الشعبة
    level: '3as',   // '3as' | '4am'
    stage: 'ثانوي',
    year: 'الثالثة ثانوي',
    branch: 'آداب وفلسفة',
    currentSubject: 'الفلسفة',
    currentLesson: 'الإحساس والادراك',
    currentVideo: 'التكيف بين العادة و الارادة',
    currentChannel: 'عادل مقرود',
    currentYouTubeUrl: '',
    currentEmbedUrl: '',
    isPlaying: false,
    lastStepBeforeUnavailable: 1,
    currentResource: null,
    currentResourceType: 'bac',
    currentViewerTab: 'problem',
  };

  /**
   * مدير الحالة المركزي (State API)
   */
  const AppState = {
    getState() {
      return appState;
    },

    setLevel(levelId) {
      if (!levelId) return;
      const safeLvl = ALLOWED_LEVELS.includes(levelId) ? levelId : '3as';
      appState.level = safeLvl;

      if (typeof window !== 'undefined' && window.LevelRegistry) {
        const levelDef = window.LevelRegistry.getLevel(safeLvl);
        if (levelDef) {
          appState.stage = levelDef.stage;
          appState.year = levelDef.name;
          appState.branch = safeLvl === '4am' ? null : 'آداب وفلسفة';

          // تحديث المادة والدرس الافتراضيين بما يتوافق مع المستوى الجديد
          if (levelDef.subjects && levelDef.subjects.length > 0) {
            const firstSubj = levelDef.subjects[0];
            appState.currentSubject = firstSubj.name;
            try { sessionStorage.setItem('currentSubject', firstSubj.name); } catch (e) {}

            if (window.PlatformStore) {
              const lessons = window.PlatformStore.getLessons(firstSubj.name, safeLvl);
              if (lessons && lessons.length > 0) {
                appState.currentLesson = lessons[0].title;
                try { sessionStorage.setItem('currentLesson', lessons[0].title); } catch (e) {}
              }
            }
          }
        }
      }
    },

    setBranch(branchName) {
      appState.branch = branchName;
    },

    setSubject(subjectName) {
      appState.currentSubject = subjectName;
    },

    setLesson(lessonTitle) {
      appState.currentLesson = lessonTitle;
    },

    setVideo(videoTitle, channelName, youtubeUrl = '', embedUrl = '') {
      appState.currentVideo = videoTitle;
      appState.currentChannel = channelName;
      appState.currentYouTubeUrl = youtubeUrl;
      appState.currentEmbedUrl = embedUrl;
    },

    setResource(resourceObj, resourceType = 'bac', viewerTab = 'problem') {
      appState.currentResource = resourceObj;
      appState.currentResourceType = resourceType;
      appState.currentViewerTab = viewerTab;
    },

    resetToDefault() {
      appState.currentStep = 1;
      appState.level = '3as';
      appState.stage = 'ثانوي';
      appState.year = 'الثالثة ثانوي';
      appState.branch = 'آداب وفلسفة';
      appState.currentSubject = 'الفلسفة';
      appState.currentLesson = 'الإحساس والادراك';
      appState.currentVideo = '';
      appState.currentChannel = '';
      appState.currentYouTubeUrl = '';
      appState.currentEmbedUrl = '';
      appState.isPlaying = false;
      appState.currentResource = null;
    }
  };

  /**
   * نظام ملف الطالب المحلي (Student Profile — localStorage)
   */
  const StudentProfile = {
    load() {
      try {
        const raw = localStorage.getItem(STUDENT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.initialized) {
          if (!ALLOWED_LEVELS.includes(parsed.level)) {
            parsed.level = '3as';
            parsed.branch = 'آداب وفلسفة';
            localStorage.setItem(STUDENT_KEY, JSON.stringify(parsed));
          } else if (parsed.level === '3as') {
            parsed.branch = 'آداب وفلسفة';
          } else {
            parsed.branch = null;
          }
          return parsed;
        }
        return null;
      } catch (e) {
        return null;
      }
    },

    save(name, branch, level) {
      try {
        const lvl = ALLOWED_LEVELS.includes(level) ? level : '3as';
        const profile = {
          version: 1,
          initialized: true,
          name: (name || '').trim(),
          level: lvl,
          branch: lvl === '4am' ? null : 'آداب وفلسفة'
        };
        localStorage.setItem(STUDENT_KEY, JSON.stringify(profile));
        return profile;
      } catch (e) {
        return null;
      }
    },

    reset() {
      try {
        if (typeof localStorage !== 'undefined') {
          if (typeof localStorage.removeItem === 'function') {
            localStorage.removeItem(STUDENT_KEY);
          } else {
            delete localStorage[STUDENT_KEY];
          }
        }
      } catch (e) {}
    },

    applyToUI(profile) {
      if (!profile) return;
      const displayName = profile.name || 'طالب';
      const lvl = ALLOWED_LEVELS.includes(profile.level) ? profile.level : '3as';
      AppState.setLevel(lvl);

      // شريط الهيدر
      const headerBadge = document.getElementById('user-badge');
      const headerName = document.getElementById('header-student-name');
      if (headerName) headerName.textContent = displayName;
      if (headerBadge) headerBadge.classList.remove('hidden');

      // لوحة التحكم — الترحيب الرئيسي
      const dashName = document.getElementById('dashboard-student-name');
      if (dashName) dashName.textContent = `"${displayName}"`;

      // جلب بيانات المستوى من LevelRegistry
      let levelName = 'السنة الثالثة ثانوي';
      let branchName = lvl === '4am' ? 'شهادة التعليم المتوسط (BEM)' : 'آداب وفلسفة';
      let subjectsCountText = lvl === '4am' ? '9 مواد مقررة' : '7 مواد مقررة';

      if (typeof window !== 'undefined' && window.LevelRegistry) {
        const lDef = window.LevelRegistry.getLevel(lvl);
        if (lDef) {
          levelName = lDef.name;
          branchName = (lvl === '4am')
            ? (lDef.exam ? `${lDef.exam.name} (${lDef.exam.shortName || 'BEM'})` : 'شهادة التعليم المتوسط (BEM)')
            : 'آداب وفلسفة';
          subjectsCountText = `${lDef.subjects.length} مواد مقررة`;
        }
      }

      // تحديث شريط الهيدر العلوي وفق الطور والمستوى
      const headerSubTag = document.getElementById('header-sub-tag');
      if (headerSubTag) {
        if (lvl === '4am') {
          headerSubTag.textContent = 'بوابة التحضير لشهادة التعليم المتوسط (BEM)';
        } else {
          headerSubTag.textContent = 'بوابة التحضير لشهادة البكالوريا — آداب وفلسفة (BAC)';
        }
      }

      // تحديث عناصر الواجهة المشتركة
      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('.student-display-name').forEach(el => {
          el.textContent = `"${displayName}"`;
        });
        document.querySelectorAll('.student-display-branch').forEach(el => {
          el.textContent = branchName;
        });
        document.querySelectorAll('.student-display-level').forEach(el => {
          el.textContent = levelName;
        });
      }

      const dashLevel = document.getElementById('dashboard-level-name');
      if (dashLevel) dashLevel.textContent = levelName;

      const dashBranch = document.getElementById('dashboard-branch-name');
      if (dashBranch) dashBranch.textContent = branchName;

      const changeBtn = document.getElementById('dashboard-change-track-btn');
      if (changeBtn) {
        changeBtn.textContent = 'تغيير الطور';
      }

      const countBadge = document.getElementById('dashboard-subjects-count-badge');
      if (countBadge) countBadge.textContent = subjectsCountText;

      // إظهار وإخفاء شبكات المواد وفق المستوى
      const grid3as = document.getElementById('dashboard-subjects-3as');
      const grid4am = document.getElementById('dashboard-subjects-4am');
      const bemSec = document.getElementById('dashboard-bem-section');

      if (grid3as) grid3as.classList.toggle('hidden', lvl !== '3as');
      if (grid4am) grid4am.classList.toggle('hidden', lvl !== '4am');
      if (bemSec) bemSec.classList.toggle('hidden', lvl !== '4am');
    }
  };

  return {
    AppState,
    StudentProfile,
    appState
  };
});
