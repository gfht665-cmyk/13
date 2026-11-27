/**
 * mordix_ai — مخزن البيانات المركزي والواجهة الموحدة (Platform Data Store Facade)
 * يوفر واجهة استعلام موحدة مستقلة عن هيكل التخزين الداخلي أو عدد المستويات
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlatformStore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const PlatformStore = {
    /**
     * دالة مساعدة داخلية لمطابقة عناوين الدروس بمرونة عالية
     */
    _findDataByLessonKey(dataObj, lessonTitle) {
      if (!dataObj || !lessonTitle) return null;
      if (dataObj[lessonTitle]) return dataObj[lessonTitle];

      const cleanTitle = String(lessonTitle).trim();
      if (dataObj[cleanTitle]) return dataObj[cleanTitle];

      const normalize = (t) => (t || '')
        .replace(/[إأآا]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ـ/g, '')
        .replace(/[()«»"'،,\-–]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const normTarget = normalize(cleanTitle);
      const keys = Object.keys(dataObj);

      // مطابقة تامة بعد التطبيع
      for (const key of keys) {
        if (key.trim() === cleanTitle) return dataObj[key];
        const normKey = normalize(key);
        if (normKey === normTarget) return dataObj[key];
      }

      // مطابقة مرنة بالبادئات أو الاحتواء للأسماء المركبة
      if (normTarget.length >= 3) {
        for (const key of keys) {
          const normKey = normalize(key);
          if (normKey.length >= 3 && (normKey.startsWith(normTarget) || normTarget.startsWith(normKey) || normKey.includes(normTarget) || normTarget.includes(normKey))) {
            return dataObj[key];
          }
        }
      }

      return null;
    },

    /**
     * الحصول على المستوى النشط الحالي
     */
    _resolveLevelId(explicitLevelId) {
      if (explicitLevelId) return explicitLevelId;
      if (typeof window !== 'undefined' && window.appState && window.appState.level) {
        return window.appState.level;
      }
      return '3as';
    },

    /**
     * جلب مزود البيانات للمستوى (Data Provider)
     */
    _getProvider(levelId) {
      const lvl = this._resolveLevelId(levelId);
      if (typeof window !== 'undefined' && window.DataProviderRegistry) {
        return window.DataProviderRegistry.getProvider(lvl);
      }
      return null;
    },

    /**
     * ============================================================
     * واجهة الأطوار والشعب التعليمية (Stages & Branches API)
     * ============================================================
     */

    /**
     * جلب كافة الأطوار التعليمية
     */
    getStages() {
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getStages();
      }
      return [];
    },

    /**
     * جلب تعريف طور تعليمي محدد
     */
    getStage(stageId) {
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getStage(stageId);
      }
      return null;
    },

    /**
     * جلب المستويات التابعة لطور محدد
     */
    getLevelsByStage(stageId) {
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getLevelsByStage(stageId);
      }
      return [];
    },

    /**
     * جلب شعب مستوى محدد (مثلا شعب 3AS الستة)
     */
    getBranches(levelId) {
      const lvl = this._resolveLevelId(levelId);
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getBranches(lvl);
      }
      return [];
    },

    /**
     * جلب تفاصيل شعبة محددة
     */
    getBranch(levelId, branchId) {
      const lvl = this._resolveLevelId(levelId);
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getBranch(lvl, branchId);
      }
      return null;
    },

    /**
     * ============================================================
     * واجهة المستويات التعليمية (Level Access API)
     * ============================================================
     */

    /**
     * جلب كافة المستويات المسجلة في المنصة
     */
    getLevels() {
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getAllLevels();
      }
      return [];
    },

    /**
     * جلب تعريف مستوى محدد
     */
    getLevel(levelId) {
      const lvl = this._resolveLevelId(levelId);
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        return window.LevelRegistry.getLevel(lvl);
      }
      return null;
    },

    /**
     * ============================================================
     * واجهة المواد والدروس (Subjects & Lessons API)
     * ============================================================
     */

    /**
     * جلب كافة المواد لمستوى تعليمي محدد وشعبة معينة (اختياري)
     */
    getAllSubjects(levelId, branchId) {
      const lvl = this._resolveLevelId(levelId);
      if (branchId && typeof window !== 'undefined' && window.LevelRegistry) {
        const branchSubjects = window.LevelRegistry.getSubjects(lvl, branchId);
        if (branchSubjects && branchSubjects.length > 0) return branchSubjects;
      }
      const provider = this._getProvider(lvl);
      if (provider) {
        return provider.getSubjects();
      }

      // دعم احتياطي مباشر للمتغيرات القديمة في حال غياب المزود
      if (typeof window !== 'undefined') {
        if (lvl === '4am' && window.PlatformData4AM) return Object.values(window.PlatformData4AM);
        if (window.PlatformData) return Object.values(window.PlatformData);
      }
      return [];
    },

    /**
     * اسم بديل متوافق مع العقد الجديد
     */
    getSubjects(levelId, branchId) {
      return this.getAllSubjects(levelId, branchId);
    },

    /**
     * دمج بيانات التعريف الناقصة من سجل المستويات مع كائن المادة
     */
    _mergeRegistryMeta(subjObj, levelId, query) {
      if (!subjObj || typeof window === 'undefined' || !window.LevelRegistry) return subjObj;
      const targetLvl = subjObj.levelId || levelId;
      const reg = window.LevelRegistry.getSubject(targetLvl, subjObj.id || subjObj.name || query);
      if (!reg) return subjObj;
      return {
        ...subjObj,
        image: subjObj.image || reg.image || '',
        accentColor: subjObj.accentColor || reg.accentColor || '',
        coefficient: (typeof subjObj.coefficient === 'number' && subjObj.coefficient > 0) ? subjObj.coefficient : (reg.coefficient || 2),
        description: subjObj.description || reg.description || '',
        icon: subjObj.icon || reg.icon || 'book-open'
      };
    },

    /**
     * جلب مادة محددة بالمعرف أو الاسم مع مراعاة المستوى
     */
    getSubject(subjectNameOrId, levelId) {
      const lvl = this._resolveLevelId(levelId);
      const provider = this._getProvider(lvl);
      if (provider) {
        const found = provider.getSubject(subjectNameOrId);
        if (found) return this._mergeRegistryMeta(found, lvl, subjectNameOrId);
      }

      // بحث احتياطي في كافة المستويات المسجلة
      const allLevels = (typeof window !== 'undefined' && window.DataProviderRegistry)
        ? window.DataProviderRegistry.getAllLevelIds()
        : ['3as', '4am'];

      for (const otherLvl of allLevels) {
        if (otherLvl === lvl) continue;
        const otherProvider = this._getProvider(otherLvl);
        if (otherProvider) {
          const match = otherProvider.getSubject(subjectNameOrId);
          if (match) return this._mergeRegistryMeta(match, otherLvl, subjectNameOrId);
        }
      }

      // دعم احتياطي عبر تعريفات LevelRegistry إن توفر
      if (typeof window !== 'undefined' && window.LevelRegistry) {
        const regSubj = window.LevelRegistry.getSubject(lvl, subjectNameOrId);
        if (regSubj) {
          return {
            id: regSubj.id,
            levelId: lvl,
            name: regSubj.name,
            title: regSubj.name,
            legacyName: regSubj.legacyName || regSubj.name,
            coefficient: regSubj.coefficient || 2,
            accentColor: regSubj.accentColor || '',
            icon: regSubj.icon || 'book-open',
            image: regSubj.image || '',
            description: regSubj.description || '',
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

      return null;
    },

    /**
     * جلب قائمة دروس مادة محددة مع حساب الإحصائيات الفورية
     */
    getLessons(subjectName, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      if (!subj || !subj.lessons) return [];

      return subj.lessons.map(lesson => {
        const channels = this._findDataByLessonKey(subj.channelsData, lesson.title) || [];
        let actualVideoCount = 0;
        const actualTeachers = new Set();

        channels.forEach(ch => {
          const vids = (ch.videos || []).filter(v => v && v.title);
          actualVideoCount += vids.length;
          if (vids.length > 0 && ch.channel) {
            actualTeachers.add(ch.channel);
          }
        });

        const exercises = this._findDataByLessonKey(subj.exercisesData, lesson.title) || [];
        const actualExerciseCount = exercises.length;

        return {
          ...lesson,
          videos: actualVideoCount,
          teachers: actualTeachers.size,
          exercises: actualExerciseCount
        };
      });
    },

    /**
     * جلب بيانات درس محدد داخل مادة
     */
    getLesson(subjectName, lessonTitleOrId, levelId) {
      const lessons = this.getLessons(subjectName, levelId);
      if (!lessons || lessons.length === 0) return null;

      if (typeof lessonTitleOrId === 'number') {
        return lessons.find(l => l.id === lessonTitleOrId) || lessons[0];
      }
      return lessons.find(l => l.title === lessonTitleOrId || l.lessonId === lessonTitleOrId) || lessons[0];
    },

    /**
     * جلب قنوات وفيديوهات درس محدد
     */
    getLessonVideos(subjectName, lessonTitle, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      if (!subj) return [];

      const realChannels = this._findDataByLessonKey(subj.channelsData, lessonTitle);
      if (realChannels && Array.isArray(realChannels) && realChannels.length > 0) {
        return realChannels.filter(ch => ch.videos && ch.videos.length > 0);
      }
      return [];
    },

    /**
     * جلب قائمة تمارين درس محدد
     */
    getLessonExercises(subjectNameOrLessonId, lessonTitle, levelId) {
      // 1. دعم الاستدعاء المباشر بواسطة lessonId
      if (!lessonTitle && typeof subjectNameOrLessonId === 'string') {
        const lessonId = subjectNameOrLessonId.trim();
        const res = this.getLessonResources(lessonId, levelId).filter(r => r.type === 'exercise');
        if (res.length > 0) return res;

        const allSubjs = this.getAllSubjects(levelId);
        for (const s of allSubjs) {
          const l = (s.lessons || []).find(item => item.lessonId === lessonId || item.id === lessonId);
          if (l) {
            return this.getLessonExercises(s.name, l.title, s.levelId || levelId);
          }
        }
        return [];
      }

      // 2. الاستدعاء الثنائي (subjectName, lessonTitle)
      const subj = this.getSubject(subjectNameOrLessonId, levelId);
      if (!subj) return [];

      const realExercises = this._findDataByLessonKey(subj.exercisesData, lessonTitle);
      if (realExercises && Array.isArray(realExercises) && realExercises.length > 0) {
        return realExercises;
      }

      // فحص احتياطي في السجل الموحد بواسطة lessonId
      const lObj = (subj.lessons || []).find(l => l.title === lessonTitle);
      if (lObj && lObj.lessonId) {
        const regExs = this.getLessonResources(lObj.lessonId, subj.levelId || levelId).filter(r => r.type === 'exercise');
        if (regExs.length > 0) return regExs;
      }

      return [];
    },

    /**
     * ============================================================
     * سجل الموارد الموحد (Resource Registry API)
     * ============================================================
     */

    /**
     * جلب كافة الموارد المسجلة في المنصة مع دعم تصفية الطور
     */
    getAllResources(levelId) {
      const lvl = this._resolveLevelId(levelId);
      const provider = this._getProvider(lvl);
      if (provider) {
        return provider.getResources();
      }

      // بحث احتياطي
      if (typeof window !== 'undefined') {
        let all = [];
        if (window.PlatformRegistry) all = all.concat(Object.values(window.PlatformRegistry));
        if (window.PlatformRegistry4AM) all = all.concat(Object.values(window.PlatformRegistry4AM));
        return all.filter(r => r.levelId === lvl);
      }
      return [];
    },

    /**
     * جلب مورد محدد بواسطة معرفه الفريد (resourceId)
     */
    getResourceById(resourceId) {
      if (!resourceId) return null;

      // فحص عبر كافة المزودين المسجلين
      const allLevels = (typeof window !== 'undefined' && window.DataProviderRegistry)
        ? window.DataProviderRegistry.getAllLevelIds()
        : ['3as', '4am'];

      for (const lvl of allLevels) {
        const provider = this._getProvider(lvl);
        if (provider) {
          const res = provider.getResourceById(resourceId);
          if (res) return res;
        }
      }
      return null;
    },

    /**
     * جلب الموارد لمادة معينة بواسطة subjectId أو subjectName
     */
    getResourcesBySubject(subjectIdOrName, levelId) {
      if (!subjectIdOrName) return [];
      const lvl = this._resolveLevelId(levelId);
      const subj = this.getSubject(subjectIdOrName, lvl);
      const resolvedLevel = this._resolveLevelId(lvl || (subj ? subj.levelId : null));

      const queryStr = String(subjectIdOrName).trim();
      const normalize = (t) => (t || '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ـ/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const normQuery = normalize(queryStr);

      const matchSet = new Set([queryStr.toLowerCase(), normQuery]);

      if (subj) {
        if (subj.id) { matchSet.add(String(subj.id).trim().toLowerCase()); matchSet.add(normalize(subj.id)); }
        if (subj.name) { matchSet.add(String(subj.name).trim().toLowerCase()); matchSet.add(normalize(subj.name)); }
        if (subj.title) { matchSet.add(String(subj.title).trim().toLowerCase()); matchSet.add(normalize(subj.title)); }
        if (subj.legacyName) { matchSet.add(String(subj.legacyName).trim().toLowerCase()); matchSet.add(normalize(subj.legacyName)); }
      }

      if (typeof window !== 'undefined' && window.LevelRegistry) {
        const reg = window.LevelRegistry.getSubject(resolvedLevel, subjectIdOrName);
        if (reg) {
          if (reg.id) { matchSet.add(String(reg.id).trim().toLowerCase()); matchSet.add(normalize(reg.id)); }
          if (reg.name) { matchSet.add(String(reg.name).trim().toLowerCase()); matchSet.add(normalize(reg.name)); }
          if (reg.legacyName) { matchSet.add(String(reg.legacyName).trim().toLowerCase()); matchSet.add(normalize(reg.legacyName)); }
        }
      }

      // مطابقة المعرفات المتقاطعة المعروفة
      if (matchSet.has('sciences_4am') || matchSet.has('science_4am')) {
        matchSet.add('sciences_4am');
        matchSet.add('science_4am');
      }
      if (matchSet.has('arabic') || matchSet.has('arabic_3as') || matchSet.has(normalize('اللغة العربية')) || matchSet.has(normalize('اللغة العربية وآدابها'))) {
        matchSet.add('arabic');
        matchSet.add('arabic_3as');
        matchSet.add('اللغة العربية');
        matchSet.add('اللغة العربية وآدابها');
        matchSet.add(normalize('اللغة العربية'));
        matchSet.add(normalize('اللغة العربية وآدابها'));
      }

      return this.getAllResources(resolvedLevel).filter(r => {
        const rId = String(r.subjectId || '').trim().toLowerCase();
        const rName = String(r.subjectName || '').trim().toLowerCase();
        const normRId = normalize(rId);
        const normRName = normalize(rName);

        return (
          matchSet.has(rId) || 
          matchSet.has(rName) || 
          matchSet.has(normRId) || 
          matchSet.has(normRName)
        );
      });
    },

    /**
     * جلب الموارد لمادة ونوع معينين مع دعم الترتيب الزمني للامتحانات
     */
    getResourcesByType(subjectIdOrName, type, levelId) {
      const res = this.getResourcesBySubject(subjectIdOrName, levelId);
      const lvl = this._resolveLevelId(levelId);
      const sortByYearDesc = (list) => list.slice().sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));

      if (!type || type === 'all') return sortByYearDesc(res);
      const targetType = String(type).toLowerCase();
      let filtered = res.filter(r => r.type === targetType);

      if (filtered.length === 0 && targetType === 'bac' && lvl === '4am') {
        filtered = res.filter(r => r.type === 'bem');
      } else if (filtered.length === 0 && targetType === 'bem' && lvl === '3as') {
        filtered = res.filter(r => r.type === 'bac');
      }

      return sortByYearDesc(filtered);
    },

    /**
     * جلب الموارد المرتبطة بدرس محدد بواسطة lessonId
     */
    getLessonResources(lessonId, levelId) {
      if (!lessonId) return [];
      return this.getAllResources(levelId).filter(r => r.lessonId === lessonId);
    },

    /**
     * جلب مراجعات المادة
     */
    getSubjectReviews(subjectName, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      return subj ? (subj.reviews || []) : [];
    },

    /**
     * جلب ملخصات المادة
     */
    getSubjectSummaries(subjectName, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      return subj ? (subj.summaries || []) : [];
    },

    /**
     * جلب بكالوريات المادة
     */
    getSubjectBac(subjectName, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      return subj ? (subj.baccalaureate || []) : [];
    },

    /**
     * جلب امتحانات المادة
     */
    getSubjectExams(subjectName, levelId) {
      const subj = this.getSubject(subjectName, levelId);
      return subj ? (subj.exams || []) : [];
    },

    /**
     * إحصائيات المستوى الحالي
     */
    getLevelStats(levelId) {
      const lvl = this._resolveLevelId(levelId);
      const subjects = this.getAllSubjects(lvl);
      let totalLessons = 0;
      let totalVideos = 0;
      let totalExercises = 0;

      subjects.forEach(s => {
        totalLessons += (s.lessons || []).length;
        (s.lessons || []).forEach(l => {
          const vids = this.getLessonVideos(s.name, l.title, lvl);
          vids.forEach(c => { totalVideos += (c.videos || []).length; });
          const exs = this.getLessonExercises(s.name, l.title, lvl);
          totalExercises += exs.length;
        });
      });

      return {
        levelId: lvl,
        totalSubjects: subjects.length,
        totalLessons,
        totalVideos,
        totalExercises,
        totalResources: this.getAllResources(lvl).length
      };
    },

    /**
     * إحصائيات المنصة الشاملة
     */
    getGlobalStats() {
      const allLevels = (typeof window !== 'undefined' && window.DataProviderRegistry)
        ? window.DataProviderRegistry.getAllLevelIds()
        : ['3as', '4am'];

      let totalSubjects = 0;
      let totalLessons = 0;
      let totalVideos = 0;
      let totalExercises = 0;
      let totalResources = 0;

      allLevels.forEach(lvl => {
        const stats = this.getLevelStats(lvl);
        totalSubjects += stats.totalSubjects;
        totalLessons += stats.totalLessons;
        totalVideos += stats.totalVideos;
        totalExercises += stats.totalExercises;
        totalResources += stats.totalResources;
      });

      return {
        totalSubjects,
        totalLessons,
        totalVideos,
        totalExercises,
        totalResources
      };
    },

    /**
     * حفظ واسترجاع روابط الفيديو المخصصة محلياً
     */
    saveCustomVideoUrl(channel, videoTitle, url) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`yt_${channel}_${videoTitle}`, url);
      }
    },

    getCustomVideoUrl(channel, videoTitle) {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(`yt_${channel}_${videoTitle}`);
      }
      return null;
    }
  };

  return PlatformStore;
});
