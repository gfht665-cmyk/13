/**
 * mordix_ai — طبقة مزودي البيانات والمحولات (Data Providers & Adapters Layer)
 * تفصل بين مصادر البيانات المختلفة ونواة المنصة وفق نمط Data-Driven
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root.LevelRegistry);
  } else {
    root.DataProviderRegistry = factory(root.LevelRegistry);
  }
})(typeof self !== 'undefined' ? self : this, function (LevelRegistryRef) {

  const providers = new Map();

  /**
   * محول البيانات القديمة (Legacy Adapter)
   * يوحد هياكل 3AS و 4AM في شكل معياري Normalized Data
   */
  const LegacyAdapter = {
    normalizeSubject(rawSubj, levelId, subKey) {
      if (!rawSubj) return null;

      const subId = rawSubj.id || subKey || rawSubj.name;
      const subName = rawSubj.name || rawSubj.title || subKey;

      return {
        id: subId,
        levelId: levelId || rawSubj.levelId,
        name: subName,
        title: subName,
        legacyName: rawSubj.legacyName || rawSubj.name,
        coefficient: rawSubj.coefficient || 2,
        duration: rawSubj.duration || '',
        accentColor: rawSubj.accentColor || '',
        icon: rawSubj.icon || 'book-open',
        image: rawSubj.image || '',
        description: rawSubj.description || '',
        lessons: rawSubj.lessons || [],
        channelsData: rawSubj.channelsData || {},
        exercisesData: rawSubj.exercisesData || {},
        reviews: rawSubj.reviews || [],
        summaries: rawSubj.summaries || [],
        baccalaureate: rawSubj.baccalaureate || [],
        exams: rawSubj.exams || []
      };
    },

    normalizeResource(rawRes, levelId) {
      if (!rawRes) return null;
      const problemUrl = rawRes.problem && rawRes.problem.url ? String(rawRes.problem.url) : '';
      let resolvedType = rawRes.type ? String(rawRes.type).toLowerCase() : '';
      if (!resolvedType) {
        resolvedType = (problemUrl.includes('youtu.be') || problemUrl.includes('youtube.com')) ? 'video' : 'document';
      }

      return {
        id: rawRes.id || rawRes.resourceId,
        resourceId: rawRes.id || rawRes.resourceId,
        levelId: rawRes.levelId || levelId,
        level: rawRes.level || '',
        branch: rawRes.branch || '',
        subjectId: rawRes.subjectId || '',
        subjectName: rawRes.subjectName || '',
        lessonId: rawRes.lessonId || null,
        lessonTitle: rawRes.lessonTitle || null,
        title: rawRes.title || '',
        badge: rawRes.badge || '',
        type: resolvedType,
        year: rawRes.year || null,
        term: rawRes.term || null,
        session: rawRes.session || null,
        contentCase: rawRes.contentCase || 'B',
        status: rawRes.status || 'active',
        hasSolution: !!(rawRes.hasSolution || (rawRes.solution && rawRes.solution.available)),
        problem: rawRes.problem || null,
        solution: rawRes.solution || null,
        url: rawRes.url || rawRes.externalUrl || null,
        directPdfUrl: rawRes.directPdfUrl || rawRes.pdfUrl || null,
        pdfUrl: rawRes.pdfUrl || rawRes.directPdfUrl || rawRes.file || null,
        source: rawRes.source || '',
        sourceUrl: rawRes.sourceUrl || (rawRes.source && rawRes.source.url) || null,
        sourceType: rawRes.sourceType || (rawRes.source && rawRes.source.type) || null,
        verified: !!rawRes.verified,
        metadata: rawRes.metadata || {}
      };
    }
  };

  /**
   * مزود بيانات استاتيكي مرن (Static Data Provider)
   */
  class StaticDataProvider {
    constructor(levelId, dataAccessor, registryAccessor, metadata = {}) {
      this.levelId = levelId;
      this.dataAccessor = dataAccessor;
      this.registryAccessor = registryAccessor;
      this.metadata = metadata;
    }

    getRawData() {
      if (typeof this.dataAccessor === 'function') {
        return this.dataAccessor() || {};
      }
      return this.dataAccessor || {};
    }

    getRawRegistry() {
      if (typeof this.registryAccessor === 'function') {
        return this.registryAccessor() || [];
      }
      return this.registryAccessor || [];
    }

    getSubjects() {
      const raw = this.getRawData();
      return Object.keys(raw).map(key => {
        return LegacyAdapter.normalizeSubject(raw[key], this.levelId, key);
      }).filter(Boolean);
    }

    getSubject(subjectIdOrName) {
      if (!subjectIdOrName) {
        const all = this.getSubjects();
        return all.length > 0 ? all[0] : null;
      }

      const clean = String(subjectIdOrName).trim();
      const raw = this.getRawData();

      // 1. بحث مباشر بالمفتاح في البيانات الخام
      if (raw[clean]) {
        return LegacyAdapter.normalizeSubject(raw[clean], this.levelId, clean);
      }

      const all = this.getSubjects();

      // 2. بحث مباشر بالمعرف أو الاسم الدقيق
      const direct = all.find(s => 
        s.id === clean || 
        s.name === clean || 
        s.title === clean || 
        s.legacyName === clean
      );
      if (direct) return direct;

      // 3. بحث عبر تعريفات LevelRegistry إن توفر
      if (typeof LevelRegistryRef !== 'undefined' && LevelRegistryRef && LevelRegistryRef.getSubject) {
        const reg = LevelRegistryRef.getSubject(this.levelId, clean);
        if (reg) {
          if (raw[reg.id]) return LegacyAdapter.normalizeSubject(raw[reg.id], this.levelId, reg.id);
          if (reg.legacyName && raw[reg.legacyName]) return LegacyAdapter.normalizeSubject(raw[reg.legacyName], this.levelId, reg.legacyName);
          if (reg.name && raw[reg.name]) return LegacyAdapter.normalizeSubject(raw[reg.name], this.levelId, reg.name);

          const regMatch = all.find(s => 
            s.id === reg.id || 
            s.name === reg.name || 
            s.name === reg.legacyName || 
            s.legacyName === reg.legacyName ||
            s.legacyName === reg.name
          );
          if (regMatch) return regMatch;
        }
      }

      // 4. بحث متقدم بتطبيع النصوص العربية والبدائل الشائعة
      const normalize = (t) => (t || '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ـ/g, '').replace(/\s+/g, ' ').trim();
      const normClean = normalize(clean);

      const normalizedMatch = all.find(s => {
        const normName = normalize(s.name);
        const normTitle = normalize(s.title);
        const normLegacy = normalize(s.legacyName);

        if (normName === normClean || normTitle === normClean || normLegacy === normClean) return true;
        // تطابق البادئات (مثل "اللغة العربية وآدابها" تطابق "اللغة العربية")
        if (normName && (normName.startsWith(normClean) || normClean.startsWith(normName))) return true;
        if (normLegacy && (normLegacy.startsWith(normClean) || normClean.startsWith(normLegacy))) return true;

        // بدائل المعرفات التقنية
        const sId = (s.id || '').toLowerCase();
        const cLower = clean.toLowerCase();
        if ((sId === 'science_4am' || sId === 'sciences_4am') && (cLower === 'science_4am' || cLower === 'sciences_4am')) return true;
        if ((sId === 'arabic' || sId === 'arabic_3as') && (cLower === 'arabic' || cLower === 'arabic_3as')) return true;
        if ((sId === 'math' || sId === 'mathematics' || sId === 'math_3as' || sId === 'math_4am') && (cLower === 'math' || cLower === 'mathematics' || cLower === 'math_3as' || cLower === 'math_4am')) return true;
        if ((sId === 'history' || sId === 'history_geography' || sId === 'history_geography_3as' || sId === 'history_geography_4am') && (cLower === 'history' || cLower === 'history_geography')) return true;

        return false;
      });

      return normalizedMatch || null;
    }

    getResources() {
      const raw = this.getRawRegistry();
      const list = Array.isArray(raw) ? raw : Object.values(raw);
      return list.map(item => LegacyAdapter.normalizeResource(item, this.levelId)).filter(Boolean);
    }

    getResourceById(resourceId) {
      if (!resourceId) return null;
      const raw = this.getRawRegistry();
      if (!Array.isArray(raw) && raw[resourceId]) {
        return LegacyAdapter.normalizeResource(raw[resourceId], this.levelId);
      }
      const list = Array.isArray(raw) ? raw : Object.values(raw);
      const found = list.find(r => (r.id === resourceId || r.resourceId === resourceId));
      return found ? LegacyAdapter.normalizeResource(found, this.levelId) : null;
    }
  }

  /**
   * سجل مزودي البيانات المركزي
   */
  const DataProviderRegistry = {
    LegacyAdapter,
    StaticDataProvider,

    /**
     * تسجيل مزود بيانات لمستوى محدد
     */
    registerProvider(levelId, providerInstance) {
      if (!levelId || !providerInstance) {
        throw new Error("registerProvider requires valid 'levelId' and 'providerInstance'");
      }
      providers.set(levelId, providerInstance);
    },

    /**
     * جلب مزود بيانات لمستوى محدد
     */
    getProvider(levelId) {
      // إذا لم يكن مسجلاً، محاولة الفحص الذاتي للمصادر القديمة
      if (!providers.has(levelId)) {
        this._autoRegisterLegacy(levelId);
      }
      return providers.get(levelId) || null;
    },

    /**
     * فحص هل المستوى مسجل له مزود
     */
    hasProvider(levelId) {
      return providers.has(levelId) || this._canAutoRegister(levelId);
    },

    /**
     * جلب كافة المعرفات المسجلة
     */
    getAllLevelIds() {
      const ids = new Set(providers.keys());
      ['3as', '4am'].forEach(id => ids.add(id));
      return Array.from(ids);
    },

    /**
     * تسجيل تلقائي للمصادر التأسيسية المعتمدة (3AS, 4AM)
     */
    _canAutoRegister(levelId) {
      return ['3as', '4am'].includes(levelId);
    },

    _autoRegisterLegacy(levelId) {
      if (typeof window === 'undefined') return;

      if (levelId === '3as') {
        this.registerProvider('3as', new StaticDataProvider(
          '3as',
          () => window.PlatformData || {},
          () => window.PlatformRegistry || {},
          { levelId: '3as', version: '3.2.0' }
        ));
      } else if (levelId === '4am') {
        this.registerProvider('4am', new StaticDataProvider(
          '4am',
          () => window.PlatformData4AM || {},
          () => window.PlatformRegistry4AM || {},
          { levelId: '4am', version: '4.1.0' }
        ));
      }
    },

    /**
     * تهيئة كافة المزودين الافتراضيين
     */
    initDefaults() {
      ['3as', '4am'].forEach(id => this._autoRegisterLegacy(id));
    }
  };

  // تهيئة المزودين التلقائية
  DataProviderRegistry.initDefaults();

  return DataProviderRegistry;
});
