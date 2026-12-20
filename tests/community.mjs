import assert from 'node:assert/strict';
import { communityCatalog } from '../src/community.mjs';
import { communityEntries, loadCommunity, renderCommunity } from '../public/lib/community.mjs';
import { validateModuleText } from '../public/lib/module-package.mjs';

const plugin = { id: 'example.fixture', name: '虚构测试模块', author: 'Example', homepage: 'https://example.org/project', description: '仅用于测试', url: 'https://example.org/fixture.amod?revision=1' };
const fixture = { version: 1, plugins: [plugin] };
const fictionalModule = '[Module]\nname = 虚构测试模块\n\n[Routing]\nname = Fixture\nrouting = 1\n2, example.org\n';
assert.equal(validateModuleText(fictionalModule).model.name, plugin.name);
const response = await communityCatalog(async () => Response.json(fixture), 'https://example.org/community.json');
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), fixture);
assert.equal((await communityCatalog(async () => new Response('', { status: 404 }), 'https://example.org/community.json')).status, 503);
assert.equal((await communityCatalog(async () => Response.json({ version: 2, plugins: [] }), 'https://example.org/community.json')).status, 503);
assert.equal(communityEntries({ version: 1, plugins: [] }).length, 0);
assert.deepEqual(communityEntries({ version: 1, plugins: [plugin, plugin, { ...plugin, id: 'bad', url: 'javascript:alert(1)' }] }), [plugin]);

function element() {
  const listeners = new Map();
  return {
    children: [],
    classList: new Set(),
    append(...children) { this.children.push(...children); },
    replaceChildren() { this.children = []; },
    setAttribute() {},
    addEventListener(type, listener) { listeners.set(type, listener); },
    dispatchEvent(event) { listeners.get(event.type)?.(event); },
  };
}
const list = element();
const status = element();
const doc = { querySelector: selector => selector === '#communityList' ? list : status, createElement: element, createTextNode: value => value };
const entries = await loadCommunity(async () => Response.json(fixture));
assert.equal(renderCommunity(doc, entries), 1);
const card = list.children[0];
assert.equal(card.children[0].children[0].className, 'resource-icon fallback-icon anywhere');
const heading = card.children[0].children[1];
const actions = card.children[2].children[1];
assert.equal(card.className, 'res-card');
assert.equal(heading.children[0].textContent, plugin.name);
assert.equal(heading.children[1].textContent, plugin.author);
assert.equal(actions.children[0].href, plugin.homepage);
assert.equal(actions.children[0].textContent, '项目主页');
assert.equal(actions.children[1].textContent, '一键导入');
const deepLink = new URL(actions.children[1].href);
assert.equal(deepLink.host, 'add-module');
assert.equal(deepLink.searchParams.get('link'), plugin.url);
assert.equal(renderCommunity(doc, entries, '虚构'), 1);
assert.equal(renderCommunity(doc, entries, 'example'), 1);
assert.equal(renderCommunity(doc, entries, '仅用于测试'), 1);
assert.equal(renderCommunity(doc, entries, 'no-match'), 0);
assert.equal(list.children.length, 0);
assert.match(status.textContent, /0 \/ 1/);

const iconUrl = 'https://example.org/plugin.png';
const iconEntry = { ...plugin, icon: iconUrl };
const withIcon = { version: 1, plugins: [iconEntry] };
assert.deepEqual(await (await communityCatalog(async () => Response.json(withIcon), 'https://example.org/community.json')).json(), withIcon);
renderCommunity(doc, communityEntries(withIcon));
const [image, fallback] = list.children[0].children[0].children[0].children;
assert.equal(image.src, iconUrl);
assert.equal(image.referrerPolicy, 'no-referrer');
assert.equal(fallback.className, 'fallback-icon anywhere');
assert.equal(image.classList.has('ready'), false);
image.dispatchEvent(new Event('load'));
assert.equal(image.classList.has('ready'), true);

renderCommunity(doc, [iconEntry]);
const [brokenImage, brokenFallback] = list.children[0].children[0].children[0].children;
brokenImage.dispatchEvent(new Event('error'));
assert.equal(brokenImage.hidden, true);
assert.equal(brokenFallback.className, 'fallback-icon anywhere');
for (const icon of [null, 'http://example.org/icon.png', 'https:icon.png', 'https://user@example.org/icon.png', 'javascript:alert(1)']) {
  assert.equal(renderCommunity(doc, [{ ...plugin, icon }]), 1);
  const rendered = list.children[0].children[0].children[0];
  assert.equal(rendered.className, 'resource-icon fallback-icon anywhere');
  assert.equal(rendered.children.length, 0);
}
await assert.rejects(loadCommunity(async () => new Response('', { status: 503 })), /unavailable/);
console.log('Community catalog, validation, display and original subscription link passed');
