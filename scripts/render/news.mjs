import { escapeHtml } from '../../src/js/common.js';
import { day, mergeNews } from '../../src/js/news.js';
import { selectedArticles } from '../../src/js/selectedArticles.js';

const articleDate = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
});

function newsCard({ source, title, time, url, guardian, expires }, now, level) {
  const fresh = now - time < day ? '<b class="news-new">NEW</b>' : '';
  const author = guardian && [guardian.byline, guardian.copyright].filter(Boolean).map(escapeHtml).join(' · ');
  return `<article class="news-card" data-time="${time}"${expires ? ` data-expires="${expires}"` : ''}>
    <a href="${escapeHtml(url)}" data-article-source="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">
      <p class="news-card__meta"><span>${escapeHtml(source)}${fresh}</span>
        <time datetime="${new Date(time).toISOString()}">${articleDate.format(time)}</time></p>
      <h${level} class="news-title"${source === 'BBC Sport' || guardian ? ' lang="en"' : ''}>${escapeHtml(title)}</h${level}>
      ${author ? `<small lang="en">${author}</small>` : ''}
    </a>
    ${guardian ? `<a class="guardian-credit" href="https://www.theguardian.com/" lang="en">
      <img loading="lazy" src="https://static.guim.co.uk/sys-images/Guardian/Pix/pictures/2010/03/01/poweredbyguardianBLACK.png" alt="Powered by The Guardian" />
    </a>` : ''}
  </article>`;
}

const domesticLinks = `<div class="publisher-links">
  <span>ユナイテッドの関連記事を探す</span>
  <a target="_blank" rel="noopener noreferrer" href="https://www.soccer-king.jp/team/article/420279.html">サッカーキング ↗</a>
  <a target="_blank" rel="noopener noreferrer" href="https://web.gekisaka.jp/club/detail?club_id=1567&amp;code=manchesterunited">ゲキサカ ↗</a>
</div>`;

export function renderNews(feeds, now, full) {
  const articles = mergeNews(selectedArticles, feeds, now);
  const level = full ? 2 : 3;
  function group(id, heading) {
    const items = articles.filter(a => a.group === id);
    const recent = items.filter(a => !a.archive);
    const archive = items.filter(a => a.archive);
    const cards = list => list.map(item => newsCard(item, now, level + 1)).join('\n');
    return `<section aria-labelledby="${id}-title" id="${id}">
      <h${level} class="group-title" id="${id}-title">${heading}</h${level}>
      <div id="news-${id}" class="news-grid" aria-live="polite">
        <div class="news-recent">${cards(recent)}</div>
        <p class="news-empty"${recent.length ? ' hidden' : ''}>過去7日間の該当記事はありません。</p>
        <details class="news-archive"${full || !recent.length ? ' open' : ''}${archive.length ? '' : ' hidden'}>
          <summary>過去のピックアップ（${archive.length}件）</summary>
          <div class="news-older">${cards(archive)}</div>
        </details>
      </div>
      ${id === 'domestic' ? domesticLinks : ''}
    </section>`;
  }
  return `<section id="latest" class="section section--news" aria-label="最新ニュース">
    ${full ? '<nav class="jump-links" aria-label="記事の分類"><a href="#international">海外メディア</a><a href="#domestic">国内メディア</a></nav>' :
      '<div class="section-heading"><div><p class="eyebrow">LATEST STORIES</p><h2 id="latest-title">最新ニュース</h2></div><a class="more-link" href="/news/">ニュース一覧へ →</a></div>'}
    <div class="news-controls" hidden>
      <label>媒体<select id="news-source" aria-controls="news-international news-domestic"><option value="">すべての媒体</option></select></label>
      <label>公開日<select id="news-order" aria-controls="news-international news-domestic">
        <option value="newest">新しい順</option><option value="oldest">古い順</option>
      </select></label>
    </div>
    <div class="news-groups">${group('international', '海外メディア')}${group('domestic', '国内メディア')}</div>
  </section>`;
}
