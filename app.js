/**
 * mordix_ai — المنسق الرئيسي للتطبيق (Application Orchestrator)
 * يربط بين خدمات النواة، طبقة البيانات، ومتحكمات واجهة المستخدم
 * خالٍ تماماً من نمط God Script وأي إيموجيات (Zero Emojis)
 */

(function (root) {
  'use strict';

  // 1. مراجع عناصر الواجهة المشتركة
  const wizardContainer = document.getElementById('wizard-container');
  const screenUnavailable = document.getElementById('screen-unavailable');
  const screenDashboard = document.getElementById('screen-dashboard');
  const screenSubjectDetail = document.getElementById('screen-subject-detail');
  const screenLessonsIndex = document.getElementById('screen-lessons-index');
  const screenLessonHub = document.getElementById('screen-lesson-hub');
  const screenLessonVideos = document.getElementById('screen-lesson-videos');
  const screenVideoPlayer = document.getElementById('screen-video-player');
  const screenLessonExercises = document.getElementById('screen-lesson-exercises');
  const screenResourceIndex = document.getElementById('screen-resource-index');
  const screenResourceViewer = document.getElementById('screen-resource-viewer');
  const screenGradeCalcHub = document.getElementById('screen-grade-calculator-hub');
  const screenGradeCalcTrimester = document.getElementById('screen-grade-calculator-trimester');
  const screenGradeCalcBem = document.getElementById('screen-grade-calculator-bem');
  const screenGradeCalcDynamic = document.getElementById('screen-grade-calculator-dynamic');

  /**
   * إخفاء كافة شاشات العرض قبل الانتقال
   */
  function hideAllScreens() {
    if (root.destroyCurrentVideoPlayer) {
      root.destroyCurrentVideoPlayer();
    }

    const screenOnboarding = document.getElementById('screen-onboarding');
    if (screenOnboarding) screenOnboarding.classList.add('hidden');

    if (wizardContainer) wizardContainer.classList.add('hidden');
    if (screenUnavailable) screenUnavailable.classList.add('hidden');
    if (screenDashboard) screenDashboard.classList.add('hidden');
    if (screenSubjectDetail) screenSubjectDetail.classList.add('hidden');
    if (screenLessonsIndex) screenLessonsIndex.classList.add('hidden');
    if (screenLessonHub) screenLessonHub.classList.add('hidden');
    if (screenLessonVideos) screenLessonVideos.classList.add('hidden');
    if (screenVideoPlayer) screenVideoPlayer.classList.add('hidden');
    if (screenLessonExercises) screenLessonExercises.classList.add('hidden');
    if (screenResourceIndex) screenResourceIndex.classList.add('hidden');
    if (screenResourceViewer) screenResourceViewer.classList.add('hidden');
    if (screenGradeCalcHub) screenGradeCalcHub.classList.add('hidden');
    if (screenGradeCalcTrimester) screenGradeCalcTrimester.classList.add('hidden');
    if (screenGradeCalcBem) screenGradeCalcBem.classList.add('hidden');
    if (screenGradeCalcDynamic) screenGradeCalcDynamic.classList.add('hidden');
  }
  root.hideAllScreens = hideAllScreens;

  // 2. معالج التدفق القديم (Legacy Selection Wizard Fallback)
  let _currentStep = 1;

  function selectStage(stageName) {
    if (root.appState) root.appState.stage = stageName;
    _currentStep = 2;
    updateStepUI();
  }

  function selectYear(yearName) {
    if (root.appState) root.appState.year = yearName;
    _currentStep = 3;
    updateStepUI();
  }

  function selectBranch(branchName) {
    if (root.appState) root.appState.branch = branchName;
    if (root.showDashboard) root.showDashboard();
  }

  function handleNextStep() {
    if (_currentStep < 3) {
      _currentStep++;
      updateStepUI();
    }
  }

  function handlePrevStep() {
    if (_currentStep > 1) {
      _currentStep--;
      updateStepUI();
    }
  }

  function updateStepUI() {
    const s1 = document.getElementById('step-view-1');
    const s2 = document.getElementById('step-view-2');
    const s3 = document.getElementById('step-view-3');
    if (s1) s1.classList.toggle('hidden', _currentStep !== 1);
    if (s2) s2.classList.toggle('hidden', _currentStep !== 2);
    if (s3) s3.classList.toggle('hidden', _currentStep !== 3);
  }

  function goBackToEdit() {
    if (screenUnavailable) screenUnavailable.classList.add('hidden');
    if (root.openStudentSettings) {
      root.openStudentSettings();
    } else if (root.showOnboardingScreen) {
      root.showOnboardingScreen();
    }
  }

  function shortcutToPhilosophy() {
    if (root.openSubjectDetail) root.openSubjectDetail('الفلسفة');
  }

  root.selectStage = selectStage;
  root.selectYear = selectYear;
  root.selectBranch = selectBranch;
  root.handleNextStep = handleNextStep;
  root.handlePrevStep = handlePrevStep;
  root.updateStepUI = updateStepUI;
  root.goBackToEdit = goBackToEdit;
  root.shortcutToPhilosophy = shortcutToPhilosophy;

  // 3. تهيئة نقطة الانطلاق المركزية للتطبيق (Application Bootstrapper)
  document.addEventListener('DOMContentLoaded', () => {
    // 0. تهيئة المظهر الليلي/النهاري ومؤقت المذاكرة
    if (root.ThemeManager && root.ThemeManager.init) {
      root.ThemeManager.init();
    }
    if (root.StudyTimer && root.StudyTimer.init) {
      root.StudyTimer.init();
    }

    // 1. مزامنة الحالة الأولية
    const currentLvl = (root.appState && root.appState.level) || '3as';
    const currentSubj = (root.appState && root.appState.currentSubject) || 'الفلسفة';

    // 2. تصيير بطاقات المواد في لوحة التحكم ديناميكياً
    if (root.renderDashboardSubjects) {
      root.renderDashboardSubjects(currentLvl);
    }
    if (root.updateSubjectCardsDynamicData) {
      root.updateSubjectCardsDynamicData();
    }

    // 3. تهيئة ملف الطالب والدخول للمنصة
    if (root.bootWithStudentProfile) {
      root.bootWithStudentProfile();
    }

    // 4. تسجيل الحالة الابتدائية للتنقل في سجل المتصفح
    if (root.AppRouter) {
      root.AppRouter.replace('dashboard');
    }
  });

})(typeof window !== 'undefined' ? window : this);
