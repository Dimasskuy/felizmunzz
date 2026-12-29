'use strict';

(function () {
    var themeBtn = document.getElementById('theme-toggle');
    var meta = document.getElementById('meta-theme-color');

    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        try { localStorage.setItem('theme', theme); } catch (e) {}
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0e11' : '#f5f4f0');
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            var cur = document.documentElement.getAttribute('data-theme');
            setTheme(cur === 'dark' ? 'light' : 'dark');
        });
    }

    /* Reveal on scroll */
    var revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(function (el) { io.observe(el); });
    } else {
        revealEls.forEach(function (el) { el.classList.add('in'); });
    }

    /* Live stats from the same source as /bot */
    fetch('/bot/stats.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
            if (!d) return;
            var fmt = function (n) { return Number(n).toLocaleString('id-ID'); };
            var values = {
                features: fmt(d.features),
                users: fmt(d.users),
                groups: fmt(d.groups),
                success_pct: fmt(d.success_pct) + '%'
            };
            Object.keys(values).forEach(function (key) {
                var el = document.querySelector('[data-stat="' + key + '"]');
                if (el && values[key] && values[key] !== 'NaN%') el.textContent = values[key];
            });

            var updated = document.getElementById('stats-updated');
            if (updated && d.updated_at) {
                var dt = new Date(d.updated_at);
                if (!isNaN(dt)) {
                    updated.textContent = 'Diperbarui ' + dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
                }
            }

            if (Array.isArray(d.top_features) && d.top_features.length) {
                var max = d.top_features.reduce(function (m, f) { return Math.max(m, f.hits || 0); }, 1);
                var list = document.getElementById('top-features');
                if (list) {
                    list.textContent = '';
                    d.top_features.slice(0, 6).forEach(function (f) {
                        var li = document.createElement('li');
                        var name = document.createElement('span');
                        name.className = 'rank-name';
                        name.textContent = f.label || f.name;
                        var bar = document.createElement('span');
                        bar.className = 'rank-bar';
                        var fill = document.createElement('i');
                        fill.style.width = Math.max(2, Math.round((f.hits / max) * 100)) + '%';
                        bar.appendChild(fill);
                        var val = document.createElement('span');
                        val.className = 'rank-val';
                        val.textContent = fmt(f.hits);
                        li.appendChild(name);
                        li.appendChild(bar);
                        li.appendChild(val);
                        list.appendChild(li);
                    });
                }
            }
        })
        .catch(function () {});
})();
