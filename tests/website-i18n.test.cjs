'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync('_site/' + file, 'utf8');
const script = new vm.Script(read('i18n/translate.js'));

async function render(languages, fetchResult) {
  const requests = [];
  const label = {
    closest: () => null,
    getAttribute(name) { return name === 'title' ? 'Cards' : null; },
    setAttribute(name, value) { this[name] = value; },
  };
  const nodes = [' Home\n', 'Boards', 'Lists', 'Cards', 'Install', 'Home page', 'Status'].map(data => ({
    data, parentElement: {closest: () => null, childElementCount: 0},
  }));
  nodes.at(-1).parentElement.closest = skip => skip.includes('code');
  let i = 0;
  await script.runInNewContext({
    navigator: {languages, language: 'fi-FI'},
    NodeFilter: {SHOW_TEXT: 4},
    document: {
      createTreeWalker: () => ({nextNode: () => nodes[i++]}),
      querySelectorAll: () => [label],
    },
    fetch: async url => {
      requests.push(url);
      if (fetchResult) return fetchResult();
      return {ok: true, json: () => JSON.parse(read(url.slice(1)))};
    },
  });
  return {requests, nodes, label};
}

test('the site and a nested guide are English before JavaScript runs', () => {
  for (const path of ['index.html', 'docs/Features/Cards/index.html', 'hall-of-fame/index.html']) {
    const html = read(path);
    assert.match(html, /<script defer src="\/i18n\/translate.js"><\/script>/);
    assert.doesNotMatch(html, />Koti</);
  }
  assert.match(read('index.html'), /<b>Home<\/b>/);
  assert.match(read('docs/Features/Cards/index.html'), />Home<\/a>/);
});

test('one Finnish dictionary translates complete labels and keeps unknown English and code', async () => {
  const {requests, nodes, label} = await render(['xx', 'fi-FI', 'fr']);
  assert.deepEqual(requests, ['/i18n/fi.json']);
  assert.deepEqual(nodes.map(n => n.data), [' Koti\n', 'Taulut', 'Listat', 'Kortit', 'Asenna', 'Home page', 'Status']);
  assert.equal(label.title, 'Kortit');
  assert.equal(nodes[0].parentElement.lang, 'fi');
  assert.equal(nodes[5].parentElement.lang, undefined);
});

test('regional catalogs, browser fallback and RTL metadata', async () => {
  assert.deepEqual((await render(['PT_br'])).requests, ['/i18n/pt-BR.json']);
  assert.deepEqual((await render(['zh-SG'])).requests, ['/i18n/zh_SG.json']);
  assert.deepEqual((await render([])).requests, ['/i18n/fi.json']);
  assert.equal((await render(['pt-BR'])).nodes[4].data, 'Instalar');
  assert.equal((await render(['ja'])).nodes[4].data, 'インストール');
  assert.equal((await render(['sw'])).nodes[4].data, 'Sakinisha');
  const {nodes} = await render(['ar']);
  assert.equal(nodes[0].parentElement.dir, 'rtl');
  assert.equal(nodes[5].parentElement.dir, undefined);
});

test('English preference, unknown locales, failed requests and empty values preserve English', async () => {
  for (const langs of [['en-GB', 'fi'], ['xx-YY'], ['constructor']]) {
    assert.deepEqual((await render(langs)).requests, []);
  }
  for (const failure of [
    () => { throw Error('offline'); },
    () => ({ok: false}),
    () => ({ok: true, json: () => { throw Error('malformed'); }}),
    () => ({ok: true, json: () => ({Home: ' ', Cards: 123})}),
  ]) {
    const {nodes} = await render(['fi'], failure);
    assert.equal(nodes[0].data, ' Home\n');
    assert.equal(nodes[3].data, 'Cards');
  }
});
