// Clips and embeds of the case studies (MediaFrame.razor, DeferredEmbed.razor). Both are heavy, so
// nothing is fetched until the visitor gets to it.
(function () {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function observe(elements, onChange, options) {
        const observer = new IntersectionObserver((entries) => entries.forEach(onChange), options);
        elements.forEach((element) => observer.observe(element));
    }

    /** Plays a muted loop while it is on screen, except for visitors who paused it or prefer less motion. */
    function autoplay(videos) {
        const pausedByScroll = new WeakSet();
        const pausedByVisitor = new WeakSet();
        for (const video of videos) {
            video.addEventListener('play', () => pausedByVisitor.delete(video));
            video.addEventListener('pause', () => {
                if (!pausedByScroll.delete(video)) pausedByVisitor.add(video);
            });
        }
        observe(videos, ({ target, isIntersecting }) => {
            if (!isIntersecting) {
                if (target.paused) return;
                pausedByScroll.add(target);
                target.pause();
            } else if (!pausedByVisitor.has(target) && !reducedMotion.matches) {
                target.play().catch(() => { /* Blocked or missing: the poster stays. */ });
            }
        }, { threshold: 0.25 });
    }

    function mount(box) {
        if (!box.dataset.embed) return;
        const frame = document.createElement('iframe');
        frame.title = box.dataset.embedTitle;
        frame.allow = 'autoplay; encrypted-media; picture-in-picture';
        frame.allowFullscreen = true;
        frame.src = box.dataset.embed;
        delete box.dataset.embed;
        box.replaceChildren(frame);
    }

    const embeds = document.querySelectorAll('[data-embed]');
    embeds.forEach((box) => box.querySelector('button').addEventListener('click', () => {
        mount(box);
        box.querySelector('iframe').focus();
    }));
    // Not before the visitor scrolls: an embed that happens to be near the first screen would load for everyone.
    window.addEventListener('scroll', () => observe(embeds, ({ target, isIntersecting }) => {
        if (isIntersecting) mount(target);
    }, { rootMargin: '200px' }), { once: true, passive: true });

    // Clips wait for the page itself.
    window.addEventListener('load', () => autoplay(document.querySelectorAll('.media-frame video')));
})();
