/**
 * mordix_ai — متحكم الموارد والوثائق وعارض المستندات (Resources UI Controller)
 * يدير فهرس الموارد والامتحانات، البحث والتصفية حسب السنة والنوع،
 * عارض الوثائق المستقل بتبويباته، ومشغل حلول YouTube المعتمدة
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.ResourcesController = exports;
    root.openResourceIndex = exports.openResourceIndex;
    root.renderResourceCards = exports.renderResourceCards;
    root.filterResourceIndex = exports.filterResourceIndex;
    root.onResourceSearchInput = exports.onResourceSearchInput;
    root.onResourceYearChange = exports.onResourceYearChange;
    root.toggleResourceBookmark = exports.toggleResourceBookmark;
    root.backToResourceIndex = exports.backToResourceIndex;
    root.openResourceViewer = exports.openResourceViewer;
    root.renderViewerPanes = exports.renderViewerPanes;
    root.switchViewerTab = exports.switchViewerTab;
    root.selectSolutionVideo = exports.selectSolutionVideo;
    root.toggleViewerBookmark = exports.toggleViewerBookmark;
    root.openCategoryContent = exports.openCategoryContent;
    root.closeCategoryModal = exports.closeCategoryModal;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  let _resourceSearchQuery = '';
  let _resourceYearFilter = 'all';
  let _currentSubjectResources = [];
  let _currentSolutionVideos = [];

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
      screenResourceIndex: document.getElementById('screen-resource-index'),
      screenResourceViewer: document.getElementById('screen-resource-viewer'),
      resourcesGrid: document.getElementById('resource-cards-container') || document.getElementById('resource-cards-grid')
    };
  }

  function updateFilterButtonsUI(activeType, resources = []) {
    const currentLvl = (window.appState && window.appState.level) || '3as';
    const bacBtn = document.getElementById('res-filter-bac');
    if (bacBtn) {
      bacBtn.textContent = (currentLvl === '4am') ? 'شهادة BEM' : 'البكالوريا';
    }

    const hasVideo = resources.some(r => r.type === 'video');
    const hasDocument = resources.some(r => r.type === 'document');
    const videoBtn = document.getElementById('res-filter-video');
    const docBtn = document.getElementById('res-filter-document');
    if (videoBtn) videoBtn.classList.toggle('hidden', !hasVideo);
    if (docBtn) docBtn.classList.toggle('hidden', !hasDocument);

    const types = ['all', 'bac', 'exam', 'exercise', 'summary', 'review', 'video', 'document'];
    types.forEach(t => {
      const btn = document.getElementById(`res-filter-${t}`);
      if (!btn) return;
      const isMatch = (t === activeType) || (t === 'bac' && (activeType === 'bac' || activeType === 'bem'));
      if (isMatch) {
        btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border border-brand-700 bg-brand-700 text-white shadow-xs cursor-pointer';
      } else {
        btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border border-slate-200 text-slate-600 hover:bg-slate-100 bg-white cursor-pointer';
      }
    });
  }

  function populateYearFilter(resources) {
    if (typeof document === 'undefined') return;
    const select = document.getElementById('resource-year-filter');
    if (!select) return;

    const years = Array.from(new Set(
      (resources || []).map(r => r.year).filter(y => y !== null && y !== undefined && !isNaN(Number(y))).map(Number)
    )).sort((a, b) => b - a);

    if (years.length === 0) {
      select.classList.add('hidden');
      select.innerHTML = '<option value="all">كل السنوات</option>';
      _resourceYearFilter = 'all';
      return;
    }

    select.classList.remove('hidden');
    select.innerHTML = ['<option value="all">كل السنوات</option>']
      .concat(years.map(y => `<option value="${y}">دورة ${y}</option>`))
      .join('');
    select.value = years.includes(Number(_resourceYearFilter)) ? _resourceYearFilter : 'all';
    if (select.value === 'all') _resourceYearFilter = 'all';
  }

  /**
   * فتح فهرس الموارد التعليمية للمادة المحددة
   */
  function openResourceIndex(categoryType = 'all', subjectName = null, isPopState = false) {
    let targetSubj = null;
    const lvl = (window.appState && window.appState.level) || '3as';

    if (subjectName && typeof subjectName === 'string' && window.PlatformStore) {
      const raw = subjectName.trim();
      targetSubj = window.PlatformStore.getSubject(raw, lvl);
      if (targetSubj && window.appState) {
        window.appState.currentSubject = targetSubj.name;
        if (targetSubj.levelId) window.appState.level = targetSubj.levelId;
        try { sessionStorage.setItem('currentSubject', targetSubj.name); } catch (e) {}
      }
    }

    const currentLvl = (window.appState && window.appState.level) || '3as';
    const subjName = (window.appState && window.appState.currentSubject) || 'الفلسفة';

    // مطابقة التسميات العربية مع المعرفات القياسية
    let filterType = categoryType;
    if (categoryType === 'البكالوريا' || categoryType === 'bac') {
      filterType = (currentLvl === '4am') ? 'bem' : 'bac';
    } else if (categoryType === 'شهادة BEM' || categoryType === 'شهادة التعليم المتوسط' || categoryType === 'bem') {
      filterType = 'bem';
    } else if (categoryType === 'امتحانات' || categoryType === 'امتحانات الفصول' || categoryType === 'فروض وامتحانات' || categoryType === 'exam') {
      filterType = 'exam';
    } else if (categoryType === 'ملخصات' || categoryType === 'الملخصات' || categoryType === 'summary') {
      filterType = 'summary';
    } else if (categoryType === 'المراجعات' || categoryType === 'المراجعات الشاملة' || categoryType === 'review') {
      filterType = 'review';
    } else if (categoryType === 'التمارين' || categoryType === 'التمارين والتطبيقات' || categoryType === 'exercise') {
      filterType = 'exercise';
    } else if (categoryType === 'all' || categoryType === 'كافة الموارد') {
      filterType = 'all';
    }

    if (window.appState) {
      window.appState.currentResourceType = filterType;
    }

    _resourceSearchQuery = '';
    _resourceYearFilter = 'all';
    const searchInput = document.getElementById('resource-search-input');
    if (searchInput) searchInput.value = '';

    // تحديث مسار التوجيه والعناوين
    const breadcrumbSubj = document.getElementById('resource-index-breadcrumb-subject-text');
    const indexTitle = document.getElementById('resource-index-title');
    const indexSubtitle = document.getElementById('resource-index-subtitle');
    const backBtnText = document.getElementById('resource-index-back-btn-text');
    const breadcrumbType = document.getElementById('resource-index-breadcrumb-type');

    if (breadcrumbSubj) breadcrumbSubj.textContent = `المادة: ${subjName}`;
    if (backBtnText) backBtnText.textContent = `العودة لفضاء مادة ${subjName}`;

    const typeLabels = {
      'all': 'كافة الموارد',
      'bac': (currentLvl === '4am' ? 'شهادة BEM' : 'البكالوريا'),
      'bem': 'شهادة BEM',
      'exam': 'امتحانات الفصول',
      'exercise': 'التمارين والتطبيقات',
      'summary': 'الملخصات',
      'review': 'المراجعات الشاملة',
      'video': 'مقاطع الفيديو',
      'document': 'الوثائق والدروس'
    };

    if (breadcrumbType) {
      breadcrumbType.textContent = typeLabels[filterType] || 'الموارد التعليمية';
    }

    if (indexTitle) {
      if (filterType === 'bac') {
        indexTitle.textContent = (currentLvl === '4am') ? `مواضيع شهادة التعليم المتوسط — ${subjName}` : `مواضيع البكالوريا الرسمية — ${subjName}`;
      } else if (filterType === 'bem') {
        indexTitle.textContent = `مواضيع شهادة التعليم المتوسط — ${subjName}`;
      } else if (filterType === 'all') {
        indexTitle.textContent = `الموارد التعليمية — ${subjName}`;
      } else if (filterType === 'summary') {
        indexTitle.textContent = `الملخصات الشاملة — ${subjName}`;
      } else if (filterType === 'exam') {
        indexTitle.textContent = `امتحانات الفصول ونماذج الاختبارات — ${subjName}`;
      } else if (filterType === 'exercise') {
        indexTitle.textContent = `التمارين والتطبيقات التدريبية — ${subjName}`;
      } else if (filterType === 'review') {
        indexTitle.textContent = `المراجعات والدروس المنهجية — ${subjName}`;
      } else {
        indexTitle.textContent = `الموارد التعليمية — ${subjName}`;
      }
    }

    if (indexSubtitle) {
      indexSubtitle.textContent = `فهرس الوثائق الرسمية والملخصات والامتحانات والتمارين المقررة لمادة ${subjName}`;
    }

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenResourceIndex) {
      dom.screenResourceIndex.classList.remove('hidden');
      dom.screenResourceIndex.classList.add('animate-fadeIn');
    }

    const allResources = (window.PlatformStore)
      ? window.PlatformStore.getResourcesBySubject(subjName, currentLvl)
      : [];
    _currentSubjectResources = allResources;

    updateFilterButtonsUI(filterType, allResources);
    populateYearFilter(allResources);
    renderResourceCards(allResources, filterType);

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('resource-index', { type: filterType, subject: subjName });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * تصيير بطاقات الموارد في الشبكة مع البحث والتصفية
   */
  function renderResourceCards(resources, filterType = 'all') {
    const grid = document.getElementById('resource-cards-container') || document.getElementById('resource-cards-grid');
    if (!grid) return;

    let filtered = (!filterType || filterType === 'all')
      ? resources.slice()
      : resources.filter(r => r.type === filterType);

    if ((!filtered || filtered.length === 0) && filterType === 'bac') {
      filtered = resources.filter(r => r.type === 'bem');
    }

    // مطابقة الملخصات والوثائق إن لم توجد تسمية صريحة
    if ((!filtered || filtered.length === 0) && filterType === 'summary') {
      filtered = resources.filter(r => r.type === 'document');
    }

    if (_resourceYearFilter && _resourceYearFilter !== 'all') {
      filtered = filtered.filter(r => String(r.year) === String(_resourceYearFilter));
    }

    if (_resourceSearchQuery && _resourceSearchQuery.trim() !== '') {
      const q = normalizeArabic(_resourceSearchQuery);
      filtered = filtered.filter(r => {
        const blob = normalizeArabic(`${r.title || ''} ${r.year || ''} ${r.term || ''} ${r.badge || ''} ${r.lessonTitle || ''}`);
        return blob.includes(q);
      });
    }

    filtered.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));

    const countBadge = document.getElementById('resource-count-badge');
    if (countBadge) {
      countBadge.textContent = `${filtered.length} مورد`;
    }

    if (!filtered || filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-12 px-6 bg-slate-50/80 rounded-2xl border border-slate-200">
          <div class="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <svg class="w-6 h-6 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
          </div>
          <h4 class="text-sm font-bold text-slate-800 mb-1">لا توجد موارد متوفرة لهذا التصنيف حالياً</h4>
          <p class="text-xs text-slate-500">جرّب تعديل خيارات البحث أو التصفية أو اختر كافة الموارد.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(res => {
      const isOfficial = (res.source && res.source.type === 'official') || res.sourceType === 'OFFICIAL';
      const badgeText = res.badge || (res.type === 'bac' ? 'بكالوريا' : (res.type === 'bem' ? 'BEM' : (res.type === 'exam' ? 'امتحان' : (res.type === 'summary' ? 'ملخص' : (res.type === 'video' ? 'فيديو' : 'وثيقة')))));
      const safeId = (res.id || '').replace(/'/g, "\\'");
      const hasSol = !!(res.solution && (res.solution.available || res.solution.url || res.solution.text || (Array.isArray(res.solution.videoSolutions) && res.solution.videoSolutions.length > 0)));
      const videoSolCount = (res.solution && Array.isArray(res.solution.videoSolutions)) ? res.solution.videoSolutions.length : 0;
      const isSaved = window.StudentProgress ? window.StudentProgress.isBookmarked('resource', res.id) : false;

      return `
        <div class="resource-card bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-brand-500 hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs font-bold px-2.5 py-1 rounded-full ${isOfficial ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-brand-50 text-brand-800 border border-brand-200'}">
                  ${escapeHtml(badgeText)}
                </span>
                ${res.year ? `<span class="text-xs text-slate-500 font-semibold">دورة ${escapeHtml(res.year)}</span>` : ''}
              </div>
              <button type="button" onclick="toggleResourceBookmark('${safeId}')"
                title="${isSaved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}"
                aria-label="${isSaved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}"
                class="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${isSaved ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-white border-slate-200 text-slate-400 hover:text-amber-600'}">
                <svg class="w-3.5 h-3.5 stroke-current stroke-[2]" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
                </svg>
              </button>
            </div>
            <h4 class="font-bold text-slate-900 text-sm mb-2 line-clamp-2 leading-snug">${escapeHtml(res.title)}</h4>
            <p class="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">${(res.source && res.source.name) ? `المصدر: ${escapeHtml(res.source.name)}` : (res.lessonTitle ? `الدرس: ${escapeHtml(res.lessonTitle)}` : 'وثيقة تعليمية معتمدة')}</p>
            ${videoSolCount > 0 ? `<span class="inline-block text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-md mb-3">${videoSolCount} حل مرئي بالفيديو</span>` : ''}
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button type="button" onclick="openResourceViewer('${safeId}', 'problem')" class="flex-1 py-2 px-3 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold rounded-xl transition-colors text-center cursor-pointer">
              عرض الموضوع
            </button>
            ${hasSol ? `
              <button type="button" onclick="openResourceViewer('${safeId}', 'solution')" class="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-colors cursor-pointer">
                الحل
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * تصفية فهرس الموارد
   */
  function filterResourceIndex(type) {
    const currentLvl = (window.appState && window.appState.level) || '3as';
    let filterType = type;
    if (type === 'bac' && currentLvl === '4am') filterType = 'bem';

    if (window.appState) {
      window.appState.currentResourceType = filterType;
    }
    const subjName = (window.appState && window.appState.currentSubject) || 'الفلسفة';
    const allResources = (window.PlatformStore)
      ? window.PlatformStore.getResourcesBySubject(subjName, currentLvl)
      : [];
    _currentSubjectResources = allResources;

    updateFilterButtonsUI(type, allResources);

    const breadcrumbType = document.getElementById('resource-index-breadcrumb-type');
    if (breadcrumbType) {
      const typeLabels = {
        'all': 'كافة الموارد',
        'bac': (currentLvl === '4am' ? 'شهادة BEM' : 'البكالوريا'),
        'bem': 'شهادة BEM',
        'exam': 'امتحانات الفصول',
        'exercise': 'التمارين والتطبيقات',
        'summary': 'الملخصات',
        'review': 'المراجعات الشاملة',
        'video': 'مقاطع الفيديو',
        'document': 'الوثائق والدروس'
      };
      breadcrumbType.textContent = typeLabels[filterType] || 'الموارد التعليمية';
    }

    renderResourceCards(allResources, filterType);
  }

  function onResourceSearchInput(val) {
    _resourceSearchQuery = val || '';
    const filterType = (window.appState && window.appState.currentResourceType) || 'all';
    renderResourceCards(_currentSubjectResources, filterType);
  }

  function onResourceYearChange(val) {
    _resourceYearFilter = val || 'all';
    const filterType = (window.appState && window.appState.currentResourceType) || 'all';
    renderResourceCards(_currentSubjectResources, filterType);
  }

  function toggleResourceBookmark(resourceId) {
    if (!window.StudentProgress || !window.PlatformStore) return;
    const res = window.PlatformStore.getResourceById(resourceId);
    if (!res) return;
    const lvl = res.levelId || (window.appState && window.appState.level) || '3as';
    window.StudentProgress.toggleBookmark({
      id: res.id,
      kind: 'resource',
      level: lvl,
      subject: res.subjectName || '',
      title: res.title || '',
      resourceId: res.id
    });
    const filterType = (window.appState && window.appState.currentResourceType) || 'all';
    renderResourceCards(_currentSubjectResources, filterType);
  }

  function backToResourceIndex() {
    const filter = (window.appState && window.appState.currentResourceType) || 'all';
    const subj = (window.appState && window.appState.currentSubject) || 'الفلسفة';
    openResourceIndex(filter, subj);
  }

  function syncViewerBookmarkButton(res) {
    if (typeof document === 'undefined' || !res) return;
    const btn = document.getElementById('viewer-bookmark-btn');
    const txt = document.getElementById('viewer-bookmark-text');
    if (!btn) return;
    const isSaved = window.StudentProgress ? window.StudentProgress.isBookmarked('resource', res.id) : false;
    btn.className = isSaved
      ? 'px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer'
      : 'px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 text-slate-700 border border-slate-200 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer';
    if (txt) txt.textContent = isSaved ? 'محفوظ في المفضلة' : 'حفظ الوثيقة';
  }

  function toggleViewerBookmark() {
    const res = window.appState && window.appState.currentResource;
    if (!res || !window.StudentProgress) return;
    const lvl = res.levelId || (window.appState && window.appState.level) || '3as';
    window.StudentProgress.toggleBookmark({
      id: res.id,
      kind: 'resource',
      level: lvl,
      subject: res.subjectName || '',
      title: res.title || '',
      resourceId: res.id
    });
    syncViewerBookmarkButton(res);
  }

  /**
   * فتح عارض المورد المخصص
   */
  function openResourceViewer(resourceId, initialTab = 'problem', isPopState = false) {
    const res = window.PlatformStore ? window.PlatformStore.getResourceById(resourceId) : null;
    if (!res) {
      if (typeof window.showDashboard === 'function') window.showDashboard();
      return;
    }

    if (window.appState) {
      window.appState.currentResource = res;
      window.appState.currentSubject = res.subjectName || window.appState.currentSubject;
      window.appState.currentViewerTab = initialTab || 'problem';
    }

    // تحديث تفاصيل مسار التوجيه
    const breadcrumbSubject = document.getElementById('viewer-breadcrumb-subject-text');
    const breadcrumbTitle = document.getElementById('viewer-breadcrumb-title');
    if (breadcrumbSubject) breadcrumbSubject.textContent = `المادة: ${res.subjectName}`;
    if (breadcrumbTitle) breadcrumbTitle.textContent = res.title;

    // تحديث بيانات بطاقة التعريف
    const tagType = document.getElementById('viewer-tag-type');
    const tagSubject = document.getElementById('viewer-tag-subject');
    const tagLevel = document.getElementById('viewer-tag-level');
    const viewerTitle = document.getElementById('viewer-title');
    const breadcrumbType = document.getElementById('viewer-breadcrumb-type-text');

    if (tagType) tagType.textContent = res.badge || res.type;
    if (tagSubject) tagSubject.textContent = res.subjectName;
    if (viewerTitle) viewerTitle.textContent = res.title;

    if (tagLevel) {
      const lvl = res.levelId || (window.appState && window.appState.level) || '3as';
      const lDef = window.LevelRegistry ? window.LevelRegistry.getLevel(lvl) : null;
      const lName = lDef ? lDef.name : 'الثالثة ثانوي';
      const bName = (lvl === '4am')
        ? (lDef && lDef.exam ? lDef.exam.name : 'شهادة BEM')
        : ((window.appState && window.appState.branch) || (lDef ? lDef.branch : 'آداب وفلسفة'));
      tagLevel.textContent = `${lName} • ${bName}`;
    }

    if (breadcrumbType) {
      breadcrumbType.textContent = res.badge || (res.type === 'bac' ? 'البكالوريا' : (res.type === 'bem' ? 'شهادة BEM' : (res.type === 'exam' ? 'امتحانات' : 'فهرس الموارد')));
    }

    // شارة المصدر الرسمي أو الخارجي
    const sourceBadgeEl = document.getElementById('viewer-source-badge-container');
    if (sourceBadgeEl) {
      const isOfficial = (res.source && res.source.type === 'official') || res.sourceType === 'OFFICIAL';
      const srcName = (res.source && res.source.name) || (isOfficial ? 'الديوان الوطني للامتحانات والمسابقات' : 'مصدر تعليمي موثق');
      sourceBadgeEl.innerHTML = isOfficial
        ? `<span class="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">مصدر رسمي معتمد • ${escapeHtml(srcName)}</span>`
        : `<span class="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-brand-50 text-brand-800 border border-brand-200">${escapeHtml(srcName)}</span>`;
    }

    // تفاصيل Metadata (السنة، الفصل، الدرس، عدد حلول الفيديو)
    const metaDetailsEl = document.getElementById('viewer-meta-details');
    if (metaDetailsEl) {
      const parts = [];
      if (res.year) parts.push(`<span>الدورة: <strong>${escapeHtml(res.year)}</strong></span>`);
      if (res.term) parts.push(`<span>الفصل: <strong>${escapeHtml(res.term)}</strong></span>`);
      if (res.lessonTitle) parts.push(`<span>الدرس: <strong>${escapeHtml(res.lessonTitle)}</strong></span>`);
      const vSolCount = (res.solution && Array.isArray(res.solution.videoSolutions)) ? res.solution.videoSolutions.length : 0;
      if (vSolCount > 0) parts.push(`<span>شروحات الفيديو: <strong>${vSolCount}</strong></span>`);
      metaDetailsEl.innerHTML = parts.length > 0 ? parts.join('<span class="text-slate-300">•</span>') : '<span>وثيقة تعليمية مفهرسة</span>';
    }

    // حالة توفر الموضوع والحل
    const statusProblem = document.getElementById('viewer-status-problem');
    const statusSolution = document.getElementById('viewer-status-solution');
    const probAvailable = !!(res.problem && (res.problem.available || res.problem.text || res.problem.url)) || !!res.url;
    const solAvailable = !!(res.solution && (res.solution.available || res.solution.url || res.solution.text || (Array.isArray(res.solution.videoSolutions) && res.solution.videoSolutions.length > 0)));
    const solVidCount = (res.solution && Array.isArray(res.solution.videoSolutions)) ? res.solution.videoSolutions.length : 0;

    if (statusProblem) {
      statusProblem.textContent = probAvailable ? 'الموضوع: متوفر' : 'الموضوع: غير متوفر';
      statusProblem.className = probAvailable
        ? 'font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200'
        : 'font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200';
    }
    if (statusSolution) {
      statusSolution.textContent = solAvailable
        ? (solVidCount > 0 ? `الحل: متوفر (${solVidCount} فيديو)` : 'الحل: متوفر')
        : 'الحل: غير متوفر حالياً';
      statusSolution.className = solAvailable
        ? 'font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200'
        : 'font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200';
    }

    syncViewerBookmarkButton(res);
    renderViewerPanes(res);

    // أزرار التحميل والمصدر
    const btnDownload = document.getElementById('viewer-btn-download');
    const btnSource = document.getElementById('viewer-btn-source');
    const downloadUrl = res.directPdfUrl || res.pdfUrl || (res.problem && res.problem.url) || (res.solution && res.solution.url) || res.sourceUrl || (res.source && res.source.url) || res.url;
    const sourceUrl = res.sourceUrl || (res.source && res.source.url) || (res.problem && res.problem.url) || res.url;

    if (btnDownload) {
      if (downloadUrl) {
        btnDownload.href = downloadUrl;
        btnDownload.classList.remove('hidden');
      } else {
        btnDownload.classList.add('hidden');
      }
    }

    if (btnSource) {
      if (sourceUrl) {
        btnSource.href = sourceUrl;
        btnSource.classList.remove('hidden');
      } else {
        btnSource.classList.add('hidden');
      }
    }

    if (window.StudentProgress) {
      window.StudentProgress.recordActivity({
        level: res.levelId || (window.appState && window.appState.level) || '3as',
        subject: res.subjectName || '',
        resourceId: res.id,
        resourceTitle: res.title,
        screen: 'resource-viewer'
      });
    }

    switchViewerTab(initialTab);

    if (typeof window.hideAllScreens === 'function') window.hideAllScreens();

    const dom = getDOM();
    if (dom.screenResourceViewer) {
      dom.screenResourceViewer.classList.remove('hidden');
      dom.screenResourceViewer.classList.add('animate-fadeIn');
    }

    if (!isPopState && window.AppRouter) {
      window.AppRouter.push('resource-viewer', {
        resourceId: res.id,
        tab: initialTab,
        subject: window.appState ? window.appState.currentSubject : null
      });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function selectSolutionVideo(idx) {
    const vid = _currentSolutionVideos[idx];
    if (!vid) return;
    const iframe = document.getElementById('viewer-solution-iframe');
    const titleEl = document.getElementById('viewer-solution-vid-title');
    const channelEl = document.getElementById('viewer-solution-vid-channel');
    const extBtn = document.getElementById('viewer-solution-vid-ext');

    const ytId = (window.VideoPlayerService)
      ? (window.VideoPlayerService.extractYouTubeId(vid.youtubeId || vid.videoId || vid.url))
      : (vid.youtubeId || vid.videoId);

    if (iframe && ytId) {
      const embedUrl = (window.VideoPlayerService)
        ? window.VideoPlayerService.buildYouTubeEmbedUrl(ytId, { autoplay: 0 })
        : `https://www.youtube.com/embed/${ytId}`;
      iframe.src = embedUrl;
    }
    if (titleEl) titleEl.textContent = vid.title || '';
    if (channelEl) channelEl.textContent = `${vid.channel || vid.teacher || ''}${vid.duration ? ` • ${vid.duration}` : ''}`;
    if (extBtn) extBtn.href = vid.url || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '#');

    document.querySelectorAll('[data-sol-vid-idx]').forEach(btn => {
      const bIdx = Number(btn.getAttribute('data-sol-vid-idx'));
      if (bIdx === idx) {
        btn.className = 'w-full text-right p-3 rounded-xl border-2 border-red-500 bg-red-50 transition-all cursor-pointer';
      } else {
        btn.className = 'w-full text-right p-3 rounded-xl border border-slate-200 bg-white hover:border-brand-400 transition-all cursor-pointer';
      }
    });
  }

  /**
   * بناء محتوى نوافذ عارض المورد
   */
  function renderViewerPanes(res) {
    const problemPane = document.getElementById('viewer-pane-problem');
    const solutionPane = document.getElementById('viewer-pane-solution');
    if (!problemPane || !solutionPane) return;

    const isCaseA = res.contentCase === 'A';
    const rawProbUrl = (res.problem && res.problem.url) || res.directPdfUrl || res.sourceUrl || (res.source && res.source.url) || res.url || '';
    const probYoutubeId = (window.VideoPlayerService && rawProbUrl)
      ? window.VideoPlayerService.extractYouTubeId(rawProbUrl)
      : null;

    // 1. تبويب الموضوع
    if ((isCaseA && res.problem && res.problem.format === 'video' && res.metadata && res.metadata.youtubeId) || probYoutubeId) {
      const ytId = probYoutubeId || res.metadata.youtubeId;
      const embedUrl = (window.VideoPlayerService)
        ? window.VideoPlayerService.buildYouTubeEmbedUrl(ytId, { autoplay: 0 })
        : `https://www.youtube.com/embed/${ytId}`;

      problemPane.innerHTML = `
        <div class="space-y-4">
          <div class="rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video shadow-md">
            <iframe class="w-full h-full" src="${escapeHtml(embedUrl)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <span class="text-xs sm:text-sm font-bold text-slate-800">${escapeHtml(res.title)}</span>
            <a href="https://www.youtube.com/watch?v=${escapeHtml(ytId)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all">
              مشاهدة على YouTube
            </a>
          </div>
        </div>
      `;
    } else if (isCaseA && res.problem && res.problem.text) {
      problemPane.innerHTML = `
        <div class="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <span class="inline-block text-xs font-bold text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">نص الموضوع والإشكالية المقررة</span>
          <p class="text-sm sm:text-base font-semibold text-slate-800 leading-relaxed font-heading">${escapeHtml(res.problem.text)}</p>
          ${rawProbUrl ? `
            <div class="pt-3 border-t border-slate-100">
              <a href="${escapeHtml(rawProbUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors">
                عرض الوثيقة الأصلية
              </a>
            </div>
          ` : ''}
        </div>
      `;
    } else if (rawProbUrl) {
      problemPane.innerHTML = `
        <div class="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm text-center">
          <span class="inline-block text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full mb-3">الموضوع الأصلي متوفر كاملاً</span>
          <h3 class="text-lg sm:text-xl font-bold text-slate-900 font-heading mb-2">${escapeHtml(res.title)}</h3>
          <p class="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed mb-6">
            ${escapeHtml((res.problem && res.problem.text) || 'الموضوع متاح للاطلاع والتحميل بصيغة وثيقة معتمدة عبر الرابط المرفق.')}
          </p>
          <a href="${escapeHtml(rawProbUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm transition-all shadow-md">
            الانتقال إلى المصدر للاطلاع على الموضوع كاملاً
          </a>
        </div>
      `;
    } else {
      problemPane.innerHTML = `
        <div class="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
          <span class="inline-block text-xs font-bold text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">ملخص بيانات الوثيقة</span>
          <h3 class="text-lg font-bold text-slate-900 font-heading">${escapeHtml(res.title)}</h3>
          <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml((res.problem && res.problem.text) || 'هذه الوحدة مفهرسة ضمن البرنامج الرسمي للمادة.')}</p>
        </div>
      `;
    }

    // 2. تبويب الحل (يشمل شبكة التقويم + حلول الفيديو المعتمدة + الحل الرسمي)
    const videoSolutions = (res.solution && Array.isArray(res.solution.videoSolutions)) ? res.solution.videoSolutions : [];
    _currentSolutionVideos = videoSolutions;

    if (res.solution && res.solution.available && isCaseA && res.solution.markingScheme) {
      solutionPane.innerHTML = `
        <div class="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <h4 class="text-sm font-bold text-emerald-900 mb-3">شبكة التقويم وتوزيع النقاط المعتمدة:</h4>
          <ul class="space-y-2.5">
            ${res.solution.markingScheme.map(item => `<li class="text-xs sm:text-sm text-slate-800 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">• ${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
      `;
    } else if (videoSolutions.length > 0) {
      const firstVid = videoSolutions[0];
      const firstYtId = (window.VideoPlayerService)
        ? window.VideoPlayerService.extractYouTubeId(firstVid.youtubeId || firstVid.videoId || firstVid.url)
        : (firstVid.youtubeId || firstVid.videoId);
      const firstEmbed = (window.VideoPlayerService && firstYtId)
        ? window.VideoPlayerService.buildYouTubeEmbedUrl(firstYtId, { autoplay: 0 })
        : (firstYtId ? `https://www.youtube.com/embed/${firstYtId}` : '');
      const solUrl = (res.solution && res.solution.url) || res.sourceUrl || (res.source && res.source.url) || res.url || '';

      solutionPane.innerHTML = `
        <div class="space-y-5">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div class="lg:col-span-2 space-y-3">
              <div class="rounded-2xl overflow-hidden border border-slate-800 bg-black aspect-video shadow-md">
                <iframe id="viewer-solution-iframe" class="w-full h-full" src="${escapeHtml(firstEmbed)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="min-w-0">
                  <h4 id="viewer-solution-vid-title" class="text-sm font-bold text-slate-900">${escapeHtml(firstVid.title)}</h4>
                  <p id="viewer-solution-vid-channel" class="text-xs text-slate-500 mt-0.5">${escapeHtml(firstVid.channel || firstVid.teacher || '')}${firstVid.duration ? ` • ${escapeHtml(firstVid.duration)}` : ''}</p>
                </div>
                <a id="viewer-solution-vid-ext" href="${escapeHtml(firstVid.url || `https://www.youtube.com/watch?v=${firstYtId}`)}" target="_blank" rel="noopener noreferrer" class="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors">
                  فتح في يوتيوب
                </a>
              </div>
            </div>
            <div class="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 flex flex-col max-h-[380px]">
              <h4 class="text-xs font-bold text-slate-700 mb-2.5 px-1">شروحات الحل بالفيديو (${videoSolutions.length})</h4>
              <div class="space-y-2 overflow-y-auto flex-1 pr-0.5">
                ${videoSolutions.map((v, i) => `
                  <button type="button" data-sol-vid-idx="${i}" onclick="selectSolutionVideo(${i})"
                    class="w-full text-right p-3 rounded-xl transition-all cursor-pointer ${i === 0 ? 'border-2 border-red-500 bg-red-50' : 'border border-slate-200 bg-white hover:border-brand-400'}">
                    <p class="text-xs font-bold text-slate-800 line-clamp-2">${escapeHtml(v.title)}</p>
                    <span class="text-[11px] text-slate-500 mt-1 block">${escapeHtml(v.channel || v.teacher || '')}${v.duration ? ` • ${escapeHtml(v.duration)}` : ''}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
          ${solUrl ? `
            <div class="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 class="text-sm font-bold text-emerald-900">التصحيح النموذجي الرسمي المكتوب</h4>
                <p class="text-xs text-emerald-700 mt-0.5">${escapeHtml(res.solution.text || 'سلم التنقيط الوزاري الرسمي')}</p>
              </div>
              <a href="${escapeHtml(solUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-all shrink-0">
                فتح التصحيح الرسمي PDF
              </a>
            </div>
          ` : ''}
        </div>
      `;
    } else if (res.solution && res.solution.available) {
      const solUrl = (res.solution && res.solution.url) || res.sourceUrl || (res.source && res.source.url) || res.url || '';
      if (solUrl) {
        solutionPane.innerHTML = `
          <div class="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm text-center">
            <h3 class="text-lg sm:text-xl font-bold text-slate-900 font-heading mb-2">الحل وسلالم التنقيط — ${escapeHtml(res.title)}</h3>
            <p class="text-xs sm:text-sm text-slate-500 mb-6">${escapeHtml(res.solution.text || 'التصحيح النموذجي وسلم التنقيط متوفر عبر المصدر الرسمي.')}</p>
            <a href="${escapeHtml(solUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-all shadow-md">
              الانتقال إلى المصدر للاطلاع على الحل وسلم التنقيط
            </a>
          </div>
        `;
      } else {
        solutionPane.innerHTML = `
          <div class="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <p class="text-sm font-semibold text-slate-800">${escapeHtml(res.solution.text || 'الحل النموذجي متوفر.')}</p>
          </div>
        `;
      }
    } else {
      solutionPane.innerHTML = `
        <div class="p-8 rounded-3xl bg-slate-50 border border-slate-200 text-center">
          <p class="text-sm font-bold text-slate-600">الحل النموذجي غير متاح لهذا المورد حالياً.</p>
        </div>
      `;
    }
  }

  /**
   * التبديل بين تبويبي الموضوع والحل
   */
  function switchViewerTab(tabName) {
    if (window.appState) {
      window.appState.currentViewerTab = tabName;
    }
    const tabProblem = document.getElementById('viewer-tab-problem');
    const tabSolution = document.getElementById('viewer-tab-solution');
    const paneProblem = document.getElementById('viewer-pane-problem');
    const paneSolution = document.getElementById('viewer-pane-solution');

    if (!tabProblem || !tabSolution || !paneProblem || !paneSolution) return;

    if (tabName === 'problem') {
      tabProblem.className = 'px-6 py-2.5 rounded-xl font-bold text-sm transition-all border-2 border-brand-700 bg-brand-700 text-white shadow-xs cursor-pointer flex items-center gap-2';
      tabSolution.className = 'px-6 py-2.5 rounded-xl font-bold text-sm transition-all border-2 border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer flex items-center gap-2';
      paneProblem.classList.remove('hidden');
      paneSolution.classList.add('hidden');
    } else {
      tabSolution.className = 'px-6 py-2.5 rounded-xl font-bold text-sm transition-all border-2 border-emerald-700 bg-emerald-700 text-white shadow-xs cursor-pointer flex items-center gap-2';
      tabProblem.className = 'px-6 py-2.5 rounded-xl font-bold text-sm transition-all border-2 border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer flex items-center gap-2';
      paneSolution.classList.remove('hidden');
      paneProblem.classList.add('hidden');
    }
  }

  function openCategoryContent(categoryName) {
    const subj = (window.appState && window.appState.currentSubject) || 'الفلسفة';
    if (categoryName === 'الدروس' && typeof window.openLessonsIndex === 'function') {
      window.openLessonsIndex(subj);
      return;
    }
    openResourceIndex(categoryName, subj);
  }

  function closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) modal.classList.add('hidden');
  }

  return {
    openResourceIndex,
    renderResourceCards,
    filterResourceIndex,
    onResourceSearchInput,
    onResourceYearChange,
    toggleResourceBookmark,
    backToResourceIndex,
    openResourceViewer,
    renderViewerPanes,
    switchViewerTab,
    selectSolutionVideo,
    toggleViewerBookmark,
    openCategoryContent,
    closeCategoryModal
  };
});
