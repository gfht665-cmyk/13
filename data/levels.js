/**
 * mordix_ai — سجل الأطوار والمستويات والشعب التعليمية المركزي (Stage & Level Registry)
 * مخصص حصرياً لطورين معتمدين فقط: السنة الرابعة متوسط (4AM - BEM) والثالثة ثانوي آداب وفلسفة (3AS - BAC)
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const registry = factory();
    root.LevelRegistry = registry;
    root.StageRegistry = registry;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  /**
   * تعريف الأطوار التعليمية في المنظومة الجزائرية
   */
  const STAGES = {
    "secondary": {
      id: "secondary",
      name: "الطور الثانوي",
      shortName: "ثانوي",
      stageKey: "secondary",
      durationYears: 1,
      levelIds: ["3as"],
      terminalExam: {
        id: "bac",
        name: "شهادة البكالوريا الرسمية",
        shortName: "BAC",
        yearSpan: "2008 - 2025"
      },
      description: "السنة الثالثة ثانوي — شعبة آداب وفلسفة"
    },
    "middle": {
      id: "middle",
      name: "الطور المتوسط",
      shortName: "متوسط",
      stageKey: "middle",
      durationYears: 1,
      levelIds: ["4am"],
      terminalExam: {
        id: "bem",
        name: "شهادة التعليم المتوسط الرسمية",
        shortName: "BEM",
        yearSpan: "2007 - 2025"
      },
      description: "السنة الرابعة متوسط — شهادة التعليم المتوسط"
    }
  };

  /**
   * تعريف المستويات والشعب والمواد التعليمية
   */
  const LEVELS = {
    "3as": {
      id: "3as",
      name: "السنة الثالثة ثانوي",
      shortName: "3AS",
      stage: "ثانوي",
      stageKey: "secondary",
      grade: "السنة الثالثة",
      branch: "آداب وفلسفة",
      branchKey: "arts_philo",
      defaultBranch: "arts_philo",
      badgeColor: "brand",
      totalCoefficients: 26,
      exam: {
        id: "bac",
        name: "البكالوريا الرسمية",
        shortName: "BAC",
        yearSpan: "2008 - 2025"
      },
      features: [
        "curriculum",
        "videos",
        "exercises",
        "summaries",
        "bac_archive",
        "trimester_calculator"
      ],
      resourceTypes: ["all", "bac", "summary", "exercise", "book", "video"],
      metadata: {
        datasetVersion: "3.2.0",
        schemaVersion: "2.0.0",
        lastUpdated: "2026-10-07",
        levelId: "3as"
      },
      branches: [
        {
          id: "arts_philo",
          name: "آداب وفلسفة",
          badgeColor: "brand",
          status: "active",
          totalCoefficients: 26,
          description: "الشعبة الأدبية والفكرية الرئيسية — شهادة البكالوريا"
        }
      ],
      subjects: [
        {
          id: "philosophy",
          legacyName: "الفلسفة",
          name: "الفلسفة",
          coefficient: 6,
          icon: "brain",
          accentColor: "#4f46e5",
          image: "assets/subjects/Philosophy.png",
          description: "المادة الأساسية لشعبة آداب وفلسفة — مقالات ونصوص وأطروحات"
        },
        {
          id: "arabic",
          legacyName: "اللغة العربية",
          name: "اللغة العربية وآدابها",
          coefficient: 6,
          icon: "book-open",
          accentColor: "#059669",
          image: "assets/subjects/Arabic.png",
          description: "النصوص الأدبية والبناء الفكري واللغوي والتقويم النقدي"
        },
        {
          id: "history",
          legacyName: "التاريخ والجغرافيا",
          name: "التاريخ والجغرافيا",
          coefficient: 4,
          icon: "globe",
          accentColor: "#d97706",
          image: "assets/subjects/History_Geography.png",
          description: "الشخصيات والتواريخ والخرائط والمصطلحات المنهجية"
        },
        {
          id: "islamic",
          legacyName: "العلوم الإسلامية",
          name: "العلوم الإسلامية",
          coefficient: 2,
          icon: "star",
          accentColor: "#0891b2",
          image: "assets/subjects/Islamic_Sciences.png",
          description: "القرآن والحديث ومقاصد الشريعة والمعاملات المالية"
        },
        {
          id: "french",
          legacyName: "اللغة الفرنسية",
          name: "اللغة الفرنسية",
          coefficient: 3,
          icon: "languages",
          accentColor: "#2563eb",
          image: "assets/subjects/French.png",
          description: "Le texte d'histoire, l'appel, et le texte argumentatif"
        },
        {
          id: "english",
          legacyName: "اللغة الإنجليزية",
          name: "اللغة الإنجليزية",
          coefficient: 3,
          icon: "globe-2",
          accentColor: "#7c3aed",
          image: "assets/subjects/English.png",
          description: "Ancient Civilizations, Ethics in Business, Education"
        },
        {
          id: "math",
          legacyName: "الرياضيات",
          name: "الرياضيات",
          coefficient: 2,
          icon: "calculator",
          accentColor: "#dc2626",
          image: "assets/subjects/Mathematics.png",
          description: "المتتاليات العددية، الدوال العددية، والإحصاء والاحتمالات"
        }
      ]
    },

    "4am": {
      id: "4am",
      name: "السنة الرابعة متوسط",
      shortName: "4AM",
      stage: "متوسط",
      stageKey: "middle",
      grade: "السنة الرابعة",
      branch: "التعليم المتوسط",
      branchKey: "middle_all",
      defaultBranch: "general",
      badgeColor: "emerald",
      totalCoefficients: 24,
      exam: {
        id: "bem",
        name: "شهادة التعليم المتوسط",
        shortName: "BEM",
        yearSpan: "2007 - 2025"
      },
      features: [
        "curriculum",
        "videos",
        "exercises",
        "summaries",
        "bem_archive",
        "trimester_calculator",
        "bem_calculator"
      ],
      resourceTypes: ["all", "bem", "summary", "exercise", "book", "video"],
      metadata: {
        datasetVersion: "4.1.0",
        schemaVersion: "2.0.0",
        lastUpdated: "2026-10-07",
        levelId: "4am"
      },
      branches: [
        {
          id: "general",
          name: "التعليم المتوسط العام",
          badgeColor: "emerald",
          status: "active",
          totalCoefficients: 24,
          description: "منهاج السنة الرابعة متوسط وتحضير شهادة التعليم المتوسط (BEM)"
        }
      ],
      subjects: [
        {
          id: "arabic_4am",
          legacyName: "اللغة العربية",
          name: "اللغة العربية",
          coefficient: 5,
          icon: "book-open",
          accentColor: "#059669",
          image: "assets/subjects/Arabic.png",
          description: "قواعد اللغة، التعبير والوضعية الإدماجية لشهادة BEM"
        },
        {
          id: "math_4am",
          legacyName: "الرياضيات",
          name: "الرياضيات",
          coefficient: 4,
          icon: "calculator",
          accentColor: "#dc2626",
          image: "assets/subjects/Mathematics.png",
          description: "الحساب الحرفي، طاليس، فيثاغورس، المعالم والدوال"
        },
        {
          id: "french_4am",
          legacyName: "اللغة الفرنسية",
          name: "اللغة الفرنسية",
          coefficient: 3,
          icon: "languages",
          accentColor: "#2563eb",
          image: "assets/subjects/French.png",
          description: "Textes argumentatifs, lexique et syntaxe BEM"
        },
        {
          id: "english_4am",
          legacyName: "اللغة الإنجليزية",
          name: "اللغة الإنجليزية",
          coefficient: 2,
          icon: "globe-2",
          accentColor: "#7c3aed",
          image: "assets/subjects/English.png",
          description: "Universal landmarks, outstanding figures, citizenship"
        },
        {
          id: "science_4am",
          legacyName: "علوم الطبيعة والحياة",
          name: "علوم الطبيعة والحياة",
          coefficient: 2,
          icon: "microscope",
          accentColor: "#16a34a",
          image: "assets/subjects/Natural_Sciences.png",
          description: "التغذية عند الإنسان، التنسيق الوظيفي والوراثة"
        },
        {
          id: "physics_4am",
          legacyName: "العلوم الفيزيائية",
          name: "العلوم الفيزيائية والتكنولوجيا",
          coefficient: 2,
          icon: "atom",
          accentColor: "#0284c7",
          image: "assets/subjects/Physics.png",
          description: "المادة وتحولاتها، الظواهر الكهربائية والميكانيكية"
        },
        {
          id: "islamic_4am",
          legacyName: "التربية الإسلامية",
          name: "التربية الإسلامية",
          coefficient: 2,
          icon: "star",
          accentColor: "#0891b2",
          image: "assets/subjects/Islamic_Education.png",
          description: "القرآن الكريم، العقيدة الإسلامية والأخلاق والآداب"
        },
        {
          id: "history_geography_4am",
          legacyName: "التاريخ والجغرافيا",
          name: "التاريخ والجغرافيا",
          coefficient: 3,
          icon: "globe",
          accentColor: "#d97706",
          image: "assets/subjects/History_Geography.png",
          description: "تاريخ الجزائر والثورة التحريرية، جغرافيا الجزائر والسكان"
        },
        {
          id: "civics_4am",
          legacyName: "التربية المدنية",
          name: "التربية المدنية",
          coefficient: 1,
          icon: "shield",
          accentColor: "#64748b",
          image: "assets/subjects/Civic_Education.png",
          description: "الصلح والقضاء، الدستور والمؤسسات الدستورية"
        }
      ]
    }
  };

  /**
   * واجهة إدارة سجل الأطوار والمستويات والشعب المركزية
   */
  const LevelRegistry = {
    /**
     * جلب المستويات النشطة والمفعلة فقط
     */
    getActiveLevels() {
      return Object.values(LEVELS).filter(l => l.status !== "template");
    },
    /**
     * ============================================================
     * واجهة الأطوار التعليمية (Stage Management API)
     * ============================================================
     */

    /**
     * جلب كافة الأطوار التعليمية المسجلة
     */
    getStages() {
      return Object.values(STAGES);
    },

    /**
     * جلب معرفات كافة الأطوار
     */
    getStageIds() {
      return Object.keys(STAGES);
    },

    /**
     * جلب تفاصيل طور تعليمي محدد
     */
    getStage(stageId) {
      if (!stageId) return STAGES["secondary"];
      return STAGES[stageId] || null;
    },

    /**
     * جلب المستويات التابعة لطور محدد
     */
    getLevelsByStage(stageId) {
      const stage = this.getStage(stageId);
      if (!stage || !stage.levelIds) return [];
      return stage.levelIds
        .map(id => this.getLevel(id))
        .filter(Boolean);
    },

    /**
     * تسجيل طور تعليمي جديد ديناميكيا
     */
    registerStage(stageDef) {
      if (!stageDef || !stageDef.id) {
        throw new Error("Invalid StageDefinition: 'id' is required");
      }
      STAGES[stageDef.id] = {
        ...stageDef,
        levelIds: stageDef.levelIds || []
      };
      return STAGES[stageDef.id];
    },

    /**
     * ============================================================
     * واجهة الشعب التعليمية (Branches API)
     * ============================================================
     */

    /**
     * جلب كافة الشعب لمستوى معين (مثلا لـ 3AS ترجع الـ 6 شعب)
     */
    getBranches(levelId) {
      const level = this.getLevel(levelId);
      return (level && level.branches) ? level.branches : [];
    },

    /**
     * جلب تفاصيل شعبة محددة داخل مستوى
     */
    getBranch(levelId, branchId) {
      const branches = this.getBranches(levelId);
      if (!branches || branches.length === 0) return null;
      if (!branchId) return branches[0];

      const cleanId = String(branchId).trim();
      return branches.find(b => b.id === cleanId || b.name === cleanId) || null;
    },

    /**
     * تسجيل شعبة جديدة داخل مستوى تعليمي
     */
    registerBranch(levelId, branchDef) {
      const level = this.getLevel(levelId);
      if (!level) {
        throw new Error("Cannot register branch: level not found: " + levelId);
      }
      if (!branchDef || !branchDef.id) {
        throw new Error("Invalid BranchDefinition: 'id' is required");
      }
      if (!level.branches) level.branches = [];
      const existingIdx = level.branches.findIndex(b => b.id === branchDef.id);
      if (existingIdx >= 0) {
        level.branches[existingIdx] = { ...level.branches[existingIdx], ...branchDef };
      } else {
        level.branches.push(branchDef);
      }
      return branchDef;
    },

    /**
     * ============================================================
     * واجهة المستويات التعليمية (Level Access API)
     * ============================================================
     */

    /**
     * جلب كافة المستويات المسجلة كقائمة كائنات
     */
    getAllLevels() {
      return Object.values(LEVELS);
    },

    /**
     * جلب معرفات كافة المستويات
     */
    getAllLevelIds() {
      return Object.keys(LEVELS);
    },

    /**
     * جلب تعريف مستوى محدد
     */
    getLevel(levelId) {
      if (!levelId) return LEVELS["3as"];
      return LEVELS[levelId] || null;
    },

    /**
     * التحقق من وجود مستوى
     */
    hasLevel(levelId) {
      return !!(levelId && LEVELS[levelId]);
    },

    /**
     * جلب كافة المواد لمستوى معين وشعبة معينة
     * في حال عدم تمرير الشعبة، تعاد مواد الشعبة الافتراضية / النشطة
     */
    getSubjects(levelId, branchId) {
      const level = this.getLevel(levelId);
      if (!level) return [];
      
      // إذا حددت الشعبة وكانت تملك موادها المخصصة
      if (branchId && level.branches) {
        const targetBranch = level.branches.find(b => b.id === branchId || b.name === branchId);
        if (targetBranch && targetBranch.subjects && targetBranch.subjects.length > 0) {
          return targetBranch.subjects;
        }
      }
      return level.subjects || [];
    },

    /**
     * جلب تعريف مادة محددة داخل مستوى
     */
    getSubject(levelId, subjectIdOrName, branchId) {
      const subjects = this.getSubjects(levelId, branchId);
      if (!subjects || subjects.length === 0) return null;
      if (!subjectIdOrName) return subjects[0];

      const cleanQuery = String(subjectIdOrName).trim();
      const normalize = (t) => (t || '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ـ/g, '').replace(/\s+/g, ' ').trim();
      const normQuery = normalize(cleanQuery);

      return subjects.find(s => {
        if (!s) return false;
        if (s.id === cleanQuery || s.name === cleanQuery || s.legacyName === cleanQuery) return true;
        // مطابقة الأسماء المعيارية مع إزالة التشكيل واختلافات الهمزة
        if (normalize(s.name) === normQuery || normalize(s.legacyName) === normQuery) return true;
        // دعم بادئات التسمية (مثل "اللغة العربية وآدابها" مع "اللغة العربية")
        if (normalize(s.name).startsWith(normQuery) || normQuery.startsWith(normalize(s.name))) return true;
        // دعم تحويل المعرفات المفردة والجمع
        if ((s.id === 'science_4am' || s.id === 'sciences_4am') && (cleanQuery === 'science_4am' || cleanQuery === 'sciences_4am')) return true;
        if ((s.id === 'arabic' || s.id === 'arabic_3as') && (cleanQuery === 'arabic' || cleanQuery === 'arabic_3as')) return true;
        if ((s.id === 'math' || s.id === 'mathematics' || s.id === 'math_3as') && (cleanQuery === 'math' || cleanQuery === 'mathematics' || cleanQuery === 'math_3as')) return true;
        return false;
      }) || null;
    },

    /**
     * جلب ميزات مستوى محدد
     */
    getFeatures(levelId) {
      const level = this.getLevel(levelId);
      return level ? level.features : [];
    },

    /**
     * فحص هل يدعم المستوى ميزة محددة
     */
    hasFeature(levelId, featureName) {
      const features = this.getFeatures(levelId);
      return features.includes(featureName);
    },

    /**
     * تسجيل مستوى جديد ديناميكيا (Data-Driven Extensibility)
     */
    registerLevel(levelDef) {
      if (!levelDef || !levelDef.id) {
        throw new Error("Invalid LevelDefinition: 'id' is required");
      }
      LEVELS[levelDef.id] = {
        ...levelDef,
        branches: levelDef.branches || [],
        subjects: levelDef.subjects || [],
        features: levelDef.features || [],
        metadata: levelDef.metadata || {
          datasetVersion: "1.0.0",
          schemaVersion: "2.0.0",
          lastUpdated: new Date().toISOString().split('T')[0],
          levelId: levelDef.id
        }
      };

      // ربطه بالطور إن حدد
      if (levelDef.stageKey && STAGES[levelDef.stageKey]) {
        if (!STAGES[levelDef.stageKey].levelIds.includes(levelDef.id)) {
          STAGES[levelDef.stageKey].levelIds.push(levelDef.id);
        }
      }

      return LEVELS[levelDef.id];
    },

    /**
     * إزالة مستوى مسجل (للاختبارات فقط)
     */
    unregisterLevel(levelId) {
      if (LEVELS[levelId]) {
        const lvl = LEVELS[levelId];
        if (lvl.stageKey && STAGES[lvl.stageKey]) {
          STAGES[lvl.stageKey].levelIds = STAGES[lvl.stageKey].levelIds.filter(id => id !== levelId);
        }
        delete LEVELS[levelId];
        return true;
      }
      return false;
    }
  };

  return LevelRegistry;
});
