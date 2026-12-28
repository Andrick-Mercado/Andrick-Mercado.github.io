// HeadOutlet appends to <head> without knowing about the tags that prerendering put into the page, so
// after boot each one exists twice. The app's own copy is always the later one: keep that.
export function removePrerenderedTags() {
    const latest = new Map();
    for (const element of document.head.querySelectorAll('title, [data-seo]')) {
        const key = [
            element.localName,
            element.getAttribute('name') ?? element.getAttribute('property') ?? element.getAttribute('rel')
        ].join(':');
        latest.get(key)?.remove();
        latest.set(key, element);
    }
}
