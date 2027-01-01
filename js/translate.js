// The source HTML always contains English. Only complete text nodes and
// accessible labels are eligible, never markup, links, code or form values.
globalThis.wekanTranslation = (async () => {
  const locales = /* generated locales */ {};
  // Standard browser tags for catalogs with historical WeKan identifiers.
  const aliases = {
    'ja-hi': 'ja-hira', vep: 've-pp', vec: 've-cc', vls: 'vl-ss', war: 'wa-rr', 'es-419': 'es-la',
    'be-by': 'be-be', 'uz-arab': 'uz-ar', 'uz-latn': 'uz-la', iw: 'he', ji: 'yi',
    in: 'id', no: 'nb', yue: 'yue-cn', wuu: 'wuu-hans', 'zh-mo': 'zh-hant',
  };
  function knownLocale(tag) {
    if (Object.hasOwn(locales, tag)) return tag;
    if (Object.hasOwn(aliases, tag) && Object.hasOwn(locales, aliases[tag])) return aliases[tag];
  }
  const normalize = tag => tag.toLowerCase().replace(/[_@]/g, '-');
  function preferredLocale() {
    const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const preference of preferences) {
      let tag = normalize(preference);
      while (tag) {
        if (tag === 'en' || tag.startsWith('en-')) return;
        const known = knownLocale(tag);
        if (known) return known;
        tag = tag.split('-').slice(0, -1).join('-');
      }
    }
  }

  const storageKey = 'wekan.fi.language';
  const parameter = 'lang';
  let choice = '';
  try {
    choice = knownLocale(normalize(localStorage.getItem(storageKey) || '')) || '';
  } catch {
    // The page can still be translated when browser storage is disabled.
  }
  if (location.search) {
    const requested = new URLSearchParams(location.search).get(parameter);
    const override = requested === '' ? '' : requested && knownLocale(normalize(requested));
    if (override || requested === '') {
      choice = override;
      // Preserve a URL-only choice (including automatic detection) in the
      // generated docs navigation without changing the saved preference.
      for (const link of document.querySelectorAll('a[href^="/docs/"]:not([download])')) {
        const target = new URL(link.href);
        if (target.origin !== location.origin || !target.pathname.startsWith('/docs/') ||
            !target.pathname.endsWith('/') || target.searchParams.has(parameter)) continue;
        target.searchParams.set(parameter, choice);
        link.href = target.href;
      }
    }
  }

  const picker = document.getElementById?.('site-language');
  if (picker) {
    const seen = new Set();
    const entries = Object.entries(locales).sort((a, b) => a[0].length - b[0].length);
    const options = [];
    for (const [tag, [catalog, rtl, name]] of entries) {
      if (seen.has(catalog) || tag.startsWith('en-')) continue;
      seen.add(catalog);
      const option = new Option(name || catalog, tag);
      option.lang = tag;
      option.dir = rtl ? 'rtl' : 'ltr';
      option.translate = false;
      options.push(option);
    }
    options.sort((a, b) => a.text.localeCompare(b.text));
    picker.append(...options);
    const selected = choice && locales[choice][0];
    picker.value = options.find(option => locales[option.value][0] === selected)?.value || '';
    picker.hidden = false;
    picker.addEventListener('change', () => {
      const url = new URL(location.href);
      try {
        if (picker.value) localStorage.setItem(storageKey, picker.value);
        else localStorage.removeItem(storageKey);
        url.searchParams.delete(parameter);
      } catch {
        url.searchParams.set(parameter, picker.value);
      }
      if (url.href === location.href) location.reload();
      else location.replace(url.href);
    });
  }

  const tag = choice || preferredLocale();
  if (!tag || tag === 'en' || tag.startsWith('en-')) return;
  const [catalog, rtl] = locales[tag];
  let dictionary;
  try {
    const response = await fetch('/i18n/' + catalog + '.json');
    if (!response.ok) return;
    dictionary = await response.json();
    if (!dictionary || typeof dictionary !== 'object') return;
  } catch {
    return; // Offline or invalid catalog. Keep the original page intact.
  }

  // Mirror the whole layout only after the selected catalog has loaded.
  if (rtl) {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = tag;
    for (const element of document.querySelectorAll('pre,code,kbd,samp,input[type="url"],input[type="email"]')) {
      if (!element.hasAttribute('dir')) element.dir = 'ltr';
    }
  }

  const page = globalThis.location?.pathname?.replace(/index\.html$/, '');
  /* shared translator */
  const translate = translator(dictionary, page);

  const skip = 'script,style,noscript,template,code,pre,kbd,samp,textarea,svg,math,[translate="no"],[contenteditable]';
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (parent.closest(skip)) continue;
    // The following words of the README paragraph sit outside the bold label.
    const next = page === '/docs/' && parent.tagName === 'STRONG' && !node.nextSibling
      ? parent.nextSibling : node.nextSibling;
    const value = translate(node.data, next, 0, node.previousSibling);
    if (!value) continue;
    node.data = value;
    if (!parent.childElementCount) parent.lang = tag;
  }
  for (const element of document.querySelectorAll('[title],[alt],[aria-label],[placeholder]')) {
    if (element.closest(skip)) continue;
    for (const name of ['title', 'alt', 'aria-label', 'placeholder']) {
      const original = element.getAttribute(name);
      const value = original && translate(original);
      if (value) element.setAttribute(name, value);
    }
  }
  return dictionary;
})();
