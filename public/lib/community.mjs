export function validCommunityURL(value, module = false) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash && !/\s/.test(value) && (!module || url.pathname.toLowerCase().endsWith('.amod'));
  } catch { return false; }
}

export function communityEntries(catalog) {
  if (catalog?.version !== 1 || !Array.isArray(catalog.plugins)) throw Error('Invalid catalog');
  const ids = new Set();
  return catalog.plugins.filter((item) => {
    if (!item || typeof item !== 'object' || !['id', 'name', 'author', 'description', 'homepage', 'url'].every((field) => typeof item[field] === 'string' && item[field].trim() === item[field] && item[field])) return false;
    if (!/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(item.id) || ids.has(item.id) || !validCommunityURL(item.homepage) || !validCommunityURL(item.url, true)) return false;
    ids.add(item.id);
    return true;
  });
}

export async function loadCommunity(fetcher) {
  const response = await fetcher('./api/catalog/community');
  if (!response.ok) throw Error('Catalog unavailable');
  return communityEntries(await response.json());
}

function communityIcon(doc, iconUrl) {
  const icon = doc.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  if (typeof iconUrl !== 'string' || !/^https:\/\//i.test(iconUrl) || !validCommunityURL(iconUrl)) {
    icon.className = 'resource-icon fallback-icon anywhere';
    return icon;
  }

  icon.className = 'resource-icon app-icon';
  const image = doc.createElement('img');
  image.alt = '';
  image.width = 44;
  image.height = 44;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('load', () => image.classList.add('ready'), { once: true });
  image.addEventListener('error', () => { image.hidden = true; }, { once: true });
  image.src = iconUrl;
  const fallback = doc.createElement('span');
  fallback.className = 'fallback-icon anywhere';
  icon.append(image, fallback);
  return icon;
}

export function renderCommunity(doc, entries, query = '') {
  const list = doc.querySelector('#communityList');
  const status = doc.querySelector('#communityStatus');
  const visible = entries.filter(entry =>
    [entry.name, entry.author, entry.description].some(value => value.toLowerCase().includes(query)));
  list.replaceChildren();
  for (const entry of visible) {
    const card = doc.createElement('article');
    card.className = 'res-card';
    const head = doc.createElement('div');
    head.className = 'res-head';
    const icon = communityIcon(doc, entry.icon);
    const heading = doc.createElement('div');
    heading.className = 'res-title-wrap';
    const title = doc.createElement('h3');
    title.className = 'res-title';
    title.textContent = entry.name;
    const author = doc.createElement('div');
    author.className = 'res-sub';
    author.textContent = entry.author;
    const description = doc.createElement('p');
    description.className = 'res-desc';
    description.textContent = entry.description;
    const footer = doc.createElement('div');
    footer.className = 'res-foot';
    const meta = doc.createElement('div');
    meta.className = 'res-meta-left';
    const actions = doc.createElement('div');
    actions.className = 'res-card-btns';
    const homepage = doc.createElement('a');
    homepage.className = 'btn ghost-detail';
    homepage.href = entry.homepage;
    homepage.target = '_blank';
    homepage.rel = 'noopener noreferrer';
    homepage.textContent = '项目主页';
    const install = doc.createElement('a');
    install.className = 'btn tint';
    install.href = `anywhere://add-module?link=${encodeURIComponent(entry.url)}`;
    install.textContent = '一键导入';
    heading.append(title, author);
    head.append(icon, heading);
    actions.append(homepage, install);
    footer.append(meta, actions);
    card.append(head, description, footer);
    list.append(card);
  }
  status.textContent = query ? `显示 ${visible.length} / ${entries.length} 个社区模块` :
    entries.length ? `共 ${entries.length} 个社区模块` : '暂无社区模块';
  return visible.length;
}
