(() => {
  const get = id => document.getElementById(id);
  const dialog = get('site-search');
  const input = get('search-query');
  const list = get('search-results');
  const more = get('search-more');
  let worker, timer, pattern;
  let id = 0;
  let hits = [];
  let shown = 0;

  function status(state) {
    for (const name of ['loading', 'empty', 'error']) {
      get('search-' + name).hidden = state !== name;
    }
    get('search-count').textContent = hits.length ? hits.length.toLocaleString() : '';
  }

  function highlight(element, text) {
    let offset = 0;
    for (const match of text.matchAll(pattern)) {
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      element.append(text.slice(offset, match.index), mark);
      offset = match.index + match[0].length;
    }
    element.append(text.slice(offset));
  }

  function showBatch() {
    // A URL selection can override storage, including when storage is disabled.
    // Carry only the validated picker value, leaving unrelated parameters behind.
    const requested = new URLSearchParams(location.search).get('lang');
    const language = get('site-language')?.value;
    const suffix = requested === '' ? '?lang=' :
      requested && language ? '?lang=' + encodeURIComponent(language) : '';
    const end = Math.min(shown + 20, hits.length);
    for (; shown < end; shown++) {
      const { path, title, snippet } = hits[shown];
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = path.split('/').map(encodeURIComponent).join('/') + suffix;
      highlight(link, title);
      const url = document.createElement('small');
      url.textContent = path;
      const excerpt = document.createElement('p');
      highlight(excerpt, snippet);
      item.append(link, url, excerpt);
      list.append(item);
    }
    more.hidden = shown === hits.length;
  }

  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
  }

  function failed() {
    stop();
    status('error');
  }

  function search() {
    clearTimeout(timer);
    id++;
    dialog.scrollTop = 0;
    list.replaceChildren();
    hits = [];
    shown = 0;
    more.hidden = true;
    const query = input.value.trim().replace(/\s+/gu, ' ');
    status(query ? 'loading' : '');
    if (!query) return;
    pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
    const request = id;
    timer = setTimeout(async () => {
      // Share the dictionary selected by the page, including locale fallback.
      const dictionary = worker ? undefined : await globalThis.wekanTranslation;
      if (request !== id || !dialog.open) return;
      if (!worker) {
        worker = new Worker('/search/search-worker.js', { type: 'module' });
        worker.onerror = failed;
        worker.onmessage = ({ data }) => {
          if (data.id !== id) return;
          if (data.error) return failed();
          hits = data.hits;
          status(hits.length ? '' : 'empty');
          showBatch();
        };
      }
      worker.postMessage({ query, id, dictionary });
    }, 200);
  }

  get('open-search').addEventListener('click', () => {
    dialog.showModal();
    input.select();
    if (input.value) search();
  });
  input.addEventListener('input', search);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !get('search-error').hidden) search();
  });
  more.addEventListener('click', showBatch);
  dialog.addEventListener('close', stop);
})();
