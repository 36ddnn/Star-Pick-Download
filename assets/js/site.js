/* 星拾官网 · 页面通用行为：标题按行升起、版本号填充、复制直链、当前年份。 */

(function () {
  'use strict';

  function detectPlatform() {
    var asked = new URLSearchParams(window.location.search).get('platform');
    if (asked === 'pc' || asked === 'android') return asked;
    if (window.XS && window.XS.detectPlatform) return window.XS.detectPlatform();
    var ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(ua) ? 'android' : 'pc';
  }

  function fill(el, text) {
    el.textContent = text;
    el.classList.remove('is-loading');
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 把标题拆成「视觉行」，每行一个 .line，行内文字外包 .line-inner 做升起动画。
     原 <br> 保留在测量流里，所以换行位置和拆行前一致。
     不拆时文字保持原样可见，拆坏了也只是没有动画，不会消失。 */
  function splitLines(el) {
    var holder = document.createElement('span');
    var probes = [];

    Array.from(el.childNodes).forEach(function (node) {
      if (node.nodeType === 1 && node.nodeName === 'BR') {
        holder.appendChild(document.createElement('br'));
        return;
      }
      var text = (node.textContent || '').replace(/\s+/g, '');
      if (!text) return;
      // 元素（例如 .nw 不折行的词组）保留类名，测量时才能维持不折行
      var wrap = document.createElement('span');
      if (node.nodeType === 1 && node.className) wrap.className = node.className;
      Array.from(text).forEach(function (ch) {
        var probe = document.createElement('span');
        probe.textContent = ch;
        wrap.appendChild(probe);
        probes.push(probe);
      });
      holder.appendChild(wrap);
    });

    if (!probes.length) return;

    el.textContent = '';
    el.appendChild(holder);

    // 按 offsetTop 归组：同一行的字 offsetTop 相同，<br> 之后的字会落进新组
    var lines = [];
    var currentTop = null;
    probes.forEach(function (probe) {
      if (currentTop === null || Math.abs(probe.offsetTop - currentTop) > 1) {
        currentTop = probe.offsetTop;
        lines.push([]);
      }
      lines[lines.length - 1].push(probe.textContent);
    });

    el.textContent = '';
    lines.forEach(function (chars, index) {
      if (!chars.length) return;
      var line = document.createElement('span');
      line.className = 'line';
      var inner = document.createElement('span');
      inner.className = 'line-inner';
      inner.style.setProperty('--i', String(index));
      inner.textContent = chars.join('');
      line.appendChild(inner);
      el.appendChild(line);
    });

    el.classList.add('is-armed');
  }

  // 按访问设备只留一侧下载入口：<html> 上打 is-pc / is-android，CSS 负责隐藏另一侧。
  // 放在顶层同步执行，避免先把两侧入口都画出来再藏掉。
  document.documentElement.classList.add(
    detectPlatform() === 'android' ? 'is-android' : 'is-pc'
  );

  ready(function () {
    // 大标题按行升起：只在允许动效时拆行
    if (!reduce) {
      document.querySelectorAll('[data-lines]').forEach(function (el) {
        splitLines(el);
      });
    }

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
            fill(el, 'v' + item.version);
          });
          document.querySelectorAll('[data-ver-date="' + key + '"]').forEach(function (el) {
            fill(el, item.published);
          });
          document.querySelectorAll('[data-ver-file="' + key + '"]').forEach(function (el) {
            fill(el, item.fileName);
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
