// Shared by page rendering and the search worker. Guide overrides are
// scoped to the result page, not the page where the search started.
export function translator(dictionary, page) {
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
      // The final item in an import path names the format or product.
      const importSource = label.startsWith('All Boards → Add Board → Import → Import board → ');
      const parts = label.split(separator).map((part, index, path) => {
        if (importSource && index === 4 && path.length === 5) return part;
        return /^[A-Z]{2,}$/.test(part) ? part : heading(part);
      });
      if (parts.every(Boolean)) value = parts.join(separator);
    }
    if (!title) return value;
    return (value || label) + ' · ' + (lookup('WeKan Docs') || 'WeKan ' + (lookup('Docs') || 'Docs'));
  }

  // The advisory's own name also identifies it in links and search results.
  function advisoryTitle(key) {
    const prefix = 'WeKan — Hall of Fame / ';
    if (!page?.startsWith('/hall-of-fame/') || !key.startsWith(prefix)) return;
    const label = lookup('Hall of Fame');
    if (label) return 'WeKan — ' + label + ' / ' + key.slice(prefix.length);
  }

  return function translate(original) {
    const key = original.trim().replace(/\s+/gu, ' ');
    if (!key) return;
    const value = lookup(key) ?? (isGuide ? guideLabel(key) : advisoryTitle(key));
    if (!value || value === key) return;
    // A guide translation may start a new sentence after an inline code
    // element, or add a comma after a link where English had only a space.
    const joinsPrevious = isGuide && /^[.,]\s/u.test(value);
    // When the translation drops a comma after an inline label, retain
    // the space that separated the next word from the English comma.
    const needsSpace = isGuide && /^,\s/u.test(original) && /^\p{L}/u.test(value);
    const leading = original.slice(0, original.length - original.trimStart().length);
    const prefix = joinsPrevious ? '' : needsSpace ? ' ' : leading;
    return prefix + value + original.slice(original.trimEnd().length);
  };
}
