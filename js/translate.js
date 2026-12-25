// The source HTML always contains English. Only complete text nodes and
// accessible labels are eligible, never markup, links, code or form values.
(async () => {
  const locales = /* generated locales */ {};
  function preferredLocale() {
    const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const preference of preferences) {
      let tag = preference.toLowerCase().replaceAll('_', '-');
      while (tag) {
        if (tag === 'en' || tag.startsWith('en-')) return;
        if (Object.hasOwn(locales, tag)) return tag;
        tag = tag.split('-').slice(0, -1).join('-');
      }
    }
  }

  const tag = preferredLocale();
  if (!tag) return;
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
  const isGuide = page?.startsWith('/docs/');
  const docs = isGuide ? dictionary.__docs : undefined;
  const sources = [docs?.[page], docs?.['*'], dictionary].filter(Boolean);

  function lookup(key) {
    const source = sources.find(entries => Object.hasOwn(entries, key));
    const value = source?.[key];
    return typeof value === 'string' && value.trim() ? value : undefined;
  }

  // Reuse complete labels in documentation menu paths and headings such
  // as "Features / Rules" and "Rules (Automation)". Avoid partial prose.
  function heading(key) {
    const value = lookup(key);
    if (value) return value;
    const pair = key.match(/^([^()]+) \(([^()]+)\)$/u);
    if (!pair) return;
    const label = lookup(pair[1]);
    if (label) return label + ' (' + (lookup(pair[2]) || pair[2]) + ')';
  }

  function guideLabel(key) {
    const suffix = ' · WeKan Docs';
    const title = key.endsWith(suffix);
    const label = title ? key.slice(0, -suffix.length) : key;
    const separator = label.includes(' → ') ? ' → ' : ' / ';
    if (!title && !label.includes(separator) && !label.endsWith(')')) return;
    let value = heading(label);
    if (!value && label.includes(separator)) {
      const parts = label.split(separator).map(part => /^[A-Z]{2,}$/.test(part) ? part : heading(part));
      if (parts.every(Boolean)) value = parts.join(separator);
    }
    if (!title) return value;
    return (value || label) + ' · ' + (lookup('WeKan Docs') || 'WeKan ' + (lookup('Docs') || 'Docs'));
  }

  function translate(original) {
    const key = original.trim().replace(/\s+/gu, ' ');
    if (!key) return;
    const value = lookup(key) ?? (isGuide ? guideLabel(key) : undefined);
    if (!value || value === key) return;
    return original.slice(0, original.length - original.trimStart().length) +
      value + original.slice(original.trimEnd().length);
  }

  const skip = 'script,style,noscript,template,code,pre,kbd,samp,textarea,svg,math,[translate="no"],[contenteditable]';
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (parent.closest(skip)) continue;
    const value = translate(node.data);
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
})();
