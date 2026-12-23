/* Homepage motion: the seal story and the product slides.
   Nothing here hijacks the scroll. Scroll position picks a target, and a damped
   follower moves towards it, so motion stays smooth at any wheel or trackpad speed. */
(function () {
    const story = document.getElementById('story');
    const deck = document.getElementById('deck');
    if (!story || !deck || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const $ = function (id) { return document.getElementById(id); };
    const clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    const ramp = function (a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    /* Critically damped follower: eases in and out, never overshoots, keeps its velocity
       when the target changes midway. maxSpeed keeps a fast flick from skipping a product. */
    const follower = function (time, maxSpeed) {
        return {
            x: 0, v: 0, target: 0,
            step: function (dt) {
                const w = 2 / time, k = w * dt, decay = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
                const change = clamp(this.x - this.target, -maxSpeed * time, maxSpeed * time);
                const aim = this.x - change;
                const temp = (this.v + w * change) * dt;
                this.v = (this.v - w * temp) * decay;
                this.x = aim + (change + temp) * decay;
                if (Math.abs(this.target - this.x) < 0.0004 && Math.abs(this.v) < 0.002) { this.x = this.target; this.v = 0; return false; }
                return true;
            }
        };
    };

    const intro = deck.querySelector('.deck-intro'), deckStage = deck.querySelector('.deck-stage');

    // Height of the screen with a phone's toolbar hidden ('lvh') or showing ('svh').
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;top:0;width:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const screenHeight = function (unit) {
        probe.style.height = '100vh';
        probe.style.height = '100' + unit; // ignored where the unit is unknown
        return probe.offsetHeight;
    };
    let tall = innerHeight, live = false;

    /* ---------- Seal story ---------- */
    const chapters = Array.from(story.querySelectorAll('.chapter'));
    const mark = {
        seal: $('mark-seal'), fill: $('mark-fill'), red: $('mark-red'), yellow: $('mark-yellow'), blue: $('mark-blue'),
        glyph: $('mark-glyph'), trace: $('mark-trace'), dot: $('mark-dot'), halo: $('mark-halo')
    };
    const rail = $('story-rail'), stage = rail.parentElement;
    const chapterAt = follower(0.1, 60), zoomAt = follower(0.12, 60);
    let zoomMax = 8;

    const drawStory = function () {
        const c = chapterAt.x, q = zoomAt.x;
        // The finished seal greets the visitor, folds down to a dot, then the story rebuilds it.
        const greet = 1 - ramp(0.1, 0.46, c), black = ramp(2.15, 2.45, c);
        const keep = function (v) { return Math.max(greet, v); };
        const lift = ramp(0.7, 1.05, c), turn = ramp(1.1, 2, c), a = turn * Math.PI * 2, riding = Math.min(1, turn * 50);
        mark.dot.setAttribute('cx', 60 + 42 * Math.sin(a));
        mark.dot.setAttribute('cy', (60 - 42 * lift) * (1 - riding) + (60 - 42 * Math.cos(a)) * riding);
        mark.dot.style.opacity = (1 - greet) * (1 - ramp(2.05, 2.3, c));
        mark.halo.style.visibility = c > 0.4 && c < 0.8 ? 'visible' : 'hidden';
        mark.trace.style.strokeDashoffset = 1 - turn;
        mark.trace.style.opacity = turn > 0 ? 1 - ramp(2.3, 2.5, c) : 0;
        mark.fill.setAttribute('opacity', keep(black));
        mark.red.setAttribute('stroke-width', 3.6 * keep(ramp(2.3, 2.55, c)));
        mark.yellow.setAttribute('stroke-width', 7.8 * keep(ramp(2.5, 2.75, c)));
        mark.blue.setAttribute('stroke-width', 12 * keep(ramp(2.7, 3, c)));
        mark.glyph.setAttribute('opacity', keep(ramp(3.25, 3.6, c)) * (1 - ramp(0.3, 0.62, q)));
        const size = greet > 0 ? 0.12 + 0.92 * greet : 0.88 + 0.06 * black + 0.1 * ramp(3.2, 3.7, c);
        const spin = greet > 0 ? 40 * (1 - greet) : -14 * (1 - ramp(2.2, 3.6, c));
        // A steady-feeling zoom multiplies the size by the same factor per step.
        const grow = Math.pow(zoomMax, ramp(0, 1, q));
        mark.seal.style.transform = 'scale(' + size * grow + ') rotate(' + (spin + 24 * ramp(0, 1, q)) + 'deg)';
        const through = q > 0.985;
        story.classList.toggle('is-through', through);
        intro.classList.toggle('lit', through);
        rail.style.setProperty('--p', clamp((c - 0.5) / 3.5, 0, 1));
        Array.prototype.forEach.call(rail.children, function (s, i) { s.classList.toggle('on', c >= i + 0.75); });
    };

    /* ---------- Product slides ---------- */
    const bar = deck.querySelector('.deck-rail');
    const buttons = Array.from(bar.querySelectorAll('button'));
    const slides = Array.from(deck.querySelectorAll('.slide')).map(function (el) {
        const shade = document.createElement('div');
        shade.className = 'shade';
        el.appendChild(shade);
        return {
            el: el, shade: shade, dir: el.classList.contains('from-left') ? -1 : 1, solved: false,
            parts: [[el.querySelector('.slide-name'), 14], [el.querySelector('.slide-copy'), 26], [el.querySelector('.slide-screen'), 42]]
        };
    });
    // Scroll distance, in screens from the moment the deck pins, at which each product takes over.
    const STARTS = slides.map(function (s, i) { return i + 0.55; }), LAST = slides.length;
    const slideAt = follower(0.3, 2);
    let index = 0;

    const pickSlide = function (u) {
        // A small dead band stops a slide flickering when the scroll rests on a boundary.
        while (index < LAST && u > STARTS[index] + 0.03) index += 1;
        while (index > 0 && u < STARTS[index - 1] - 0.03) index -= 1;
        // The next slide peeks in as its turn nears, so the page answers every scroll.
        const near = index < LAST ? ramp(STARTS[index] - 0.2, STARTS[index] + 0.03, u) : 0;
        return index + 0.03 * near;
    };

    const drawDeck = function () {
        if (!live) return;
        const x = slideAt.x, wide = innerWidth > 820 ? 1 : 0.5;
        const place = function (k) { return clamp(x - k, 0, 1); };
        intro.style.transform = 'translate3d(' + -22 * place(0) + '%,0,0)';
        slides.forEach(function (s, i) {
            const arrive = place(i), next = slides[i + 1], leave = next ? place(i + 1) : 0;
            const shift = s.dir * (1 - arrive) * 100 - (next ? next.dir * leave * 22 : 0);
            s.el.style.transform = 'translate3d(' + shift + '%,0,0)';
            s.shade.style.opacity = 0.45 * leave;
            // Depth: the name, the words and the product screen travel different distances.
            s.parts.forEach(function (p) { p[0].style.transform = 'translate3d(' + s.dir * (1 - arrive) * p[1] * wide + 'vw,0,0)'; });
            if (!s.solved && arrive > 0.86) { s.solved = true; s.el.classList.add('solved'); }
            if (s.solved && arrive < 0.05) { s.solved = false; s.el.classList.remove('solved'); }
        });
        bar.style.transform = 'translateY(' + (1 - ramp(0.15, 0.8, x)) * 110 + '%)';
        bar.style.setProperty('--p', clamp(x / LAST, 0, 1));
        const now = Math.round(x) - 1;
        buttons.forEach(function (b, i) { b.setAttribute('aria-current', String(i === now)); });
    };

    /* ---------- Shared loop: runs only while something is moving ---------- */
    const nav = $('nav');
    let raf = 0, before = 0, lastY = scrollY, first = true;

    const read = function () {
        const vh = innerHeight, narrow = innerWidth <= 820, line = vh * (narrow ? 0.72 : 0.5);
        let c = 0;
        chapters.forEach(function (ch, i) {
            const r = ch.getBoundingClientRect();
            if (r.top <= line) c = i + clamp((line - r.top) / r.height, 0, 1);
        });
        chapterAt.target = clamp(c - 0.5, 0, 4);
        zoomAt.target = clamp(1 - (story.getBoundingClientRect().bottom - tall) / (tall * 1.1), 0, 1);
        slideAt.target = pickSlide(-deck.getBoundingClientRect().top / tall);

        const y = scrollY, immersed = zoomAt.target > 0.25 && deck.getBoundingClientRect().bottom > vh * 0.9;
        if (Math.abs(y - lastY) > 4) { nav.classList.toggle('tucked', immersed && y > lastY); lastY = y; }
    };

    const tick = function (now) {
        const dt = Math.min(0.034, before ? (now - before) / 1000 : 0.016);
        before = now;
        const a = chapterAt.step(dt), b = zoomAt.step(dt), c = slideAt.step(dt);
        if (a || b) drawStory();
        if (c) drawDeck();
        if (a || b || c) { raf = requestAnimationFrame(tick); } else { raf = 0; before = 0; drawStory(); drawDeck(); }
    };

    const wake = function () {
        read();
        if (first) { // no catching up when the page opens part-way down
            first = false;
            [chapterAt, zoomAt, slideAt].forEach(function (f) { f.x = f.target; });
            drawStory(); drawDeck();
        }
        if (!raf) raf = requestAnimationFrame(tick);
    };

    /* One product per screen only works when a whole product fits on the screen. Try the
       full-size slides, then the compact ones, then leave the slides in normal flow. */
    const fits = function (spare) {
        const room = screenHeight('svh') - bar.offsetHeight - spare;
        return slides.every(function (s) {
            const tops = s.parts.map(function (p) { return p[0].offsetTop; });
            const ends = s.parts.map(function (p) { return p[0].offsetTop + p[0].offsetHeight; });
            return Math.max.apply(null, ends) - Math.min.apply(null, tops) <= room;
        });
    };
    const layOut = function () {
        deck.classList.add('is-live');
        deck.classList.remove('is-compact');
        live = fits(96);
        if (!live) { deck.classList.add('is-compact'); live = fits(16); }
        if (live) return;
        deck.classList.remove('is-live', 'is-compact');
        intro.style.transform = '';
        slides.forEach(function (s) {
            s.el.style.transform = '';
            s.parts.forEach(function (p) { p[0].style.transform = ''; });
        });
    };

    let size = '';
    const sizeNow = function () { return innerWidth + 'x' + screenHeight('svh'); };
    const measure = function () {
        size = sizeNow();
        tall = screenHeight('lvh');
        layOut();
        // How much the seal must grow for its black to reach the furthest corner.
        const m = $('story-mark').getBoundingClientRect(), s = stage.getBoundingClientRect();
        const cx = m.left + m.width / 2, cy = m.top + m.height / 2 - s.top;
        const reach = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, tall - cy));
        zoomMax = reach / (m.width * 0.345 * 1.04) * 1.04;
        wake();
    };

    const goTo = function (i) {
        const top = deck.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + (STARTS[i] + 0.45) * tall, behavior: 'smooth' });
    };
    buttons.forEach(function (b, i) { b.addEventListener('click', function () { goTo(i); }); });
    // Tabbing into a slide that is off screen brings that slide in.
    slides.forEach(function (s, i) {
        s.el.addEventListener('focusin', function (e) { if (live && index !== i + 1 && e.target.matches(':focus-visible')) goTo(i); });
    });

    // Without "overflow: clip" the browser may also scroll the stage sideways to a focused link.
    deckStage.addEventListener('scroll', function (e) { e.target.scrollLeft = e.target.scrollTop = 0; }, true);

    deck.style.setProperty('--slides', LAST);
    story.classList.add('is-live');
    deck.classList.add('is-behind');
    addEventListener('scroll', wake, { passive: true });
    // A phone's toolbar sliding away also counts as a resize, but nothing needs laying out again.
    addEventListener('resize', function () { if (sizeNow() === size) wake(); else measure(); });
    addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    measure();
})();
