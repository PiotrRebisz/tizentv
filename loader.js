// Skrypt startowy TizenTube dla Google TV (TizenTube Cobalt, wlasny APK).
// APK wczytuje ten plik z jsDelivr przypietego do commita (taki adres jest zawsze aktualny).
// Tutaj pytamy GitHub o najnowszy commit galezi main i wczytujemy userScript.js z tego commita,
// bo jsDelivr pod @main potrafi dlugo podawac stara wersje.
// Ograniczenia na Google TV (sprawdzone w logach 11.12.2026):
// - CSP TizenTube Cobalt przepuszcza tylko m.in. cdn.jsdelivr.net i api.github.com,
// - YouTube wymusza Trusted Types: adres skryptu musi byc TrustedScriptURL
//   ("This document requires 'TrustedScriptURL' assignment"), dlatego wlasna polityka,
//   a zapasowo import() (Trusted Types go nie obejmuja).
// Komunikaty "[TT loader]" trafiaja do logcat (LogJsConsoleMessages).
(function () {
    var REPO = 'PiotrRebisz/tizentv';
    var loaded = false;

    function log(msg) {
        try { console.log('[TT loader] ' + msg); } catch (e) { }
    }

    function alertError(msg) {
        log('BLAD: ' + msg);
        try {
            if (window.h5vcc && h5vcc.tizentube && h5vcc.tizentube.ShowAlertDialog) {
                h5vcc.tizentube.ShowAlertDialog('TizenTube', 'Nie udalo sie wczytac skryptu TizenTube: ' + msg);
            }
        } catch (e) { }
    }

    var policy = null;
    function trustedUrl(url) {
        if (!window.trustedTypes || !trustedTypes.createPolicy) return url;
        if (!policy) {
            policy = trustedTypes.createPolicy('tizentube-loader', {
                createScriptURL: function (u) {
                    if (u.indexOf('https://cdn.jsdelivr.net/gh/' + REPO + '@') !== 0) throw new Error('zly adres');
                    return u;
                }
            });
        }
        return policy.createScriptURL(url);
    }

    function viaImport(url, why) {
        log('import(): ' + url + ' (' + why + ')');
        try {
            import(url).then(function () {
                window.__ttLoader.method = 'import';
                log('wczytano przez import()');
            }, function (e) {
                alertError('import() ' + (e && e.message ? e.message : e));
            });
        } catch (e) {
            alertError('import() ' + (e && e.message ? e.message : e));
        }
    }

    function load(ref, source) {
        if (loaded) return;
        loaded = true;
        var url = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ref + '/userScript.js';
        window.__ttLoader = { ref: ref, source: source, at: Date.now(), method: null };
        log('wersja ' + ref + ' (' + source + ')');
        var s;
        try {
            s = document.createElement('script');
            s.src = trustedUrl(url);
        } catch (e) {
            viaImport(url, 'Trusted Types: ' + (e && e.message ? e.message : e));
            return;
        }
        s.onload = function () {
            window.__ttLoader.method = 'script';
            log('wczytano przez <script>');
        };
        s.onerror = function () {
            viaImport(url, 'blad <script>');
        };
        (document.head || document.documentElement).appendChild(s);
    }

    // Gdy GitHub nie odpowie w 5 s, wczytujemy wersje z @main (jak dawniej).
    var timer = setTimeout(function () { load('main', 'timeout'); }, 5000);

    try {
        fetch('https://api.github.com/repos/' + REPO + '/git/ref/heads/main', { cache: 'no-store' })
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            })
            .then(function (j) {
                var sha = j && j.object && j.object.sha;
                if (!sha || !/^[0-9a-f]{40}$/.test(sha)) throw new Error('brak sha');
                clearTimeout(timer);
                load(sha, 'github');
            })
            .catch(function (e) {
                log('GitHub: ' + (e && e.message ? e.message : e));
                clearTimeout(timer);
                load('main', 'blad');
            });
    } catch (e) {
        clearTimeout(timer);
        load('main', 'wyjatek');
    }
})();
