const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(file, 'utf8');
const locations = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
assert(locations.length >= 13);
for (const url of locations) {
  const file = new URL(url).pathname.slice(1) || 'index.html';
  const page = read(file);
  assert(page.includes('href="' + url + '" rel="canonical"'), file);
  assert.equal(page.match(/<h1\b/g)?.length, 1, file);
  for (const [, path, hash] of page.matchAll(/href="([\w.-]*\.html)?(?:#([\w-]+))?"/g)) {
    const target = path ? read(path) : page;
    if (hash) assert(target.includes('id="' + hash + '"'), file + ': ' + hash);
  }
  const graph = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)]
    .map(m => JSON.parse(m[1])).flatMap(item => item['@graph'] || item);
  if (page.includes('service-hero-copy')) {
    assert(graph.some(x => x['@type'] === 'Service' && x.url === url), file);
  }
}
console.log(locations.length, 'pages checked');
