/* 星拾官网 · 版本探测
   版本来源按顺序尝试：本地缓存 → Gitee 公开 API → 同源的 versions.json → 内置版本号。
   后两层是为「Gitee 未认证接口被限流（403）」准备的兜底：versions.json 由 GitHub Action
   每天从 Gitee 抓一次写回来，接口临时 403 时页面照样显示真实版本，不会冒出告警提示。

   接口失败时最后退回内置版本号，链接依旧指向该版本的发行包。 */

window.XS = (function () {
  'use strict';

  var API = 'https://gitee.com/api/v5/repos/';
  var CACHE_KEY = 'xs.releases.v2';
  var CACHE_TTL = 12 * 60 * 60 * 1000;
  var API_TIMEOUT = 6000;
  var FILE_TIMEOUT = 4000;
  var SNAPSHOT = 'versions.json';

  var REPOS = {
    pc: {
      owner: 'dingyiyun',
      repo: 'star-pick-pc',
      fallbackVersion: '1.0.4',
      fallbackDate: '2026-12-14',
      file: function (v) { return 'xingshiPC-' + v + '-setup.exe'; },
      altFile: function (v) { return 'xingshiPC-' + v + '-portable.zip'; },
      match: /setup\.exe$/i,
      altMatch: /portable\.zip$/i
    },
    android: {
      owner: 'dingyiyun',
      repo: 'Star-Pick',
      fallbackVersion: '1.4.1',
      fallbackDate: '2026-12-14',
      file: function (v) { return 'xingshiqutu-' + v + '.apk'; },
      altFile: null,
      match: /\.apk$/i
    }
  };

  var memory = {};
  var snapshotPromise = null;

  function storage() {
    try {
      return window.localStorage;
    } catch (err) {
      return null;
    }
  }

  function readCache(ignoreTtl) {
    var box;
    try {
      var store = storage();
      if (!store) return {};
      var raw = store.getItem(CACHE_KEY);
      if (!raw) return {};
      box = JSON.parse(raw);
    } catch (err) {
      return {};
    }
    if (!box || !box.at || !box.data) return {};
    if (!ignoreTtl && Date.now() - box.at > CACHE_TTL) return {};
    return box.data;
  }

  function writeCache(data) {
    try {
      var store = storage();
      if (store) store.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data }));
    } catch (err) {
      /* 隐私模式下写不进去就算了 */
    }
  }

  function withTimeout(url, ms, init) {
    var opts = Object.assign({}, init || {});
    if (typeof AbortController !== 'function') return fetch(url, opts);
    var ctrl = new AbortController();
    opts.signal = ctrl.signal;
    var timer = window.setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, opts).then(
      function (res) { window.clearTimeout(timer); return res; },
      function (err) { window.clearTimeout(timer); throw err; }
    );
  }

  function directUrl(key, version) {
    var repo = REPOS[key];
    return 'https://gitee.com/' + repo.owner + '/' + repo.repo +
      '/releases/download/v' + version + '/' + repo.file(version);
  }

  function altDirectUrl(key, version, name) {
    var repo = REPOS[key];
    return 'https://gitee.com/' + repo.owner + '/' + repo.repo +
      '/releases/download/v' + version + '/' + name;
  }

  function fallback(key) {
    var repo = REPOS[key];
    var altName = repo.altFile ? repo.altFile(repo.fallbackVersion) : '';
    return {
      platform: key,
      live: false,
      source: 'static',
      version: repo.fallbackVersion,
      published: repo.fallbackDate,
      fileName: repo.file(repo.fallbackVersion),
      url: directUrl(key, repo.fallbackVersion),
      altName: altName,
      altUrl: altName ? altDirectUrl(key, repo.fallbackVersion, altName) : ''
    };
  }

  function fromSnapshot(key, item) {
    var repo = REPOS[key];
    var version = String(item.version || '').replace(/^v/i, '');
    if (!version) return null;
    var altName = repo.altFile ? repo.altFile(version) : '';
    return {
      platform: key,
      live: true,
      source: 'snapshot',
      version: version,
      published: item.published || repo.fallbackDate,
      fileName: repo.file(version),
      url: directUrl(key, version),
      altName: altName,
      altUrl: altName ? altDirectUrl(key, version, altName) : ''
    };
  }

  function parse(key, release) {
    var repo = REPOS[key];
    var tag = (release.tag_name || '').replace(/^v/i, '');
    if (!tag) throw new Error('release 缺 tag_name');
    var assets = release.assets || [];
    var hit = null;
    var alt = null;
    for (var i = 0; i < assets.length; i++) {
      var name = assets[i].name || '';
      if (!hit && repo.match.test(name)) { hit = assets[i]; continue; }
      if (!alt && repo.altMatch && repo.altMatch.test(name)) alt = assets[i];
    }
    var altName = alt ? alt.name : (repo.altFile ? repo.altFile(tag) : '');
    return {
      platform: key,
      live: true,
      source: 'api',
      version: tag,
      published: (release.created_at || '').slice(0, 10) || repo.fallbackDate,
      fileName: hit ? hit.name : repo.file(tag),
      url: hit && hit.browser_download_url ? hit.browser_download_url : directUrl(key, tag),
      altName: altName,
      altUrl: altName
        ? (alt && alt.browser_download_url ? alt.browser_download_url
          : altDirectUrl(key, tag, altName))
        : ''
    };
  }

  function fetchApi(key) {
    var repo = REPOS[key];
    var endpoint = API + repo.owner + '/' + repo.repo + '/releases?per_page=1';
    return withTimeout(endpoint, API_TIMEOUT, { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (list) {
        if (!list || !list.length) throw new Error('仓库没有发行版');
        return parse(key, list[0]);
      });
  }

  function fetchSnapshot() {
    if (snapshotPromise) return snapshotPromise;
    snapshotPromise = withTimeout(SNAPSHOT + '?t=' + Date.now(), FILE_TIMEOUT, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .catch(function () { return null; });
    return snapshotPromise;
  }

  function latest(key) {
    if (memory[key]) return Promise.resolve(memory[key]);

    var cached = readCache()[key];
    if (cached) { memory[key] = cached; return Promise.resolve(cached); }

    return fetchApi(key)
      .then(function (info) {
        memory[key] = info;
        var all = readCache(true);
        all[key] = info;
        writeCache(all);
        return info;
      })
      .catch(function (err) {
        if (window.console) console.warn('[星拾] 读取 ' + key + ' 版本失败：' + err.message);
        return fetchSnapshot().then(function (snap) {
          var fromFile = snap && snap[key] ? fromSnapshot(key, snap[key]) : null;
          if (fromFile) { memory[key] = fromFile; return fromFile; }

          var stale = readCache(true)[key];
          if (stale) { memory[key] = stale; return stale; }

          memory[key] = fallback(key);
          return memory[key];
        });
      });
  }

  function latestAll() {
    return Promise.all([latest('pc'), latest('android')]).then(function (pair) {
      return { pc: pair[0], android: pair[1] };
    });
  }

  function detectPlatform() {
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(ua)) return 'android';
    return 'pc';
  }

  return {
    latest: latest,
    latestAll: latestAll,
    directUrl: directUrl,
    detectPlatform: detectPlatform,
    repos: REPOS
  };
})();
