const entities = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' };

function readTag(item, tag) {
  const value = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1].trim() ?? '';
  if (value.startsWith('<![CDATA[') && value.endsWith(']]>')) return value.slice(9, -3).trim();
  return value.replace(/&(#x[\da-f]+|#\d+|amp|apos|gt|lt|quot);/gi, (entity, code) => {
    if (code[0] !== '#') return entities[code.toLowerCase()] ?? entity;
    const value = code.slice(1).toLowerCase();
    const point = value.startsWith('x') ? parseInt(value.slice(1), 16) : Number(value);
    return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

export function readRssArticles(xml) {
  if (!/<rss[\s>]/i.test(xml)) throw new Error('Expected an RSS feed');
  const articles = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = readTag(item, 'title');
    const url = readTag(item, 'link');
    const publishedAt = Date.parse(readTag(item, 'pubDate'));
    if (title && url && Number.isFinite(publishedAt)) {
      articles.push({ title, url, publishedAt: new Date(publishedAt).toISOString() });
    }
  }
  return articles.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
