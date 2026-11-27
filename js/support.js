/**
 * mordix_ai — ودجت الدعم والتواصل عبر واتساب (Support & WhatsApp Widget)
 * بدون أي إيموجيات (Zero Emojis)
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'mordix_whatsapp_dismissed';
  var _tooltipOpen = false;
  var _dismissed = false;

  function getTooltipEl() { return document.getElementById('whatsapp-tooltip'); }
  function getBadgeEl()   { return document.querySelector('.whatsapp-fab-badge'); }

  function openWhatsappTooltip() {
    var t = getTooltipEl();
    if (!t) return;
    t.classList.add('is-open');
    _tooltipOpen = true;
    var badge = getBadgeEl();
    if (badge) badge.classList.add('hidden');
  }

  function closeWhatsappTooltip() {
    var t = getTooltipEl();
    if (!t) return;
    t.classList.remove('is-open');
    _tooltipOpen = false;
    _dismissed = true;
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch(e) {}
  }
  window.closeWhatsappTooltip = closeWhatsappTooltip;

  function toggleWhatsappTooltip() {
    if (_tooltipOpen) {
      closeWhatsappTooltip();
    } else {
      openWhatsappTooltip();
    }
  }
  window.toggleWhatsappTooltip = toggleWhatsappTooltip;

  function trackWhatsappClick() {
    setTimeout(closeWhatsappTooltip, 300);
  }
  window.trackWhatsappClick = trackWhatsappClick;

  // إغلاق عند النقر خارج البطاقة
  document.addEventListener('click', function (e) {
    if (!_tooltipOpen) return;
    var container = document.getElementById('whatsapp-float');
    if (container && !container.contains(e.target)) {
      closeWhatsappTooltip();
    }
  });

  // فتح تلقائي بعد 4 ثوانٍ من تحميل الصفحة
  window.addEventListener('load', function () {
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch(e) {}
    setTimeout(function () {
      if (!_dismissed && !_tooltipOpen) {
        openWhatsappTooltip();
      }
    }, 4000);
  });

})();
