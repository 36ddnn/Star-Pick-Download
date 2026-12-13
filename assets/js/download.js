/* 星拾官网 · 下载页
   读仓库最新发行版 → 组合直链 → 按平台倒计时跳转；读不到就停在页面手动选。 */

(function () {
  'use strict';

  var COUNTDOWN = 3;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var el = {
    statusText: document.querySelector('[data-status-text]'),
    statusVer: document.querySelector('[data-status-ver]'),
    bar: document.querySelector('[data-status-bar]'),
    cancel: document.querySelector('[data-cancel]'),
    tip: document.querySelector('[data-tip]')
  };

  var cancelled = false;
  var timer = null;

  function clearSkeleton(node) {
    if (node) node.classList.remove('is-loading');
  }

  function setStatus(text, detail) {
    if (el.statusText) el.statusText.textContent = text;
    if (el.statusVer && detail) {
      el.statusVer.textContent = detail;
      clearSkeleton(el.statusVer);
    }
  }

  function setBar(percent) {
    if (el.bar) el.bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
  }

  function ticket(key, info) {
    var card = document.querySelector('[data-ticket="' + key + '"]');
    if (!card) return;
    var ver = card.querySelector('[data-t-ver]');
    var date = card.querySelector('[data-t-date]');
    var file = card.querySelector('[data-t-file]');
    var link = card.querySelector('[data-t-link]');
    var copy = card.querySelector('[data-t-copy]');
    var alt = card.querySelector('[data-t-alt]');
    if (ver) { ver.textContent = 'v' + info.version; clearSkeleton(ver); }
    if (date) { date.textContent = info.published || ''; clearSkeleton(date); }
    var dateBox = card.querySelector('[data-date]');
    if (dateBox) dateBox.hidden = !info.published;
    if (file) file.textContent = info.url;
    if (link) link.setAttribute('href', info.url);
    if (copy) copy.setAttribute('data-copy', info.url);
    if (alt) {
      if (info.altUrl) {
        alt.hidden = false;
        alt.setAttribute('href', info.altUrl);
        alt.textContent = '下载绿色版 ' + info.altName;
      } else {
        alt.hidden = true;
      }
    }
  }

  function startCountdown(key, info) {
    if (cancelled) return;
    var left = COUNTDOWN;
    setStatus('已确认最新版本，' + left + ' 秒后开始下载', 'v' + info.version);
    setBar(8);
    var tick = function () {
      if (cancelled) return;
      left -= 1;
      if (left > 0) {
        setStatus('已确认最新版本，' + left + ' 秒后开始下载', 'v' + info.version);
        setBar(100 - left * (100 / (COUNTDOWN + 1)));
        timer = setTimeout(tick, 1000);
        return;
      }
      setStatus('正在跳转到官方直链 …', 'v' + info.version);
      setBar(100);
      window.location.replace(info.url);
    };
    setBar(100 - left * (100 / (COUNTDOWN + 1)));
    timer = setTimeout(tick, 1000);
  }

  function stopCountdown() {
    cancelled = true;
    if (timer) clearTimeout(timer);
    setStatus('已取消自动跳转，选下面的按钮手动下载', '');
    setBar(0);
  }

  function init() {
    var params = new URLSearchParams(window.location.search);
    var wanted = params.get('platform');
    if (wanted !== 'pc' && wanted !== 'android') wanted = window.XS.detectPlatform();

    document.querySelectorAll('[data-want]').forEach(function (node) {
      node.textContent = wanted === 'android' ? '手机端' : '桌面端';
    });

    if (el.cancel) {
      el.cancel.addEventListener('click', function (event) {
        event.preventDefault();
        stopCountdown();
      });
    }

    if (!window.XS) {
      document.querySelectorAll('[data-t-ver], [data-t-date]').forEach(clearSkeleton);
      setStatus('检测脚本没加载，请手动下载', '');
      return;
    }

    setStatus('正在读取 Gitee 仓库的最新发行版 …', '');
    setBar(6);

    window.XS.latestAll().then(function (info) {
      ticket('pc', info.pc);
      ticket('android', info.android);

      var target = info[wanted];
      var other = wanted === 'pc' ? info.android : info.pc;

      if (!target.live) {
        setStatus('没读到最新版本，用内置版本号兜底', 'v' + target.version);
        setBar(0);
        if (el.tip) el.tip.hidden = false;
        return;
      }

      if (other.live && other.version) {
        document.querySelectorAll('[data-other-ver]').forEach(function (node) {
          node.textContent = 'v' + other.version;
        });
      }

      if (reduce) {
        setStatus('已确认最新版本，可以开始下载', 'v' + target.version);
        setBar(100);
        return;
      }

      if (window.XS_INAPP) {
        setStatus('当前是微信/QQ 内置浏览器，先按提示用系统浏览器打开再下载', 'v' + target.version);
        setBar(0);
      } else {
        startCountdown(wanted, target);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
