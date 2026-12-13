/* 星拾官网 · 页面通用行为：版本号填充、复制直链、当前年份。 */

(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    // 年份
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    // 版本号：任何 [data-ver="pc|android"] 都填成最新版本，[data-ver-date] 填发布日
    if (window.XS) {
      window.XS.latestAll().then(function (info) {
        ['pc', 'android'].forEach(function (key) {
          var item = info[key];
          document.querySelectorAll('[data-ver="' + key + '"]').forEach(function (el) {
            el.textContent = 'v' + item.version;
          });
          document.querySelectorAll('[data-ver-date="' + key + '"]').forEach(function (el) {
            el.textContent = item.published;
          });
          document.querySelectorAll('[data-ver-file="' + key + '"]').forEach(function (el) {
            el.textContent = item.fileName;
          });
          document.querySelectorAll('[data-dl="' + key + '"]').forEach(function (el) {
            el.setAttribute('href', 'download.html?platform=' + key);
          });
        });
        document.dispatchEvent(new CustomEvent('xs:versions', { detail: info }));
      });
    }

    // 复制直链
    document.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-copy]');
      if (!btn) return;
      event.preventDefault();
      var text = btn.getAttribute('data-copy');
      var done = function () {
        var old = btn.getAttribute('data-label') || btn.textContent;
        btn.setAttribute('data-label', old);
        btn.textContent = '已复制';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { window.prompt('复制这个链接', text); });
      } else {
        window.prompt('复制这个链接', text);
      }
    });
  });
})();
