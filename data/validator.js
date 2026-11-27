/**
 * mordix_ai — مدقق سلامة البيانات والمخططات (Data Schema & Integrity Validator)
 * يفحص التناسق بين المستويات، المواد، الدروس، الفيديوهات، والموارد
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DataValidator = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
  const VALID_RESOURCE_TYPES = new Set([
    'all', 'video', 'lesson', 'exercise', 'summary', 
    'revision', 'exam', 'bac', 'bem', 'document', 'pdf', 'book', 'other'
  ]);

  const DataValidator = {
    /**
     * التحقق الشامل من سجل مستوى وبياناته
     */
    validateLevel(levelDef, rawLevelData, rawRegistryData) {
      const errors = [];
      const warnings = [];

      if (!levelDef || !levelDef.id) {
        errors.push("LevelDefinition is null or missing 'id'");
        return { isValid: false, errors, warnings };
      }

      const levelId = levelDef.id;

      // 1. فحص بيانات المستوى الأساسية
      if (!levelDef.name) errors.push(`Level '${levelId}': missing name`);
      if (!levelDef.subjects || !Array.isArray(levelDef.subjects) || levelDef.subjects.length === 0) {
        errors.push(`Level '${levelId}': subjects array is empty or invalid`);
      }

      // 2. فحص المواد والمعاملات
      const subjectIds = new Set();
      if (Array.isArray(levelDef.subjects)) {
        levelDef.subjects.forEach(sub => {
          if (!sub.id) {
            errors.push(`Level '${levelId}': subject missing 'id'`);
          } else if (subjectIds.has(sub.id)) {
            errors.push(`Level '${levelId}': duplicate subject id '${sub.id}'`);
          } else {
            subjectIds.add(sub.id);
          }

          if (typeof sub.coefficient !== 'number' || sub.coefficient <= 0) {
            warnings.push(`Level '${levelId}', Subject '${sub.id}': invalid or non-positive coefficient`);
          }
        });
      }

      // 3. فحص الدروس والفيديوهات في بيانات المواد
      if (rawLevelData && typeof rawLevelData === 'object') {
        Object.keys(rawLevelData).forEach(subKey => {
          const subObj = rawLevelData[subKey];
          if (!subObj) return;

          const lessons = subObj.lessons || [];
          const channels = subObj.channelsData || {};
          const lessonTitles = new Set();

          lessons.forEach(lesson => {
            const lTitle = typeof lesson === 'string' ? lesson : (lesson.title || lesson.name);
            if (!lTitle) {
              warnings.push(`Level '${levelId}', Subject '${subKey}': found empty lesson title`);
            } else {
              lessonTitles.add(lTitle.trim());
            }
          });

          // فحص الفيديوهات ومعرفات يوتيوب
          Object.keys(channels).forEach(channelName => {
            const lessonsMap = channels[channelName] || {};
            Object.keys(lessonsMap).forEach(lessonKey => {
              const videoList = lessonsMap[lessonKey] || [];
              if (!Array.isArray(videoList)) return;

              videoList.forEach(vid => {
                const vidTitle = typeof vid === 'string' ? vid : (vid.title || vid.name);
                const vidId = typeof vid === 'object' ? (vid.videoId || vid.id) : null;

                if (vidId && !YOUTUBE_ID_REGEX.test(vidId)) {
                  warnings.push(`Level '${levelId}', Subject '${subKey}': invalid 11-char YouTube ID '${vidId}' in video '${vidTitle}'`);
                }
              });
            });
          });
        });
      }

      // 4. فحص الموارد والامتحانات في السجل
      if (rawRegistryData && Array.isArray(rawRegistryData)) {
        const resourceIds = new Set();
        rawRegistryData.forEach(res => {
          if (!res.id) {
            warnings.push(`Level '${levelId}': resource missing 'id'`);
          } else if (resourceIds.has(res.id)) {
            warnings.push(`Level '${levelId}': duplicate resource id '${res.id}'`);
          } else {
            resourceIds.add(res.id);
          }

          if (res.type && !VALID_RESOURCE_TYPES.has(res.type.toLowerCase())) {
            warnings.push(`Level '${levelId}', Resource '${res.id}': unexpected resource type '${res.type}'`);
          }

          if (!res.url && !res.file && !res.externalUrl) {
            warnings.push(`Level '${levelId}', Resource '${res.id}': missing URL or download target`);
          }
        });
      }

      return {
        levelId,
        isValid: errors.length === 0,
        errors,
        warnings,
        stats: {
          subjectsCount: subjectIds.size,
          resourcesCount: rawRegistryData && Array.isArray(rawRegistryData) ? rawRegistryData.length : 0
        }
      };
    },

    /**
     * فحص صلاحية معرف يوتيوب
     */
    isValidYouTubeId(id) {
      return typeof id === 'string' && YOUTUBE_ID_REGEX.test(id.trim());
    }
  };

  return DataValidator;
});
