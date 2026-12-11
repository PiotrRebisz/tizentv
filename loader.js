// Skrypt startowy TizenTube dla Google TV (TizenTube Cobalt, wlasny APK).
// APK wczytuje ten plik z jsDelivr przypietego do commita (taki adres jest zawsze aktualny).
// Tutaj pytamy GitHub o najnowszy commit galezi main i wczytujemy userScript.js z tego commita,
// bo jsDelivr pod @main potrafi dlugo podawac stara wersje.
// Dozwolone adresy w TizenTube Cobalt (CSP): cdn.jsdelivr.net i api.github.com.
(function () {
    var REPO = 'PiotrRebisz/tizentv';
    var loaded = false;

    function load(ref, source) {
        if (loaded) return;
        loaded = true;
        window.__ttLoader = { ref: ref, source: source, at: Date.now() };
        var s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ref + '/userScript.js';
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
            .catch(function () {
                clearTimeout(timer);
                load('main', 'blad');
            });
    } catch (e) {
        clearTimeout(timer);
        load('main', 'wyjatek');
    }
})();
