// Drives the console: which tile, panel and backdrop are shown, and the keyboard.
// Every row and panel is already in the HTML (ConsoleStage.razor). The selected item lives in the
// address ('card/projects/#gravity'), which carries it across reloads and the back button.
(function () {
    'use strict';

    const VIDEO_DELAY = 1600;
    const RETURN_KEY = 'console-return';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    /** The part of the page that is in charge: the tiles, a case study or the not-found text. */
    const stage = document.querySelector('[data-stage]');
    let videoTimer = 0;

    const all = (selector, root) => Array.from((root || document).querySelectorAll(selector));
    const tiles = () => all('.tiles:not([hidden]) .tile', stage);
    const selectedTile = () => stage.querySelector('.tiles:not([hidden]) .tile[aria-current]');
    const isPlainClick = (event) => event.button === 0
        && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

    function setCurrent(elements, current, value) {
        for (const element of elements) {
            if (element === current) element.setAttribute('aria-current', value);
            else element.removeAttribute('aria-current');
        }
    }

    function showTab(id) {
        const links = all('[data-tab-link]');
        const link = links.find((candidate) => candidate.dataset.tabLink === id);
        setCurrent(links, link, 'page');
        if (!link) return;
        const bar = link.parentElement;
        bar.scrollLeft = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
    }

    function showBackdrop({ backdrop, backdropSet, backdropClass, video }) {
        clearTimeout(videoTimer);
        const layer = document.querySelector('.backdrop');
        all('video', layer).forEach((clip) => clip.remove());
        if (!backdrop) {
            all('.is-on', layer).forEach((picture) => picture.classList.remove('is-on'));
            return;
        }

        const key = `${backdrop}|${backdropClass || ''}`;
        let image = all('img', layer).find((candidate) => candidate.dataset.key === key);
        if (!image) {
            image = new Image();
            image.dataset.key = key;
            image.alt = '';
            image.className = backdropClass || '';
            // Only a change of picture fades.
            const isFirst = !layer.firstChild;
            if (isFirst) {
                image.decoding = 'sync';
                image.setAttribute('fetchpriority', 'high');
                image.classList.add('is-on');
            }
            if (backdropSet) {
                image.sizes = '100vw';
                image.srcset = backdropSet;
            }
            image.src = backdrop;
            layer.append(image);
            if (!isFirst) image.getBoundingClientRect(); // Makes the fade start from transparent.
        }
        all('img', layer).forEach((picture) => picture.classList.toggle('is-on', picture === image));

        const savesData = navigator.connection && navigator.connection.saveData;
        if (!video || reducedMotion.matches || savesData) return;
        videoTimer = setTimeout(() => {
            const clip = document.createElement('video');
            Object.assign(clip, { muted: true, loop: true, playsInline: true, src: video });
            clip.addEventListener('canplay', () => clip.classList.add('is-on'), { once: true });
            layer.append(clip);
            clip.play().catch(() => { /* Autoplay is blocked: the picture stays. */ });
        }, VIDEO_DELAY);
    }

    /** Shows an item of the current page. Without an id, or with an unknown one, the first. */
    function select(id, { focus = false } = {}) {
        const rows = all('.tiles', stage);
        const byTab = rows.find((row) => row.dataset.tab === id);
        const tile = (byTab && byTab.querySelector('.tile'))
            || all('.tile', stage).find((candidate) => candidate.dataset.item === id)
            || all('.tile', stage).find((candidate) => candidate.dataset.item === stage.dataset.initial)
            || stage.querySelector('.tile');
        const row = tile.closest('.tiles');

        rows.forEach((candidate) => { candidate.hidden = candidate !== row; });
        setCurrent(all('.tile', stage), tile, 'true');
        let shown;
        for (const panel of all('.panel', stage)) {
            panel.hidden = panel.dataset.panel !== tile.dataset.item;
            if (!panel.hidden) shown = panel;
        }
        shown.parentElement.scrollTop = 0;

        showTab(row.dataset.tab);
        showBackdrop(shown.dataset);
        if (focus) tile.focus({ preventScroll: true });
        // The tile before the selected one stays in view, as a hint that there is more to the left.
        const previous = tile.parentElement.previousElementSibling;
        row.scrollTo({
            left: previous ? previous.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft) : 0,
            behavior: reducedMotion.matches || !focus ? 'auto' : 'smooth'
        });
    }

    /** Selects an item and puts it in the address. Not a history entry: Back leaves the page. */
    function go(hash, focus) {
        history.replaceState(history.state, '', `${location.pathname}${location.search}#${hash}`);
        select(hash, { focus });
    }

    const openCaseStudy = () => {
        const link = stage.querySelector('.panel:not([hidden]) a[data-case-study]');
        if (link) link.click();
    };

    function onClick(event) {
        const link = event.target.closest && event.target.closest('a[href]');
        if (!link || !isPlainClick(event)) return;

        if (link.matches('.tile')) {
            event.preventDefault();
            if (link.hasAttribute('aria-current')) openCaseStudy();
            else go(link.dataset.item, true);
        } else if (link.matches('[data-tab-link]')) {
            // A tab of the page that is already open. The others are ordinary links.
            const row = all('.tiles', stage).find((candidate) => candidate.dataset.tab === link.dataset.tabLink);
            if (!row) return;
            event.preventDefault();
            if (row.hidden || selectedTile() !== row.querySelector('.tile')) go(link.dataset.tabLink, false);
        } else if (link.matches('[data-case-study]')) {
            rememberReturn(selectedTile().getAttribute('href'));
        } else if (link.matches('.case__back')) {
            const target = returnTarget();
            if (target) link.setAttribute('href', target);
        }
    }

    // A case study opens from the home page or from the project list; Back leads to where it was.
    function rememberReturn(href) {
        try {
            sessionStorage.setItem(RETURN_KEY, href);
        } catch { /* Storage is blocked: Back leads to the project list. */ }
    }

    function returnTarget() {
        try {
            const href = sessionStorage.getItem(RETURN_KEY);
            const slug = location.pathname.split('/').filter(Boolean).pop();
            return href && href.endsWith(`#${slug}`) ? href : null;
        } catch {
            return null;
        }
    }

    function onKeyDown(event) {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

        if (event.key === 'Escape') {
            const back = stage.querySelector('.case__back');
            if (back) back.click();
            return;
        }

        // Case studies scroll, so the arrows keep their usual meaning there.
        if (!stage.matches('.stage')) return;
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step) return;

        event.preventDefault();
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            const row = tiles();
            const next = row[(row.indexOf(selectedTile()) + step + row.length) % row.length];
            go(next.dataset.item, true);
        } else {
            const links = all('[data-tab-link]');
            const current = links.findIndex((link) => link.hasAttribute('aria-current'));
            links[(current + step + links.length) % links.length].click();
        }
    }

    function showTime() {
        document.querySelector('.console__clock').textContent = new Date().toLocaleTimeString('en-US', {
            hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles'
        });
    }

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('hashchange', () => {
        if (stage.matches('.stage')) select(decodeURIComponent(location.hash.slice(1)));
    });
    // The address of the skip link would resolve against <base>.
    document.querySelector('.skip-link').addEventListener('click', (event) => {
        event.preventDefault();
        document.getElementById('main-content').focus();
    });

    if (stage.matches('.stage')) {
        select(decodeURIComponent(location.hash.slice(1)));
    } else {
        showTab(stage.dataset.tab);
        showBackdrop(stage.dataset);
    }
    showTime();
    setInterval(showTime, 15000);
})();
