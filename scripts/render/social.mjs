import { escapeHtml } from '../../src/js/common.js';
import { isFresh, selectMatches, unitedId } from '../../src/js/football.js';

const accounts = [
  ['ManUtd', 'クラブ公式'],
  ['premierleague', 'リーグ公式'],
  ['FabrizioRomano', '移籍情報'],
  ['David_Ornstein', '現地取材'],
  ['GoalJP_Official', '日本語ニュース'],
  ['SoccerKingJP', '日本語ニュース'],
];

export function renderSocial(matches, now, listUrl) {
  const timeline = listUrl || 'https://x.com/ManUtd';
  const next = isFresh(matches, now) && Array.isArray(matches.data) && selectMatches(matches.data, now).upcoming[0];
  const opponent = next && (next.home.id === unitedId ? next.away : next.home);
  const query = opponent && encodeURIComponent(`from:ManUtd "${opponent.name}"`);
  return `<section id="social" class="section section--social" aria-labelledby="social-title">
    <div class="section-heading">
      <h2 id="social-title">Xピックアップ</h2>
      <a class="x-timeline-link" href="${timeline}" target="_blank" rel="noopener noreferrer">Xで新着を見る ↗</a>
    </div>
    <div class="x-accounts">
      ${accounts.map(([account, label]) => `<a href="https://x.com/${account}" target="_blank" rel="noopener noreferrer">
        <span>${label}</span><strong>@${account}</strong><span aria-hidden="true">↗</span></a>`).join('\n')}
    </div>
    ${opponent ? `<a class="match-search" href="https://x.com/search?q=${query}&amp;f=live" target="_blank" rel="noopener noreferrer"
      data-until="${Math.min(Date.parse(next.utcDate), Date.parse(matches.fetchedAt) + 86400000)}">次の対戦相手「${escapeHtml(opponent.name)}」をユナイテッド公式の投稿から探す ↗</a>` : ''}
    <div id="x-timeline" class="x-timeline">
      <a class="twitter-timeline" href="${timeline.replace('https://x.com/', 'https://twitter.com/')}" data-height="520" data-lang="ja"
        data-dnt="true" target="_blank" rel="noopener noreferrer">${listUrl ? '公開リスト' : 'ユナイテッド公式'}のタイムラインをXで開く ↗</a>
    </div>
  </section>`;
}
