// Work order, not user locale detection. Regional variants can be in a
// different batch from the base language. Keep every catalog in one batch.
const regions = {
  Europe: 'an ast ba be bg br bs ca co cs csb cv cy da de el es et eu fi fo fr fur fy ga gd gl gv hr hsb hu is it kw la lb lld lt lv mk mt nap nb nds nl oc pl pt rm ro ru rup sc scn se sk sl sq sr sv szl tt uk ve-CC ve-PP vl wa yi',
  Americas: 'ay chr es-AR es-CL es-CO es-LA es-MX es-PE es-PY fr-CA gn haw ht iu kl nah pap pt-BR qu',
  Asia: 'ace ar as az bho bn bo bua ckb cmn dz fa gu he hi hy id ja jv ka kk km kn ko kok ks ku ky mai ml mn mr ms my ne or pa ps sah sd si ta te tg th tk tl tr ug ur uz vi wa-RR wuu yue zh',
};
export function region(name) {
  const keys = Object.keys(regions);
  for (const tag of [name, name.split(/[-_@]/)[0]]) {
    const found = keys.find(key => regions[key].split(' ').includes(tag));
    if (found) return found;
  }
  return 'Other';
}
const order = [...Object.keys(regions), 'Other'];
export function orderedCatalogs(locales) {
  const catalogs = [...new Set(Object.values(locales).map(([name]) => name))]
    .filter(name => !/^en(?:[-_]|$)/.test(name));
  return catalogs.sort((a, b) => order.indexOf(region(a)) - order.indexOf(region(b)) || a.localeCompare(b));
}
