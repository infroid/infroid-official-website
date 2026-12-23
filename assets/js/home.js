/* The whole site is one page of full-screen scenes: the seal story, one slide per product,
   the products linking up, the stewardship rings and the contact scene.
   Scroll position picks a target, and a damped follower moves towards it, so motion stays
   smooth at any wheel or trackpad speed. The browser's own scroll snapping (see "Stops")
   settles each scroll on a full scene. No scroll event is ever cancelled. */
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
    const root = document.documentElement;
    const svgEl = function (tag, attrs) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
        return el;
    };
    const htmlEl = function (tag, cls, text) {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text) el.textContent = text;
        if (tag === 'button') el.type = 'button';
        return el;
    };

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
    /* Each product screen becomes a loop: four steps around a ring, shown one at a time,
       closing on the result. It plays once when the slide arrives; the steps are buttons. */
    const buildLoop = function (screen) {
        const steps = Array.from(screen.querySelectorAll('ol li')).map(function (li) {
            return { label: li.querySelector('b').textContent, text: li.querySelector('span').textContent };
        });
        steps.push({ label: 'Result', text: screen.querySelector('.slide-result span').textContent });
        const last = steps.length - 1;

        const ring = htmlEl('div', 'loop-ring'), svg = svgEl('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' });
        svg.appendChild(svgEl('circle', { 'class': 'loop-track', cx: 60, cy: 60, r: 46 }));
        const trace = svgEl('path', { 'class': 'loop-trace', d: 'M60 14A46 46 0 1 1 59.99 14', pathLength: 1 });
        svg.appendChild(trace);
        const dots = steps.slice(0, last).map(function (st, k) {
            const a = k / last * Math.PI * 2;
            return svg.appendChild(svgEl('circle', { 'class': 'loop-dot', cx: 60 + 46 * Math.sin(a), cy: 60 - 46 * Math.cos(a), r: 5 }));
        });
        const count = svg.appendChild(svgEl('text', { 'class': 'loop-count', x: 60, y: 71 }));
        svg.appendChild(svgEl('path', { 'class': 'loop-check', d: 'M45 61l10 10 20-22' }));
        ring.appendChild(svg);

        const text = htmlEl('div', 'loop-text'), label = htmlEl('b'), line = htmlEl('p');
        text.setAttribute('aria-live', 'off');
        text.appendChild(label); text.appendChild(line);

        const bar = htmlEl('div', 'loop-steps');
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'Steps');
        let timer = 0, at = -1, speaking = false;
        const show = function (k) {
            at = k;
            const st = steps[Math.max(k, 0)];
            label.textContent = k === last ? 'Solved' : st.label;
            line.textContent = st.text;
            count.textContent = k < 0 ? '' : Math.min(k + 1, last);
            trace.style.strokeDashoffset = 1 - Math.max(k, 0) / last;
            dots.forEach(function (d, i) { d.classList.toggle('on', i <= k); });
            ring.classList.toggle('done', k === last);
            Array.prototype.forEach.call(bar.children, function (b, i) { b.setAttribute('aria-current', String(i === k)); });
            text.classList.remove('swap');
            void text.offsetWidth; // restart the small entrance of the new line
            text.classList.add('swap');
        };
        const stop = function () { clearTimeout(timer); timer = 0; };
        const play = function () {
            stop();
            const next = function (k) { show(k); if (k < last) timer = setTimeout(next, 1150, k + 1); };
            timer = setTimeout(next, 380, 0);
        };
        steps.forEach(function (st, k) {
            const b = htmlEl('button', k === last ? 'loop-done' : '', k === last ? '' : st.label);
            if (k === last) {
                b.setAttribute('aria-label', 'Result');
                b.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
            }
            b.addEventListener('click', function () { stop(); show(k); });
            bar.appendChild(b);
        });
        screen.appendChild(ring); screen.appendChild(text); screen.appendChild(bar);
        show(-1);
        return {
            play: play,
            reset: function () { stop(); show(-1); },
            // Only the slide on screen announces its steps; a loop left mid-way jumps to its result.
            current: function (on) {
                if (on !== speaking) {
                    speaking = on;
                    text.setAttribute('aria-live', on ? 'polite' : 'off');
                }
                if (!on && timer) { stop(); show(last); }
            }
        };
    };

    const slides = Array.from(deck.querySelectorAll('.slide')).map(function (el) {
        const shade = document.createElement('div');
        shade.className = 'shade';
        el.appendChild(shade);
        return {
            el: el, shade: shade, dir: el.classList.contains('from-left') ? -1 : 1, solved: false,
            loop: buildLoop(el.querySelector('.slide-screen')),
            parts: [[el.querySelector('.slide-name'), 14], [el.querySelector('.slide-copy'), 26], [el.querySelector('.slide-screen'), 42]]
        };
    });
    /* After the products come three more scenes on the same pinned stage: the products
       linking up, the stewardship rings and the contact scene. */
    const N = slides.length, LAST = N + 3;
    // Scroll distance, in screens from the moment the deck pins, at which each scene takes over.
    const STARTS = Array.from({ length: LAST }, function (s, i) { return i + 0.55; });

    /* ---------- Products link up ---------- */
    const compound = $('compound'), map = compound.querySelector('.compound-map'), copy = compound.querySelector('.compound-copy');
    const linkSvg = map.querySelector('.links');
    const nodeEls = Array.from(map.querySelectorAll('.node'));
    const pairEls = Array.from(compound.querySelectorAll('.pairs li'));
    const pairDots = htmlEl('div', 'pair-dots');
    pairDots.setAttribute('role', 'group');
    pairDots.setAttribute('aria-label', 'Choose a combination');
    compound.querySelector('.pairs').after(pairDots);
    let nodes = [], hub = { x: 0, y: 0 }, slot = { x: 0, y: 0, k: 1 }, reach = 0, stageW = innerWidth, arcPeak = 0;
    let pairAt = -1, pairTimer = 0, pairHeld = false;
    const setPair = function (j) {
        pairAt = j;
        pairEls.forEach(function (li, k) { li.classList.toggle('on', k === j); });
        links.forEach(function (l, k) { l.line.classList.toggle('on', k === j); });
        nodeEls.forEach(function (n, k) { n.classList.toggle('on', links[j].ends.indexOf(k) >= 0); });
        Array.prototype.forEach.call(pairDots.children, function (b, k) { b.setAttribute('aria-current', String(k === j)); });
    };
    const holdPair = function (j) { pairHeld = true; clearInterval(pairTimer); pairTimer = 0; setPair(j); };
    const links = pairEls.map(function (li, j) {
        const ends = li.dataset.pair.split(' ').map(Number);
        const line = linkSvg.appendChild(svgEl('path', { 'class': 'link', pathLength: 1 }));
        const hit = linkSvg.appendChild(svgEl('path', { 'class': 'link-hit' }));
        const dot = pairDots.appendChild(htmlEl('button'));
        dot.setAttribute('aria-label', li.querySelector('b').textContent);
        dot.addEventListener('click', function () { holdPair(j); });
        hit.addEventListener('pointerenter', function () { holdPair(j); });
        hit.addEventListener('click', function () { holdPair(j); });
        return { ends: ends, line: line, hit: hit };
    });
    setPair(0);
    // The combinations take turns until the visitor picks one.
    const cyclePairs = function (on) {
        if (!on) { clearInterval(pairTimer); pairTimer = 0; pairHeld = false; return; }
        if (!pairTimer && !pairHeld) pairTimer = setInterval(function () { setPair((pairAt + 1) % links.length); }, 3200);
    };

    /* ---------- Stewardship rings and the contact scene ---------- */
    const outro = $('about'), panel = outro.querySelector('.outro-panel'), end = outro.querySelector('.outro-end');
    const outroMark = $('outro-mark'), slotEl = outro.querySelector('.outro-slot');
    const rings = [['.ring-blue', 1.3], ['.ring-yellow', 0.86], ['.ring-red', 0.42]].map(function (r) {
        const el = outroMark.querySelector(r[0]);
        return { el: el, out: r[1], width: Number(el.getAttribute('stroke-width')) };
    });
    Array.prototype.forEach.call(outro.querySelectorAll('.rings li'), function (li) {
        const on = function () { outro.dataset.ring = li.dataset.ring; }, off = function () { delete outro.dataset.ring; };
        li.addEventListener('pointerenter', on); li.addEventListener('pointerleave', off);
        li.addEventListener('focusin', on); li.addEventListener('focusout', off);
    });
    const slideAt = follower(0.3, 2);
    let index = 0, section = null;
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const markNav = function () {
        const x = slideAt.x;
        const now = zoomAt.x < 0.5 ? '' : x < N + 0.5 ? '#products' : x < N + 1.5 ? '#compound' : x < N + 2.5 ? '#about' : '#contact';
        if (now === section) return;
        section = now;
        navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === now); });
    };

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
        const x = slideAt.x, narrow = innerWidth <= 820, wide = narrow ? 0.5 : 1;
        const place = function (k) { return clamp(x - k, 0, 1); };
        // How far the three closing scenes have come in.
        const linkIn = place(N), ringsIn = place(N + 1), endIn = place(N + 2);
        const gather = ramp(0, 0.9, linkIn), fold = ramp(0, 0.62, ringsIn);
        intro.style.transform = 'translate3d(' + -22 * place(0) + '%,0,0)';
        deck.classList.toggle('is-mini', linkIn > 0.012);
        slides.forEach(function (s, i) {
            const arrive = place(i), next = slides[i + 1], leave = next ? place(i + 1) : 0;
            if (linkIn > 0) {
                /* Zoom out: every product page shrinks to a tile in one row, in the order
                   they arrived. Later the tiles fold into the point the seal grows from. */
                const n = nodes[i];
                const tx = (n.x + (hub.x - n.x) * fold - stageW / 2) * gather;
                const ty = (n.y + (hub.y - n.y) * fold - tall / 2) * gather;
                s.el.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + (1 + (n.k - 1) * gather) * (1 - 0.9 * fold) + ')';
                s.el.style.opacity = 1 - ramp(0.3, 0.62, ringsIn);
                s.shade.style.opacity = 0;
            } else {
                const shift = s.dir * (1 - arrive) * 100 - (next ? next.dir * leave * 22 : 0);
                s.el.style.transform = 'translate3d(' + shift + '%,0,0)';
                s.el.style.opacity = '';
                s.shade.style.opacity = 0.45 * leave;
            }
            // Depth: the name, the words and the product screen travel different distances.
            s.parts.forEach(function (p) { p[0].style.transform = 'translate3d(' + s.dir * (1 - arrive) * p[1] * wide + 'vw,0,0)'; });
            if (!s.solved && arrive > 0.86) { s.solved = true; s.el.classList.add('solved'); s.loop.play(); }
            if (s.solved && arrive < 0.05) { s.solved = false; s.el.classList.remove('solved'); s.loop.reset(); }
            s.loop.current(Math.round(x) === i + 1);
        });
        bar.style.transform = 'translateY(' + Math.max(1 - ramp(0.15, 0.8, x), ramp(N + 0.02, N + 0.5, x)) * 110 + '%)';
        bar.style.setProperty('--p', clamp(x / N, 0, 1));
        const now = Math.round(x) - 1;
        buttons.forEach(function (b, i) { b.setAttribute('aria-current', String(i === now)); });

        compound.classList.toggle('off', x < N - 0.02 || ringsIn > 0.7);
        compound.classList.toggle('lit', linkIn > 0.6 && ringsIn < 0.12);
        links.forEach(function (l, j) {
            const drawn = ramp(0.5 + j * 0.04, 0.84 + j * 0.03, linkIn) * (1 - ramp(0, 0.25, ringsIn));
            l.line.style.strokeDashoffset = 1 - drawn;
            l.line.style.opacity = drawn > 0 ? 1 : 0;
        });
        cyclePairs(linkIn > 0.9 && ringsIn < 0.1);

        /* The paper opens as a circle from where the tiles met; the seal grows there and its
           three rings lift off. For the last scene the rings close and the seal moves up. */
        outro.classList.toggle('off', ringsIn <= 0);
        if (ringsIn > 0) {
            outro.style.clipPath = ringsIn >= 1 ? 'none' : 'circle(' + reach * Math.pow(ramp(0.1, 0.95, ringsIn), 1.6) + 'px at ' + hub.x + 'px ' + hub.y + 'px)';
            const move = ramp(0, 0.85, endIn), appear = ramp(0.08, 0.7, ringsIn);
            outroMark.style.transform = 'translate(-50%,-50%) translate3d(' + (slot.x - hub.x) * move + 'px,' + (slot.y - hub.y) * move + 'px,0) scale(' +
                (1 + (slot.k - 1) * move) * (0.2 + 0.8 * appear) + ') rotate(' + -30 * (1 - appear) + 'deg)';
            const spread = ramp(0.45, 1, ringsIn) * (1 - ramp(0, 0.6, endIn));
            rings.forEach(function (r) {
                const size = 1 + r.out * spread;
                r.el.style.transform = 'scale(' + size + ')';
                r.el.setAttribute('stroke-width', (r.width + (2.6 - r.width) * ramp(0, 0.3, spread)) / size);
            });
            const away = 102 * ramp(0, 0.85, endIn); // a little past the edge, so its seam leaves too
            panel.style.transform = narrow ? 'translate3d(0,' + away + '%,0)' : 'translate3d(' + -away + '%,0,0)';
            outro.classList.toggle('lit-a', ringsIn > 0.6 && endIn < 0.2);
            outro.classList.toggle('lit-b', endIn > 0.6);
        }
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
        zoomAt.target = clamp(1 - (story.getBoundingClientRect().bottom - tall) / (tall * 0.94), 0, 1);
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
        markNav();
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
    const clearScenes = function () {
        outroMark.style.transform = panel.style.transform = outro.style.clipPath = '';
        rings.forEach(function (r) { r.el.style.transform = ''; r.el.setAttribute('stroke-width', r.width); });
    };
    // Where the tiles, the arcs between them and the seal sit, read from the laid-out page.
    const measureScenes = function () {
        const st = deckStage.getBoundingClientRect();
        stageW = st.width;
        map.style.setProperty('--tiles', N);
        map.style.setProperty('--ratio', stageW / tall);
        const box = map.getBoundingClientRect();
        const pads = nodeEls.map(function (n) { return n.firstElementChild.getBoundingClientRect(); });
        nodes = pads.map(function (r) { return { x: r.left + r.width / 2 - st.left, y: r.top + r.height / 2 - st.top, k: r.width / stageW }; });
        const rise = clamp(tall * 0.06, 30, 60), y = pads[0].top - box.top - 10;
        links.forEach(function (l) {
            const a = l.ends[0], b = l.ends[1], span = Math.abs(b - a), lean = pads[0].width * (0.31 - 0.1 * span) * Math.sign(b - a);
            const x1 = pads[a].left + pads[a].width / 2 - box.left + lean, x2 = pads[b].left + pads[b].width / 2 - box.left - lean, h = rise * (span + 0.6);
            const d = 'M' + x1 + ' ' + y + 'C' + x1 + ' ' + (y - h) + ' ' + x2 + ' ' + (y - h) + ' ' + x2 + ' ' + y;
            l.line.setAttribute('d', d); l.hit.setAttribute('d', d);
        });
        arcPeak = pads[0].top - 10 - rise * 3.6 * 0.75;
        clearScenes();
        const m = outroMark.getBoundingClientRect(), sl = slotEl.getBoundingClientRect();
        hub = { x: m.left + m.width / 2 - st.left, y: m.top + m.height / 2 - st.top };
        slot = { x: sl.left + sl.width / 2 - st.left, y: sl.top + sl.height / 2 - st.top, k: sl.width / m.width };
        reach = Math.hypot(Math.max(hub.x, stageW - hub.x), Math.max(hub.y, tall - hub.y)) + 2;
    };
    // Laid-out position only: offsetTop ignores the transforms that hide a scene's words.
    const foot = end.querySelector('.end-foot');
    const within = function (box, first, last, floor) {
        return first.offsetTop >= (box === end ? 64 : 0) && last.offsetTop + last.offsetHeight <= floor;
    };
    const fits = function (spare) {
        const room = screenHeight('svh') - bar.offsetHeight - spare;
        measureScenes();
        return slides.every(function (s) {
            const tops = s.parts.map(function (p) { return p[0].offsetTop; });
            const ends = s.parts.map(function (p) { return p[0].offsetTop + p[0].offsetHeight; });
            return Math.max.apply(null, ends) - Math.min.apply(null, tops) <= room;
        }) && copy.getBoundingClientRect().bottom <= arcPeak
            && within(panel, panel.firstElementChild, panel.lastElementChild, panel.clientHeight - parseFloat(getComputedStyle(panel).paddingBottom))
            && within(end, slotEl, foot.previousElementSibling, foot.offsetTop);
    };
    const layOut = function () {
        deck.classList.add('is-live');
        deck.classList.remove('is-compact');
        live = fits(96);
        if (!live) { deck.classList.add('is-compact'); live = fits(16); }
        if (live) return;
        deck.classList.remove('is-live', 'is-compact', 'is-mini');
        intro.style.transform = '';
        clearScenes();
        cyclePairs(false);
        compound.classList.remove('off', 'lit');
        outro.classList.remove('off', 'lit-a', 'lit-b');
        slides.forEach(function (s) {
            s.el.style.transform = s.el.style.opacity = '';
            s.parts.forEach(function (p) { p[0].style.transform = ''; });
        });
    };

    /* ---------- Stops: where a scroll comes to rest ----------
       One stop per scene, and links to a scene go to its stop. On touch screens the browser's
       own scroll snapping settles each swipe on a stop (one invisible marker per stop).
       With a mouse or trackpad that snapping springs back after a single wheel notch, so
       there the page is eased to the next stop in the direction of the scroll instead.
       Either way the visitor's own scroll is never cancelled. */
    const holder = document.body.appendChild(htmlEl('div', 'stops'));
    const touchFirst = matchMedia('(hover: none) and (pointer: coarse)').matches;
    let stops = [], pending = location.hash.slice(1), rest = 0, idle = 0, touching = false, wheeled = 0;
    const nearest = function (y) {
        let best = 0;
        stops.forEach(function (s, i) { if (Math.abs(s - y) < Math.abs(stops[best] - y)) best = i; });
        return best;
    };
    const settleSoon = function () { clearTimeout(idle); idle = setTimeout(settle, 110); };
    const settle = function () {
        if (!live || touchFirst || touching || !stops.length) return;
        // A trackpad keeps sending the tail of a swipe after the page has stopped: wait it out.
        if (performance.now() - wheeled < 90) { settleSoon(); return; }
        const y = scrollY, moved = y - stops[rest];
        let to = nearest(y);
        if (Math.abs(stops[to] - y) < 2) { rest = to; return; }
        // A short scroll still means "next": go on in its direction rather than spring back.
        if (to === rest && Math.abs(moved) > 32) to = clamp(rest + Math.sign(moved), 0, stops.length - 1);
        scrollTo({ top: stops[to], behavior: 'smooth' });
    };
    addEventListener('scroll', settleSoon, { passive: true });
    addEventListener('touchstart', function () { touching = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (type) {
        addEventListener(type, function () { touching = false; settleSoon(); }, { passive: true });
    });
    // One notch of a mouse wheel: glide straight to the next stop, without waiting for the pause.
    addEventListener('wheel', function (e) {
        wheeled = performance.now();
        if (!live || touchFirst || e.ctrlKey || !e.deltaY || !stops.length) return;
        const notch = e.deltaMode === 1 || (e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && Math.abs(e.deltaY) >= 50);
        if (!notch) return;
        const y = scrollY, down = e.deltaY > 0;
        let to = -1;
        stops.forEach(function (s, i) { if (down ? s > y + 2 && to < 0 : s < y - 2) to = i; });
        if (to < 0) return;
        clearTimeout(idle);
        requestAnimationFrame(function () { scrollTo({ top: stops[to], behavior: 'smooth' }); });
    }, { passive: true });
    const places = { top: 0, story: 0, products: chapters.length, compound: chapters.length + N + 1, systems: chapters.length + N + 1, about: chapters.length + N + 2, contact: chapters.length + N + 3 };
    slides.forEach(function (s, i) { places[s.el.id] = chapters.length + 1 + i; });
    const setStops = function () {
        stops = [];
        if (live) {
            const pin = innerWidth <= 820 ? stage.offsetHeight : 0; // on phones the seal stays pinned above the words
            chapters.forEach(function (ch, i) { stops.push(i ? Math.round(ch.getBoundingClientRect().top + scrollY - pin) : 0); });
            const top = Math.round(deck.getBoundingClientRect().top + scrollY);
            for (let k = 0; k <= LAST; k += 1) stops.push(top + k * tall);
        }
        while (holder.children.length > stops.length) holder.lastChild.remove();
        stops.forEach(function (y, i) { (holder.children[i] || holder.appendChild(htmlEl('i'))).style.top = y + 'px'; });
        root.classList.toggle('snap', live && touchFirst);
        rest = nearest(scrollY);
    };
    const go = function (id, smooth) {
        if (!live || !(id in places)) return false;
        if (smooth) pending = ''; // the visitor chose a scene: the link that opened the page no longer applies
        scrollTo({ top: stops[places[id]], behavior: smooth ? 'smooth' : 'instant' });
        return true;
    };
    // What a link to each scene hands the keyboard focus to.
    const targets = { top: story, story: story, products: intro, compound: compound, systems: compound, about: panel, contact: end };
    slides.forEach(function (s) { targets[s.el.id] = s.el; });
    Object.keys(targets).forEach(function (id) { targets[id].tabIndex = -1; targets[id].dataset.scene = ''; });

    let size = '';
    const sizeNow = function () { return innerWidth + 'x' + screenHeight('svh'); };
    const measure = function () {
        size = sizeNow();
        tall = screenHeight('lvh');
        layOut();
        setStops();
        if (pending) go(pending, false); // a link that opened the page part-way down
        // How much the seal must grow for its black to reach the furthest corner.
        const m = $('story-mark').getBoundingClientRect(), s = stage.getBoundingClientRect();
        const cx = m.left + m.width / 2, cy = m.top + m.height / 2 - s.top;
        const reach = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, tall - cy));
        zoomMax = reach / (m.width * 0.345 * 1.04) * 1.04;
        wake();
    };

    buttons.forEach(function (b, i) { b.addEventListener('click', function () { go(slides[i].el.id, true); }); });
    nodeEls.forEach(function (n) {
        n.addEventListener('click', function () { if (go(n.dataset.go, true)) history.replaceState(null, '', '#' + n.dataset.go); });
    });
    // Tabbing into a scene that is off screen brings that scene in.
    const bring = function (el, id, k) {
        el.addEventListener('focusin', function (e) { if (live && index !== k && e.target.matches(':focus-visible')) go(id, true); });
    };
    slides.forEach(function (s, i) { bring(s.el, s.el.id, i + 1); });
    bring(compound, 'compound', N + 1); bring(panel, 'about', N + 2); bring(end, 'contact', N + 3);
    document.addEventListener('click', function (e) {
        const a = e.target.closest('a[href^="#"]');
        const id = a ? a.getAttribute('href').slice(1) : '';
        if (!a || !go(id, true)) return;
        e.preventDefault();
        targets[id].focus({ preventScroll: true });
        history.replaceState(null, '', a.getAttribute('href') === '#top' ? location.pathname + location.search : a.getAttribute('href'));
    });
    addEventListener('hashchange', function () { go(location.hash.slice(1), false); });
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (type) {
        addEventListener(type, function () { pending = ''; }, { passive: true, once: true });
    });

    // Without "overflow: clip" the browser may also scroll the stage sideways to a focused link.
    deckStage.addEventListener('scroll', function (e) { e.target.scrollLeft = e.target.scrollTop = 0; }, true);

    deck.style.setProperty('--scenes', LAST);
    story.classList.add('is-live');
    deck.classList.add('is-behind');
    addEventListener('scroll', wake, { passive: true });
    // A phone's toolbar sliding away also counts as a resize, but nothing needs laying out again.
    addEventListener('resize', function () { if (sizeNow() === size) wake(); else measure(); });
    addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    measure();
})();
