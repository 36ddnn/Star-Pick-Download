/* 星拾官网 · 版本探测
   读 Gitee 公开 API 的最新发行版，按「仓库 + 标签 + 文件名」组合出安装包直链。
   只在浏览器里跑；接口失败时退回内置版本号，链接依旧指向该版本的发行包。 */

window.XS = (function () {
  'use strict';

  var API = 'https://gitee.com/api/v5/repos/';
  var CACHE_KEY = 'xs.releases.v1';
  var TTL = 10 * 60 * 1000;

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

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return {};
      var box = JSON.parse(raw);
      if (!box.at || Date.now() - box.at > TTL) return {};
      return box.data || {};
    } catch (err) {
      return {};
    }
  }

  function writeCache(data) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data }));
    } catch (err) {
      /* 隐私模式下写不进去就算了 */
    }
  }

  function directUrl(key, version) {
    var repo = REPOS[key];
    return 'https://gitee.com/' + repo.owner + '/' + repo.repo +
      '/releases/download/v' + version + '/' + repo.file(version);
  }

  function fallback(key) {
    var repo = REPOS[key];
    return {
      platform: key,
      live: false,
      version: repo.fallbackVersion,
      published: repo.fallbackDate,
      fileName: repo.file(repo.fallbackVersion),
      url: directUrl(key, repo.fallbackVersion),
      altName: repo.altFile ? repo.altFile(repo.fallbackVersion) : '',
      altUrl: repo.altFile ? 'https://gitee.com/' + repo.owner + '/' + repo.repo +
        '/releases/download/v' + repo.fallbackVersion + '/' + repo.altFile(repo.fallbackVersion) : ''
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
      version: tag,
      published: (release.created_at || '').slice(0, 10) || repo.fallbackDate,
      fileName: hit ? hit.name : repo.file(tag),
      url: hit && hit.browser_download_url ? hit.browser_download_url : directUrl(key, tag),
      altName: altName,
      altUrl: altName
        ? (alt && alt.browser_download_url ? alt.browser_download_url
          : 'https://gitee.com/' + repo.owner + '/' + repo.repo + '/releases/download/v' + tag + '/' + altName)
        : ''
    };
  }

  function fetchOne(key) {
    var repo = REPOS[key];
    var endpoint = API + repo.owner + '/' + repo.repo + '/releases?per_page=1';
    return fetch(endpoint, { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (list) {
        if (!list || !list.length) throw new Error('仓库没有发行版');
        return parse(key, list[0]);
      });
  }

  function latest(key) {
    if (memory[key]) return Promise.resolve(memory[key]);
    var cached = readCache()[key];
    if (cached) { memory[key] = cached; return Promise.resolve(cached); }
    return fetchOne(key)
      .then(function (info) {
        memory[key] = info;
        var all = readCache();
        all[key] = info;
        writeCache(all);
        return info;
      })
      .catch(function (err) {
        if (window.console) console.warn('[星拾] 读取 ' + key + ' 版本失败：' + err.message);
        var info = fallback(key);
        memory[key] = info;
        return info;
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
