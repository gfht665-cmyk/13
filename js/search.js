/**
 * mordix_ai — محرك البحث الذكي الشامل (Global Instant Search Engine)
 * يفهرس المواد، الدروس، الفيديوهات، والموارد والامتحانات للمستوى النشط
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.GlobalSearch = exports;
    root.openGlobalSearch = exports.open.bind(exports);
    root.closeGlobalSearch = exports.close.bind(exports);
    root.onGlobalSearchInput = exports.onInput.bind(exports);
    root.setGlobalSearchFilter = exports.setFilter.bind(exports);
    root.jumpToSearchResult = exports.jumpToResult.bind(exports);
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const _indexCache = new Map();
  let _currentFilter = 'all';
  let _lastQuery = '';
  let _lastResults = [];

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

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildIndex(levelId) {
    const lvl = levelId || (typeof window !== 'undefined' && window.appState && window.appState.level) || '3as';
    if (_indexCache.has(lvl)) return _indexCache.get(lvl);

    const items = [];
    if (typeof window === 'undefined' || !window.PlatformStore) return items;

    const subjects = window.PlatformStore.getAllSubjects(lvl) || [];
    subjects.forEach(subj => {
      const subjName = subj.name || subj.title || '';
      const subjId = subj.id || subjName;

      items.push({
        kind: 'subject',
        badge: 'مادة',
        title: subjName,
        subtitle: `معامل ${subj.coefficient || 2} • ${subj.description || ''}`,
        subject: subjName,
        subjectId: subjId,
        level: lvl,
        searchBlob: normalizeArabic(`${subjName} ${subj.description || ''}`)
      });

      const lessons = window.PlatformStore.getLessons(subjId || subjName, lvl) || [];
      lessons.forEach(lesson => {
        const lTitle = lesson.title || '';
        items.push({
          kind: 'lesson',
          badge: 'درس',
          title: lTitle,
          subtitle: `${subjName} • ${lesson.videos || 0} فيديو`,
          subject: subjName,
          subjectId: subjId,
          lesson: lTitle,
          level: lvl,
          searchBlob: normalizeArabic(`${lTitle} ${subjName}`)
        });

        const channels = window.PlatformStore.getLessonVideos(subjName, lTitle, lvl) || [];
        channels.forEach(ch => {
          (ch.videos || []).forEach(v => {
            if (!v || !v.title) return;
            items.push({
              kind: 'video',
              badge: 'فيديو',
              title: v.title,
              subtitle: `${subjName} • ${lTitle} • ${ch.channel || ''}`,
              subject: subjName,
              subjectId: subjId,
              lesson: lTitle,
              video: v.title,
              channel: ch.channel || '',
              level: lvl,
              searchBlob: normalizeArabic(`${v.title} ${ch.channel || ''} ${lTitle} ${subjName}`)
            });
          });
        });
      });
    });

    const resources = window.PlatformStore.getAllResources(lvl) || [];
    resources.forEach(res => {
      if (!res || !res.title) return;
      const kindLabel = res.badge || (res.type === 'bem' ? 'شهادة BEM' : res.type === 'bac' ? 'بكالوريا' : res.type === 'exam' ? 'امتحان' : res.type === 'summary' ? 'ملخص' : res.type === 'exercise' ? 'تمرين' : 'مورد');
      items.push({
        kind: 'resource',
        badge: kindLabel,
        title: res.title,
        subtitle: `${res.subjectName || ''}${res.year ? ` • دورة ${res.year}` : ''}`,
        subject: res.subjectName || res.subjectId || '',
        resourceId: res.id || res.resourceId,
        level: lvl,
        searchBlob: normalizeArabic(`${res.title} ${res.subjectName || ''} ${res.year || ''} ${kindLabel}`)
      });
    });

    _indexCache.set(lvl, items);
    return items;
  }

  function search(query, filter = 'all', levelId = null, limit = 30) {
    const lvl = levelId || (typeof window !== 'undefined' && window.appState && window.appState.level) || '3as';
    const index = buildIndex(lvl);
    const normQ = normalizeArabic(query);

    let pool = index;
    if (filter && filter !== 'all') {
      pool = index.filter(item => item.kind === filter);
    }

    if (!normQ) {
      // عرض عينة مختصرة من المواد والدروس عند عدم وجود نص بحث
      return pool.filter(i => i.kind === 'subject' || i.kind === 'lesson').slice(0, 12);
    }

    const terms = normQ.split(' ').filter(Boolean);
    const scored = [];

    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      let matched = true;
      for (let t = 0; t < terms.length; t++) {
        if (!item.searchBlob.includes(terms[t])) {
          matched = false;
          break;
        }
      }
      if (!matched) continue;

      const normTitle = normalizeArabic(item.title);
      let score = 0;
      if (normTitle === normQ) score += 100;
      else if (normTitle.startsWith(normQ)) score += 60;
      else if (normTitle.includes(normQ)) score += 35;
      else score += 10;

      if (item.kind === 'subject') score += 15;
      else if (item.kind === 'lesson') score += 10;

      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.item);
  }

  function renderResults(results) {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('global-search-results');
    const countEl = document.getElementById('global-search-count');
    if (!container) return;

    _lastResults = results || [];
    if (countEl) {
      countEl.textContent = `${_lastResults.length} نتيجة`;
    }

    if (_lastResults.length === 0) {
      container.innerHTML = `
        <div class="text-center py-10 px-4 text-slate-500">
          <p class="text-sm font-bold text-slate-700 mb-1">لم يتم العثور على نتائج مطابقة</p>
          <p class="text-xs text-slate-400">جرّب كلمات أخرى مثل: الفلسفة، الرياضيات، 2024، ملخص</p>
        </div>
      `;
      return;
    }

    const badgeColors = {
      subject: 'bg-brand-50 text-brand-800 border-brand-200',
      lesson: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      video: 'bg-red-50 text-red-700 border-red-200',
      resource: 'bg-amber-50 text-amber-800 border-amber-200'
    };

    container.innerHTML = _lastResults.map((item, idx) => {
      const badgeCls = badgeColors[item.kind] || 'bg-slate-100 text-slate-700 border-slate-200';
      return `
        <button type="button" onclick="jumpToSearchResult(${idx})"
          class="w-full text-right p-3.5 rounded-xl border border-slate-200/80 hover:border-brand-500 hover:bg-brand-50/40 transition-all flex items-center justify-between gap-3 cursor-pointer group">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 mb-1">
              <span class="text-[11px] font-bold px-2 py-0.5 rounded-md border ${badgeCls}">${escapeHtml(item.badge)}</span>
              <span class="text-sm font-bold text-slate-900 group-hover:text-brand-700 truncate">${escapeHtml(item.title)}</span>
            </div>
            <p class="text-xs text-slate-500 truncate">${escapeHtml(item.subtitle)}</p>
          </div>
          <svg class="w-4 h-4 text-slate-400 group-hover:text-brand-600 shrink-0 stroke-current stroke-[2.2]" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-6-6 6-6"></path>
          </svg>
        </button>
      `;
    }).join('');
  }

  function updateFilterTabs() {
    if (typeof document === 'undefined') return;
    ['all', 'lesson', 'video', 'resource'].forEach(f => {
      const btn = document.getElementById(`search-filter-${f}`);
      if (!btn) return;
      if (f === _currentFilter) {
        btn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-700 text-white border border-brand-700 cursor-pointer transition-all';
      } else {
        btn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer transition-all';
      }
    });
  }

  const GlobalSearch = {
    normalizeArabic,
    buildIndex,
    search,

    open() {
      if (typeof document === 'undefined') return;
      const modal = document.getElementById('global-search-modal');
      const input = document.getElementById('global-search-input');
      if (!modal) return;

      _currentFilter = 'all';
      _lastQuery = '';
      updateFilterTabs();
      modal.classList.remove('hidden');

      if (input) {
        input.value = '';
        setTimeout(() => { try { input.focus(); } catch (e) {} }, 20);
      }
      renderResults(search('', 'all'));
    },

    close() {
      if (typeof document === 'undefined') return;
      const modal = document.getElementById('global-search-modal');
      if (modal) modal.classList.add('hidden');
    },

    onInput(val) {
      _lastQuery = val || '';
      renderResults(search(_lastQuery, _currentFilter));
    },

    setFilter(filter) {
      _currentFilter = filter || 'all';
      updateFilterTabs();
      renderResults(search(_lastQuery, _currentFilter));
    },

    jumpToResult(idx) {
      const item = _lastResults[idx];
      if (!item) return;
      this.close();

      if (typeof window !== 'undefined' && window.appState) {
        window.appState.level = item.level || window.appState.level;
        if (item.subject) window.appState.currentSubject = item.subject;
        if (item.lesson) window.appState.currentLesson = item.lesson;
      }

      if (item.kind === 'subject' && typeof window.openSubjectDetail === 'function') {
        window.openSubjectDetail(item.subjectId || item.subject, item.level);
      } else if (item.kind === 'lesson' && typeof window.openLessonHub === 'function') {
        window.openLessonHub(item.lesson);
      } else if (item.kind === 'video' && typeof window.playVideoLesson === 'function') {
        window.playVideoLesson(item.video, item.channel);
      } else if (item.kind === 'resource' && typeof window.openResourceViewer === 'function') {
        window.openResourceViewer(item.resourceId, 'problem');
      }
    },

    clearCache() {
      _indexCache.clear();
    }
  };

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        GlobalSearch.open();
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        GlobalSearch.open();
      }
    });
  }

  return GlobalSearch;
});
