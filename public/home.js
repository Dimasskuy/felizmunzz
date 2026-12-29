'use strict';

/* Root portfolio interactions: clock, typing, theme, share, stats, motion. */

var doc = document.documentElement;
doc.classList.add('js');
var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- clock (WIB) ---------- */
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function pad(n) { return String(n).padStart(2, '0'); }

function updateClock() {
    var now = new Date();
    var timeEl = document.getElementById('time');
    var dateEl = document.getElementById('date');
    if (timeEl) timeEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (dateEl) dateEl.textContent = HARI[now.getDay()] + ', ' + now.getDate() + ' ' + BULAN[now.getMonth()] + ' ' + now.getFullYear() + ' WIB';
}
updateClock();
setInterval(function () { if (!document.hidden) updateClock(); }, 1000);

/* ---------- typing tagline ---------- */
(function typing() {
    var el = document.getElementById('typing-text');
    if (!el) return;
    var list = ['WhatsApp Bot Developer', 'Content Creator', 'Web & Automation Builder'];
    if (REDUCED) { el.textContent = list[0]; return; }
    var i = 0, c = 0, del = false;
    (function tick() {
        var word = list[i];
        c += del ? -1 : 1;
        el.textContent = word.slice(0, c);
        var wait = del ? 45 : 90;
        if (!del && c === word.length) { wait = 2000; del = true; }
        else if (del && c === 0) { del = false; i = (i + 1) % list.length; wait = 420; }
        setTimeout(tick, wait);
    })();
})();

/* ---------- theme ---------- */
var themeBtn = document.getElementById('theme-toggle');
function setTheme(theme) {
    doc.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) {}
    var meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1211' : '#f1ece1');
}
if (themeBtn) {
    themeBtn.addEventListener('click', function () {
        setTheme(doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        themeBtn.classList.remove('icon-pop');
        void themeBtn.offsetWidth;
        themeBtn.classList.add('icon-pop');
    });
}

/* ---------- toast + share ---------- */
var toastEl = document.getElementById('toast');
var toastTimer = null;
function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
}

function copyLink(data) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(data.text + '\n' + data.url)
            .then(function () { toast('Link disalin ke clipboard'); })
            .catch(function () { toast('Gagal menyalin link'); });
    } else {
        toast('Bagikan manual: ' + data.url);
    }
}

var shareBtn = document.getElementById('share-button');
if (shareBtn) {
    shareBtn.addEventListener('click', function () {
        var data = {
            title: document.title,
            text: 'Portfolio DimasAjaa — WhatsApp Bot Developer & Content Creator',
            url: window.location.href
        };
        if (navigator.share) {
            navigator.share(data).catch(function (err) {
                if (err && err.name !== 'AbortError') copyLink(data);
            });
        } else {
            copyLink(data);
        }
    });
}

/* ---------- live stats from /bot/stats.json ---------- */
var nf = new Intl.NumberFormat('id-ID');

function setStat(name, value) {
    var nodes = document.querySelectorAll('[data-stat="' + name + '"]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = value;
}

function paintWeek(daily) {
    var wrap = document.getElementById('week-bars');
    var total = document.getElementById('week-total');
    if (!wrap || !daily || !daily.length) return;
    var max = 1;
    daily.forEach(function (d) { if (d.hits > max) max = d.hits; });
    var sum = 0;
    wrap.innerHTML = daily.map(function (d) {
        sum += d.hits;
        return '<div class="bar" style="--h:' + Math.max(0.04, d.hits / max).toFixed(3) + '">' +
            '<span class="bar-fill"></span><em>' + d.label + '</em><b>' + nf.format(d.hits) + '</b></div>';
    }).join('');
    if (total) total.textContent = nf.format(sum) + ' perintah';
    var week = wrap.closest('.week');
    if (week) week.classList.add('is-in');
}

fetch('/bot/stats.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
        if (!d || !d.updated_at) return;

        if (typeof d.features === 'number') setStat('features', nf.format(d.features));
        if (typeof d.users === 'number') setStat('users', nf.format(d.users));
        if (typeof d.total_hits === 'number') {
            setStat('total_hits', nf.format(d.total_hits));
            var hits = document.getElementById('card-hits');
            if (hits) hits.textContent = nf.format(d.total_hits) + ' hits';
        }
        if (typeof d.success_pct === 'number') setStat('success_pct', nf.format(d.success_pct) + '%');

        var line = document.getElementById('status-line');
        if (line) {
            var parts = ['Rimuru Assistant'];
            if (typeof d.hits_today === 'number') parts.push(nf.format(d.hits_today) + ' perintah hari ini');
            if (typeof d.active_groups === 'number') parts.push(nf.format(d.active_groups) + ' grup aktif');
            line.textContent = parts.join(' · ');
        }

        if (Array.isArray(d.top_features) && d.top_features.length) {
            var names = {};
            d.top_features.forEach(function (f) { names[f.name] = nf.format(f.hits); });
            var chips = document.querySelectorAll('[data-hits]');
            for (var i = 0; i < chips.length; i++) {
                var key = chips[i].getAttribute('data-hits');
                if (names[key]) chips[i].textContent = names[key];
            }
        }

        if (Array.isArray(d.daily)) paintWeek(d.daily);
    })
    .catch(function () {});

/* ---------- reveal on scroll ---------- */
var revealables = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !REDUCED) {
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting) {
                e.target.classList.add('is-in');
                io.unobserve(e.target);
            }
        });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealables.forEach(function (el) { io.observe(el); });
} else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
}

var weekEl = document.querySelector('.week');
if (weekEl && 'IntersectionObserver' in window) {
    var weekIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting) { weekEl.classList.add('is-in'); weekIO.unobserve(weekEl); }
        });
    }, { threshold: 0.25 });
    weekIO.observe(weekEl);
}

/* ---------- count-up on stats ---------- */
function countUp(el) {
    var raw = el.textContent.replace(/[^\d,]/g, '').replace(/\./g, '').replace(',', '.');
    var target = parseFloat(raw);
    if (!isFinite(target) || target <= 0 || REDUCED) return;
    var suffix = el.textContent.replace(/[\d.,]/g, '');
    var decimals = String(target).indexOf('.') > -1 ? 1 : 0;
    var start = performance.now();
    (function step(now) {
        var p = Math.min(1, (now - start) / 1100);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = decimals ? Number((target * eased).toFixed(1)) : Math.round(target * eased);
        el.textContent = nf.format(val) + suffix;
        if (p < 1) requestAnimationFrame(step);
    })(start);
}

var ledger = document.querySelector('.ledger');
if (ledger && 'IntersectionObserver' in window) {
    var ledgerIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            ledger.querySelectorAll('.ledger-item b').forEach(countUp);
            ledgerIO.disconnect();
        });
    }, { threshold: 0.4 });
    ledgerIO.observe(ledger);
}

/* ---------- ID card: mouse tilt (CSS3D, no libs) ---------- */
var scene = document.getElementById('scene');
var card = document.getElementById('idcard');
if (scene && card && !REDUCED && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var tiltX = 0, tiltY = 0, curX = 0, curY = 0, raf = null;

    function frame() {
        curX += (tiltX - curX) * 0.12;
        curY += (tiltY - curY) * 0.12;
        card.style.transform = 'rotateX(' + curY.toFixed(2) + 'deg) rotateY(' + curX.toFixed(2) + 'deg)';
        if (Math.abs(tiltX - curX) > 0.01 || Math.abs(tiltY - curY) > 0.01) {
            raf = requestAnimationFrame(frame);
        } else {
            raf = null;
        }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    scene.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        tiltX = ((e.clientX - r.left) / r.width - 0.5) * 16;
        tiltY = ((e.clientY - r.top) / r.height - 0.5) * -13;
        kick();
    });
    scene.addEventListener('pointerleave', function () {
        tiltX = 0; tiltY = 0; kick();
    });
}

/* ---------- slime charm: tiny spring ---------- */
var charm = document.getElementById('charm');
if (charm && !REDUCED) {
    var angle = 0, vel = 0, held = false, pull = { x: 0, y: 0 };
    charm.style.transform = 'rotate(-6deg)';

    (function swing() {
        if (!held) {
            var force = -Math.sin((angle * Math.PI) / 180) * 0.05;
            vel = (vel + force) * 0.94;
            angle += vel;
            pull.x *= 0.9;
            pull.y *= 0.9;
            charm.style.transform = 'translate3d(' + pull.x.toFixed(1) + 'px,' + pull.y.toFixed(1) + 'px,46px) rotate(' + angle.toFixed(2) + 'deg)';
        }
        requestAnimationFrame(swing);
    })();

    charm.addEventListener('pointerdown', function (e) {
        held = true;
        charm.setPointerCapture(e.pointerId);
    });
    charm.addEventListener('pointermove', function (e) {
        if (!held) return;
        pull.x = Math.max(-34, Math.min(34, e.movementX * 3 + pull.x));
        pull.y = Math.max(-22, Math.min(22, e.movementY * 3 + pull.y));
        angle = pull.x * 1.1;
        charm.style.transform = 'translate3d(' + pull.x.toFixed(1) + 'px,' + pull.y.toFixed(1) + 'px,46px) rotate(' + angle.toFixed(2) + 'deg)';
    });
    charm.addEventListener('pointerup', function (e) {
        held = false;
        vel = angle * 0.18;
        charm.releasePointerCapture(e.pointerId);
    });
}

/* ---------- dock: scroll spy + sliding lens + progress ---------- */
var dock = document.querySelector('.dock');
var lens = document.getElementById('lens');
var dockItems = Array.prototype.slice.call(document.querySelectorAll('.dock-item'));
var bar = document.getElementById('progress-bar');
var sections = dockItems.map(function (a) { return document.getElementById(a.getAttribute('data-target')); });

function moveLens(el) {
    if (!lens || !dock || !el) return;
    var d = dock.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    lens.style.left = (r.left - d.left) + 'px';
    lens.style.width = r.width + 'px';
}

function setActive(item) {
    if (!item || item.classList.contains('is-active')) return;
    dockItems.forEach(function (a) { a.classList.toggle('is-active', a === item); });
    moveLens(item);
}

dockItems.forEach(function (a) {
    a.addEventListener('click', function () { setActive(a); });
});

if (dockItems.length) {
    requestAnimationFrame(function () { moveLens(dockItems[0]); });
    window.addEventListener('resize', function () {
        moveLens(document.querySelector('.dock-item.is-active') || dockItems[0]);
    });

    var ticking = false;
    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            var y = window.scrollY + window.innerHeight * 0.38;
            var current = 0;
            sections.forEach(function (sec, i) {
                if (sec && sec.offsetTop <= y) current = i;
            });
            setActive(dockItems[current]);

            if (bar) {
                var max = document.documentElement.scrollHeight - window.innerHeight;
                bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
            }
            ticking = false;
        });
    }, { passive: true });
}
