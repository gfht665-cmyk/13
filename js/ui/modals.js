/**
 * mordix_ai — متحكم النوافذ المنبثقة والتهيئة (Modals & Onboarding UI Controller)
 * يدير معالج التهيئة الأول للطالب، نافذة إعدادات الحساب، التبديل السريع للمستويات الثلاثة المعتمدة، والتنبيهات النظامية
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.ModalsController = exports;
    root.bootWithStudentProfile = exports.bootWithStudentProfile;
    root.showOnboardingScreen = exports.showOnboardingScreen;
    root.handleBrandLogoClick = exports.handleBrandLogoClick;
    root.onboardingSelectLevel = exports.onboardingSelectLevel;
    root.onboardingSelectBranch = exports.onboardingSelectBranch;
    root.onboardingValidate = exports.onboardingValidate;
    root.onboardingSubmit = exports.onboardingSubmit;
    root.openStudentSettings = exports.openStudentSettings;
    root.onSettingsLevelChange = exports.onSettingsLevelChange;
    root.closeStudentSettings = exports.closeStudentSettings;
    root.saveStudentSettings = exports.saveStudentSettings;
    root.confirmResetStudentProfile = exports.confirmResetStudentProfile;
    root.switchActiveLevel = exports.switchActiveLevel;
    root.openNoticeModal = exports.openNoticeModal;
    root.closeNoticeModal = exports.closeNoticeModal;
    root.showAccountNotice = exports.showAccountNotice;
    root.showSubscriptionsNotice = exports.showSubscriptionsNotice;
    root.closeLessonModal = exports.closeLessonModal;
    root.resetToHome = exports.resetToHome;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const ALLOWED_LEVELS = ['4am', '3as'];
  let _obSelectedLevel = '4am';
  let _obSelectedBranch = 'آداب وفلسفة';

  function bootWithStudentProfile() {
    const profile = window.StudentProfile ? window.StudentProfile.load() : null;
    if (profile && profile.initialized) {
      if (window.StudentProfile) window.StudentProfile.applyToUI(profile);

      const lvl = ALLOWED_LEVELS.includes(profile.level) ? profile.level : '3as';
      if (window.LevelRegistry && window.appState) {
        const lDef = window.LevelRegistry.getLevel(lvl);
        if (lDef) {
          window.appState.level = lvl;
          window.appState.stage = lDef.stage;
          window.appState.year = lDef.name;
          window.appState.branch = lDef.branch;
          if (lDef.subjects && lDef.subjects.length > 0) {
            window.appState.currentSubject = lDef.subjects[0].name;
          }
        }
      }

      if (typeof window.showDashboard === 'function') {
        window.showDashboard(true);
      }
    } else {
      showOnboardingScreen();
    }
  }

  function showOnboardingScreen() {
    const screen = document.getElementById('screen-onboarding');
    const wizardContainer = document.getElementById('wizard-container');
    const screenDashboard = document.getElementById('screen-dashboard');

    if (screen) {
      if (wizardContainer) wizardContainer.classList.add('hidden');
      if (screenDashboard) screenDashboard.classList.add('hidden');
      screen.classList.remove('hidden');
      onboardingSelectLevel(_obSelectedLevel || '4am');
    }
  }

  function handleBrandLogoClick() {
    const profile = window.StudentProfile ? window.StudentProfile.load() : null;
    if (profile && profile.initialized) {
      if (typeof window.showDashboard === 'function') window.showDashboard();
    } else {
      showOnboardingScreen();
    }
  }

  function onboardingSelectLevel(level) {
    if (!ALLOWED_LEVELS.includes(level)) return;
    _obSelectedLevel = level;
    _obSelectedBranch = level === '3as' ? 'آداب وفلسفة' : null;
    document.querySelectorAll('[data-ob-level]').forEach(btn => {
      if (btn.getAttribute('data-ob-level') === level) {
        btn.classList.add('is-selected-level', 'border-brand-700', 'bg-brand-50');
        btn.classList.remove('border-slate-200');
      } else {
        btn.classList.remove('is-selected-level', 'border-brand-700', 'bg-brand-50');
        btn.classList.add('border-slate-200');
      }
    });

    const branchSection = document.getElementById('onboarding-branch-section');
    if (branchSection) {
      branchSection.classList.add('hidden');
    }
    onboardingValidate();
  }

  function onboardingSelectBranch(branch) {
    _obSelectedBranch = branch || 'آداب وفلسفة';
    onboardingValidate();
  }

  function onboardingValidate() {
    const nameInput = document.getElementById('onboarding-name-input');
    const submitBtn = document.getElementById('onboarding-submit-btn');
    const hasName = nameInput && nameInput.value.trim().length > 0;
    const hasLevel = ALLOWED_LEVELS.includes(_obSelectedLevel);
    if (submitBtn) {
      if (hasName && hasLevel) {
        submitBtn.removeAttribute('disabled');
      } else {
        submitBtn.setAttribute('disabled', 'true');
      }
    }
  }

  function onboardingSubmit() {
    const nameInput = document.getElementById('onboarding-name-input');
    const name = nameInput ? nameInput.value.trim() : '';
    const level = ALLOWED_LEVELS.includes(_obSelectedLevel) ? _obSelectedLevel : '4am';
    const branch = (level === '3as') ? 'آداب وفلسفة' : null;

    if (!name) return;

    if (window.StudentProfile) {
      const profile = window.StudentProfile.save(name, branch, level);
      window.StudentProfile.applyToUI(profile);
    }

    const screen = document.getElementById('screen-onboarding');
    if (screen) screen.classList.add('hidden');

    if (typeof window.showDashboard === 'function') {
      window.showDashboard();
    }
  }

  function openStudentSettings() {
    const modal = document.getElementById('student-settings-modal');
    if (!modal) return;
    if (typeof window.setActiveHeaderTab === 'function') window.setActiveHeaderTab('account');

    const profile = window.StudentProfile ? window.StudentProfile.load() : null;
    const nameInput = document.getElementById('settings-name-input');
    const levelSelect = document.getElementById('settings-level-select');
    const branchSelect = document.getElementById('settings-branch-select');
    const branchContainer = document.getElementById('settings-branch-container');

    if (nameInput) nameInput.value = (profile && profile.name) ? profile.name : '';
    const lvl = (profile && ALLOWED_LEVELS.includes(profile.level)) ? profile.level : ((window.appState && window.appState.level) || '3as');
    if (levelSelect) levelSelect.value = lvl;
    if (branchSelect) branchSelect.value = (profile && profile.branch) ? profile.branch : 'آداب وفلسفة';

    if (branchContainer) {
      branchContainer.classList.add('hidden');
    }
    modal.classList.remove('hidden');
  }

  function onSettingsLevelChange() {
    const branchContainer = document.getElementById('settings-branch-container');
    if (branchContainer) branchContainer.classList.add('hidden');
  }

  function closeStudentSettings() {
    const modal = document.getElementById('student-settings-modal');
    if (modal) modal.classList.add('hidden');
    if (typeof window.setActiveHeaderTab === 'function') window.setActiveHeaderTab('subjects');
  }

  function saveStudentSettings() {
    const nameInput = document.getElementById('settings-name-input');
    const levelSelect = document.getElementById('settings-level-select');

    const name = nameInput ? nameInput.value.trim() : '';
    const rawLevel = levelSelect ? levelSelect.value : '3as';
    const level = ALLOWED_LEVELS.includes(rawLevel) ? rawLevel : '3as';
    const branch = (level === '3as') ? 'آداب وفلسفة' : null;

    if (!name) {
      if (nameInput) nameInput.focus();
      return;
    }
    if (window.StudentProfile) {
      const profile = window.StudentProfile.save(name, branch, level);
      window.StudentProfile.applyToUI(profile);
    }
    if (window.GlobalSearch && window.GlobalSearch.clearCache) {
      window.GlobalSearch.clearCache();
    }
    closeStudentSettings();
    if (typeof window.showDashboard === 'function') window.showDashboard();
  }

  function switchActiveLevel(levelId) {
    if (!ALLOWED_LEVELS.includes(levelId)) return;

    const existing = window.StudentProfile ? window.StudentProfile.load() : null;
    const studentName = (existing && existing.name) ? existing.name : 'طالب';
    let branch = null;
    if (window.LevelRegistry) {
      const lDef = window.LevelRegistry.getLevel(levelId);
      branch = (levelId === '4am') ? null : (lDef ? lDef.branch : 'آداب وفلسفة');
    }

    if (window.StudentProfile) {
      const profile = window.StudentProfile.save(studentName, branch, levelId);
      window.StudentProfile.applyToUI(profile);
    } else if (window.AppState) {
      window.AppState.setLevel(levelId);
    }

    if (window.GlobalSearch && window.GlobalSearch.clearCache) {
      window.GlobalSearch.clearCache();
    }

    if (typeof window.showDashboard === 'function') {
      window.showDashboard();
    }
  }

  function confirmResetStudentProfile() {
    const confirmed = window.confirm('سيتم حذف اسمك وشعبتك المحفوظة محلياً. ستظهر شاشة الإعداد عند التحديث التالي.\n\nتأكيد إعادة الضبط؟');
    if (!confirmed) return;
    if (window.StudentProfile) window.StudentProfile.reset();
    closeStudentSettings();

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();
    _obSelectedBranch = 'آداب وفلسفة';
    const nameInput = document.getElementById('onboarding-name-input');
    if (nameInput) nameInput.value = '';
    document.querySelectorAll('[data-ob-branch]').forEach(btn => {
      btn.classList.remove('is-selected-branch', 'border-brand-700', 'bg-brand-100', 'border-brand-500', 'bg-brand-50/50');
      btn.classList.add('border-slate-200');
    });
    const submitBtn = document.getElementById('onboarding-submit-btn');
    if (submitBtn) submitBtn.setAttribute('disabled', 'true');
    const headerBadge = document.getElementById('user-badge');
    if (headerBadge) headerBadge.classList.add('hidden');
    showOnboardingScreen();
  }

  function openNoticeModal(title, message) {
    const modal = document.getElementById('notice-modal');
    const titleEl = document.getElementById('notice-title') || document.getElementById('notice-modal-title');
    const msgEl = document.getElementById('notice-text') || document.getElementById('notice-modal-message');
    if (!modal) return;
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    modal.classList.remove('hidden');
  }

  function closeNoticeModal() {
    const modal = document.getElementById('notice-modal');
    if (modal) modal.classList.add('hidden');
  }

  function showAccountNotice() {
    openNoticeModal('حساب الطالب', 'بياناتك محفوظة محلياً في هذا المتصفح. يمكنك تعديل الاسم والمستوى في أي وقت.');
  }

  function showSubscriptionsNotice() {
    openNoticeModal('الاشتراكات والخدمات', 'منصة mordix_ai مفتوحة ومتاحة لجميع طلبة الجزائر مجاناً بالكامل.');
  }

  function closeLessonModal() {
    const modal = document.getElementById('lesson-detail-modal') || document.getElementById('lesson-modal');
    if (modal) modal.classList.add('hidden');
  }

  function resetToHome() {
    if (typeof window.showDashboard === 'function') {
      window.showDashboard();
    }
  }

  function closeAllOpenModals() {
    closeStudentSettings();
    closeNoticeModal();
    closeLessonModal();
    if (typeof window !== 'undefined') {
      if (typeof window.closeExerciseModal === 'function') window.closeExerciseModal();
      if (typeof window.closeCategoryModal === 'function') window.closeCategoryModal();
      if (typeof window.closeGlobalSearch === 'function') window.closeGlobalSearch();
      if (typeof window.closeStudyTimer === 'function') window.closeStudyTimer();
    }
  }

  // دعم إغلاق النوافذ عبر Escape أو النقر على الخلفية المعتمة
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllOpenModals();
      }
    });

    const backdropCloseMap = [
      { id: 'student-settings-modal', close: closeStudentSettings },
      { id: 'notice-modal', close: closeNoticeModal },
      { id: 'lesson-detail-modal', close: closeLessonModal },
      { id: 'exercise-detail-modal', close: () => { if (typeof window.closeExerciseModal === 'function') window.closeExerciseModal(); } },
      { id: 'category-modal', close: () => { if (typeof window.closeCategoryModal === 'function') window.closeCategoryModal(); } },
      { id: 'global-search-modal', close: () => { if (typeof window.closeGlobalSearch === 'function') window.closeGlobalSearch(); } },
      { id: 'pomodoro-modal', close: () => { if (typeof window.closeStudyTimer === 'function') window.closeStudyTimer(); } }
    ];

    document.addEventListener('click', (e) => {
      if (!e.target || !e.target.id) return;
      const match = backdropCloseMap.find(m => m.id === e.target.id);
      if (match) match.close();
    });
  }

  return {
    bootWithStudentProfile,
    showOnboardingScreen,
    handleBrandLogoClick,
    onboardingSelectLevel,
    onboardingSelectBranch,
    onboardingValidate,
    onboardingSubmit,
    openStudentSettings,
    onSettingsLevelChange,
    closeStudentSettings,
    saveStudentSettings,
    confirmResetStudentProfile,
    switchActiveLevel,
    openNoticeModal,
    closeNoticeModal,
    showAccountNotice,
    showSubscriptionsNotice,
    closeLessonModal,
    resetToHome
  };
});
