/**
 * mordix_ai — خدمة مشغل الفيديو ومعالجة وسائط يوتيوب (Video & YouTube Player Service)
 * مستقلة تماماً عن تفاصيل المناهج والمستويات والـ DOM العام
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VideoPlayerService = factory();
    root.extractYouTubeId = root.VideoPlayerService.extractYouTubeId;
    root.buildYouTubeEmbedUrl = root.VideoPlayerService.buildYouTubeEmbedUrl;
    root.resolveVideoUrls = root.VideoPlayerService.resolveVideoUrls;
    root.handleYouTubePlayerError = root.VideoPlayerService.handlePlayerError;
    root.destroyCurrentVideoPlayer = root.VideoPlayerService.destroyPlayer;
    root.resetPlayerFrames = root.VideoPlayerService.resetFrames;
    root.playYouTubeEmbed = root.VideoPlayerService.playEmbed;
    root.promptCustomYouTubeUrl = root.VideoPlayerService.promptCustomUrl;
    root.initYouTubeErrorListener = root.VideoPlayerService.initErrorListener;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

  const VideoPlayerService = {
    /**
     * استخراج معرّف يوتيوب (11 حرفاً) من أي رابط أو نص
     */
    extractYouTubeId(url) {
      if (!url) return null;
      const cleanUrl = String(url).trim();

      // حظر روابط البحث
      if (cleanUrl.includes('search_query=') || cleanUrl.includes('results?') || cleanUrl.includes('google.com/search')) {
        return null;
      }

      // معرّف مباشر
      if (YOUTUBE_ID_REGEX.test(cleanUrl)) return cleanUrl;

      // استخراج من مختلف صيغ يوتيوب
      const match = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
      return match ? match[1] : null;
    },

    /**
     * التحقق من سلامة معرّف يوتيوب
     */
    validateVideoId(id) {
      return typeof id === 'string' && YOUTUBE_ID_REGEX.test(id.trim());
    },

    /**
     * بناء رابط التضمين المعتمد المتوافق مع GitHub Pages وتفادي Error 153
     */
    buildYouTubeEmbedUrl(videoId, options = {}) {
      const cleanId = this.extractYouTubeId(videoId);
      if (!cleanId) return '';

      const queryParts = [
        'enablejsapi=1',
        'rel=0',
        'playsinline=1'
      ];

      if (options.autoplay !== undefined) {
        queryParts.push(`autoplay=${options.autoplay ? '1' : '0'}`);
      }

      if (typeof window !== 'undefined' && window.location) {
        const origin = window.location.origin;
        const protocol = window.location.protocol;
        if ((protocol === 'http:' || protocol === 'https:') && origin && origin !== 'null') {
          queryParts.push(`origin=${encodeURIComponent(origin)}`);
          if (window.location.href) {
            queryParts.push(`widget_referrer=${encodeURIComponent(window.location.href)}`);
          }
        }
      }

      return `https://www.youtube.com/embed/${cleanId}?${queryParts.join('&')}`;
    },

    /**
     * حل الروابط المباشرة والتضمين لكائن فيديو
     */
    resolveVideoUrls(vid, channel, customUrlLookup = null) {
      if (!vid) return { watchUrl: '', embedUrl: '', youtubeId: null, source: 'unresolved' };

      // 1. فحص رابط مخصص محفوظ
      let saved = null;
      if (typeof customUrlLookup === 'function') {
        saved = customUrlLookup(channel, vid.title);
      } else if (typeof window !== 'undefined' && window.PlatformStore) {
        saved = window.PlatformStore.getCustomVideoUrl(channel, vid.title);
      }

      if (saved) {
        const customId = this.extractYouTubeId(saved);
        if (customId) {
          return {
            watchUrl: `https://www.youtube.com/watch?v=${customId}`,
            embedUrl: this.buildYouTubeEmbedUrl(customId, { autoplay: 1 }),
            youtubeId: customId,
            source: 'custom'
          };
        }
      }

      // 2. فحص المعرّفات المباشرة
      const candidate = vid.youtubeId || vid.videoId || (vid.id && YOUTUBE_ID_REGEX.test(vid.id) ? vid.id : null);
      const cleanId = this.extractYouTubeId(candidate) || this.extractYouTubeId(vid.url) || this.extractYouTubeId(vid.sourceUrl);

      if (cleanId) {
        return {
          watchUrl: `https://www.youtube.com/watch?v=${cleanId}`,
          embedUrl: this.buildYouTubeEmbedUrl(cleanId, { autoplay: 1 }),
          youtubeId: cleanId,
          source: 'direct-id'
        };
      }

      return {
        watchUrl: '',
        embedUrl: '',
        youtubeId: null,
        source: 'unresolved'
      };
    },

    /**
     * إيقاف وتدمير المشغل الحالي
     */
    destroyPlayer() {
      if (typeof document === 'undefined') return;
      const iframe = document.getElementById('youtube-iframe-player');
      if (iframe) {
        iframe.src = 'about:blank';
      }
    },

    /**
     * إعادة ضبط إطارات المشغل
     */
    resetFrames() {
      if (typeof document === 'undefined') return;
      const embedFrame = document.getElementById('video-embed-frame');
      const previewFrame = document.getElementById('video-preview-frame');
      const fallbackEl = document.getElementById('video-error-fallback');
      const iframe = document.getElementById('youtube-iframe-player');

      if (iframe) iframe.src = 'about:blank';
      if (embedFrame) embedFrame.classList.add('hidden');
      if (previewFrame) previewFrame.classList.add('hidden');
      if (fallbackEl) fallbackEl.classList.add('hidden');
    },

    /**
     * تشغيل الفيديو عبر الإطار المضمن
     */
    playEmbed() {
      if (typeof document === 'undefined') return;
      const embedFrame = document.getElementById('video-embed-frame');
      const previewFrame = document.getElementById('video-preview-frame');
      const fallbackEl = document.getElementById('video-error-fallback');
      const iframe = document.getElementById('youtube-iframe-player');

      const targetUrl = (window.appState && window.appState.currentEmbedUrl) || '';
      if (!targetUrl || targetUrl === 'about:blank') {
        this.handlePlayerError(2);
        return;
      }

      if (previewFrame) previewFrame.classList.add('hidden');
      if (fallbackEl) fallbackEl.classList.add('hidden');

      if (embedFrame) embedFrame.classList.remove('hidden');
      if (iframe) iframe.src = targetUrl;
    },

    /**
     * فتح نافذة إدخال رابط مخصص
     */
    promptCustomUrl() {
      if (typeof window === 'undefined' || !window.prompt) return;
      const current = (window.appState && window.appState.currentYouTubeUrl) || '';
      const entered = window.prompt('أدخل رابط فيديو YouTube المعتمد لهذا الدرس (مثال: https://www.youtube.com/watch?v=...):', current);

      if (entered && entered.trim()) {
        const id = this.extractYouTubeId(entered);
        if (id) {
          const directUrl = `https://www.youtube.com/watch?v=${id}`;
          const embedUrl = this.buildYouTubeEmbedUrl(id, { autoplay: 1 });

          if (window.appState) {
            window.appState.currentYouTubeUrl = directUrl;
            window.appState.currentEmbedUrl = embedUrl;
          }

          if (window.PlatformStore && window.appState) {
            window.PlatformStore.saveCustomVideoUrl(window.appState.currentChannel, window.appState.currentVideo, directUrl);
          }

          this.playEmbed();
        } else {
          alert('الرابط المدخل غير صالح. يرجى التأكد من نسخ رابط فيديو صحيح من YouTube.');
        }
      }
    },

    /**
     * معالجة أخطاء يوتيوب وعرض شاشة البديل
     */
    handlePlayerError(errorCode) {
      if (typeof document === 'undefined') return;
      const fallbackEl = document.getElementById('video-error-fallback');
      const embedFrame = document.getElementById('video-embed-frame');
      const previewFrame = document.getElementById('video-preview-frame');
      const errorTitleEl = document.getElementById('video-error-title');
      const errorDescEl = document.getElementById('video-error-desc');
      const externalBtn = document.getElementById('video-error-external-btn');

      if (!fallbackEl) return;

      let title = 'تعذر تشغيل الفيديو داخل المشغل';
      let desc = 'يقيد مشغل YouTube التضمين المباشر لهذا الفيديو عبر هذا البروتوكول. يمكنك مشاهدته مباشرة عبر الرابط الرسمي.';

      if (errorCode === 153) {
        title = 'خطأ في إعدادات مشغل الفيديو (Error 153)';
        desc = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:')
          ? 'للاختبار المحلي استخدم خادم HTTP محلي. أما النسخة النهائية فتعمل وتُشغّل الفيديوهات مباشرة عبر GitHub Pages.'
          : 'حدث قيد على ترويسة المشغل أو سياسة الأمان (Error 153). يرجى فتح الفيديو مباشرة عبر الرابط المرفق.';
      } else if (errorCode === 101 || errorCode === 150) {
        title = `تضمين الفيديو محظور (Error ${errorCode})`;
        desc = 'قام ناشر هذا المقطع أو القناة بحظر تشغيل الفيديو خارج موقع YouTube. يمكنك متابعة المشاهدة مباشرة عبر الرابط الرسمي.';
      } else if (errorCode === 100) {
        title = 'الفيديو غير متاح (Error 100)';
        desc = 'هذا المقطع تم حذفه أو ضبطه كخاص على YouTube.';
      } else if (errorCode === 2 || errorCode === 5) {
        title = `معاملات الفيديو غير صالحة (Error ${errorCode})`;
        desc = 'معاملات رابط الفيديو غير صحيحة أو لم يتم تعيين معرّف فيديو معتمد لهذا الدرس.';
      }

      if (errorTitleEl) errorTitleEl.textContent = title;
      if (errorDescEl) errorDescEl.textContent = desc;
      if (externalBtn && window.appState) {
        externalBtn.href = window.appState.currentYouTubeUrl || '#';
      }

      if (embedFrame) embedFrame.classList.add('hidden');
      if (previewFrame) previewFrame.classList.add('hidden');
      fallbackEl.classList.remove('hidden');
    },

    /**
     * الاستماع لرسائل المشغل عبر postMessage
     */
    initErrorListener() {
      if (typeof window === 'undefined' || !window.addEventListener) return;
      window.addEventListener('message', (event) => {
        if (!event.origin || (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))) {
          return;
        }

        let payload = event.data;
        if (typeof payload === 'string') {
          try {
            payload = JSON.parse(payload);
          } catch (e) {
            return;
          }
        }

        if (!payload) return;

        if (payload.event === 'onError' && typeof payload.info !== 'undefined') {
          this.handlePlayerError(Number(payload.info));
        } else if (payload.info && typeof payload.info === 'number' && [153, 100, 101, 150, 2, 5].includes(payload.info)) {
          this.handlePlayerError(payload.info);
        }
      });
    }
  };

  VideoPlayerService.initErrorListener();

  return VideoPlayerService;
});
