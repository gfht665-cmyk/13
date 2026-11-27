/**
 * mordix_ai — خدمة تتبع التقدم الدراسي والمفضلة (Student Progress & Bookmarks Service)
 * تحفظ إنجاز الدروس والفيديوهات المشاهدة والمحفوظات محلياً في المتصفح
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.StudentProgress = exports;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const STORAGE_KEY = 'mordix_ai_progress_v1';

  function defaultData() {
    return {
      completedLessons: {},
      watchedVideos: {},
      bookmarks: [],
      lastActivity: null,
      focusSessions: 0
    };
  }

  function loadData() {
    try {
      if (typeof localStorage === 'undefined') return defaultData();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      return {
        completedLessons: (parsed && parsed.completedLessons) || {},
        watchedVideos: (parsed && parsed.watchedVideos) || {},
        bookmarks: Array.isArray(parsed && parsed.bookmarks) ? parsed.bookmarks : [],
        lastActivity: (parsed && parsed.lastActivity) || null,
        focusSessions: Number(parsed && parsed.focusSessions) || 0
      };
    } catch (e) {
      return defaultData();
    }
  }

  function saveData(data) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {}
  }

  function lessonKey(levelId, subjectName, lessonTitle) {
    return `${levelId || '3as'}::${(subjectName || '').trim()}::${(lessonTitle || '').trim()}`;
  }

  function videoKey(levelId, subjectName, lessonTitle, videoTitle) {
    return `${levelId || '3as'}::${(subjectName || '').trim()}::${(lessonTitle || '').trim()}::${(videoTitle || '').trim()}`;
  }

  function resolveSubjectName(subjectNameOrId, levelId) {
    if (!subjectNameOrId) return '';
    if (typeof window !== 'undefined' && window.PlatformStore) {
      const subj = window.PlatformStore.getSubject(subjectNameOrId, levelId);
      if (subj && subj.name) return subj.name;
    }
    return String(subjectNameOrId).trim();
  }

  const StudentProgress = {
    STORAGE_KEY,

    isLessonCompleted(levelId, subjectName, lessonTitle) {
      if (!lessonTitle) return false;
      const data = loadData();
      const resolvedSubj = resolveSubjectName(subjectName, levelId);
      return !!(data.completedLessons[lessonKey(levelId, resolvedSubj, lessonTitle)] ||
                data.completedLessons[lessonKey(levelId, subjectName, lessonTitle)]);
    },

    toggleLessonCompleted(levelId, subjectName, lessonTitle) {
      if (!lessonTitle) return false;
      const data = loadData();
      const resolvedSubj = resolveSubjectName(subjectName, levelId);
      const k = lessonKey(levelId, resolvedSubj, lessonTitle);
      if (data.completedLessons[k]) {
        delete data.completedLessons[k];
        saveData(data);
        return false;
      }
      data.completedLessons[k] = Date.now();
      saveData(data);
      return true;
    },

    isVideoWatched(levelId, subjectName, lessonTitle, videoTitle) {
      if (!videoTitle) return false;
      const data = loadData();
      const resolvedSubj = resolveSubjectName(subjectName, levelId);
      return !!(data.watchedVideos[videoKey(levelId, resolvedSubj, lessonTitle, videoTitle)] ||
                data.watchedVideos[videoKey(levelId, subjectName, lessonTitle, videoTitle)]);
    },

    markVideoWatched(levelId, subjectName, lessonTitle, videoTitle) {
      if (!videoTitle) return false;
      const data = loadData();
      const resolvedSubj = resolveSubjectName(subjectName, levelId);
      const k = videoKey(levelId, resolvedSubj, lessonTitle, videoTitle);
      data.watchedVideos[k] = Date.now();
      saveData(data);
      return true;
    },

    toggleVideoWatched(levelId, subjectName, lessonTitle, videoTitle) {
      if (!videoTitle) return false;
      const data = loadData();
      const resolvedSubj = resolveSubjectName(subjectName, levelId);
      const k = videoKey(levelId, resolvedSubj, lessonTitle, videoTitle);
      if (data.watchedVideos[k]) {
        delete data.watchedVideos[k];
        saveData(data);
        return false;
      }
      data.watchedVideos[k] = Date.now();
      saveData(data);
      return true;
    },

    isBookmarked(kind, id) {
      if (!id) return false;
      const data = loadData();
      return data.bookmarks.some(b => b.kind === kind && b.id === id);
    },

    toggleBookmark(item) {
      if (!item || !item.id || !item.kind) return false;
      const data = loadData();
      const idx = data.bookmarks.findIndex(b => b.kind === item.kind && b.id === item.id);
      if (idx >= 0) {
        data.bookmarks.splice(idx, 1);
        saveData(data);
        return false;
      }
      data.bookmarks.unshift({
        id: item.id,
        kind: item.kind,
        level: item.level || '3as',
        subject: resolveSubjectName(item.subject || '', item.level || '3as'),
        title: item.title || '',
        resourceId: item.resourceId || null,
        savedAt: Date.now()
      });
      if (data.bookmarks.length > 100) {
        data.bookmarks = data.bookmarks.slice(0, 100);
      }
      saveData(data);
      return true;
    },

    getBookmarks(levelId = null) {
      const data = loadData();
      if (!levelId) return data.bookmarks;
      return data.bookmarks.filter(b => b.level === levelId);
    },

    recordActivity(activityObj) {
      if (!activityObj) return null;
      const data = loadData();
      data.lastActivity = {
        level: activityObj.level || '3as',
        subject: resolveSubjectName(activityObj.subject || '', activityObj.level || '3as'),
        lesson: activityObj.lesson || '',
        video: activityObj.video || '',
        channel: activityObj.channel || '',
        resourceId: activityObj.resourceId || '',
        resourceTitle: activityObj.resourceTitle || '',
        screen: activityObj.screen || 'hub',
        timestamp: Date.now()
      };
      saveData(data);
      return data.lastActivity;
    },

    getLastActivity(levelId = null) {
      const data = loadData();
      if (!data.lastActivity) return null;
      if (levelId && data.lastActivity.level !== levelId) return null;
      return data.lastActivity;
    },

    getSubjectProgress(levelId, subjectName) {
      const lvl = levelId || '3as';
      const resolvedSubj = resolveSubjectName(subjectName, lvl);
      const lessons = (typeof window !== 'undefined' && window.PlatformStore)
        ? window.PlatformStore.getLessons(resolvedSubj || subjectName, lvl)
        : [];
      const total = lessons.length;
      const data = loadData();

      let completed = 0;
      lessons.forEach(l => {
        if (data.completedLessons[lessonKey(lvl, resolvedSubj, l.title)]) {
          completed++;
        }
      });

      const prefix = `${lvl}::${resolvedSubj}::`;
      const watchedVideos = Object.keys(data.watchedVideos).filter(k => k.startsWith(prefix)).length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

      return { completed, total, percent, watchedVideos };
    },

    getLevelProgress(levelId) {
      const lvl = levelId || '3as';
      const subjects = (typeof window !== 'undefined' && window.PlatformStore)
        ? window.PlatformStore.getAllSubjects(lvl)
        : [];
      const data = loadData();

      let totalLessons = 0;
      let completedLessons = 0;

      subjects.forEach(s => {
        const sProg = this.getSubjectProgress(lvl, s.name);
        totalLessons += sProg.total;
        completedLessons += sProg.completed;
      });

      const prefix = `${lvl}::`;
      const watchedVideos = Object.keys(data.watchedVideos).filter(k => k.startsWith(prefix)).length;
      const bookmarksCount = data.bookmarks.filter(b => b.level === lvl).length;
      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
        completedLessons,
        totalLessons,
        percent,
        watchedVideos,
        bookmarksCount,
        focusSessions: data.focusSessions || 0
      };
    },

    incrementFocusSessions() {
      const data = loadData();
      data.focusSessions = (Number(data.focusSessions) || 0) + 1;
      saveData(data);
      return data.focusSessions;
    },

    getFocusSessions() {
      return loadData().focusSessions || 0;
    },

    resetProgress() {
      saveData(defaultData());
    }
  };

  return StudentProgress;
});
