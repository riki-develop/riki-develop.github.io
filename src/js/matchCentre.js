import { escapeHtml } from './common.js';
import { isFresh, selectMatches, unitedId } from './football.js';

const format = options => new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', ...options });
const date = format({ month: 'numeric', day: 'numeric', weekday: 'short' });
const clock = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const stamp = format({ month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const name = team => team.id === unitedId ? 'Manchester United' : escapeHtml(team.name);
const updated = part => stamp.format(new Date(part.fetchedAt)) + ' 取得（日本時間・配信遅延あり）';

function matchRow(match) {
  const { home, away, score, penalties, status, competition } = match;
  const kickoff = new Date(match.utcDate);
  const time = status === 'SCHEDULED' ? '時刻未定' : clock.format(kickoff);
  const middle = score ? score.home + ' – ' + score.away : time;
  return `<div class="fixture"${score ? '' : ` data-kickoff="${kickoff.getTime()}"`}>
    <p><time datetime="${kickoff.toISOString()}">${date.format(kickoff)}</time> <span>／</span> ${escapeHtml(competition)}</p>
    <div class="fixture__teams">
      <span>${name(home)}</span><strong${status === 'SCHEDULED' ? ' class="time-tbd"' : ''}>${escapeHtml(middle)}</strong><span>${name(away)}</span>
    </div>
    ${penalties ? `<small>PK ${escapeHtml(penalties.home)} – ${escapeHtml(penalties.away)}</small>` : ''}
  </div>`;
}

const expiry = part => Date.parse(part.fetchedAt) + 86400000;
export const credit = '<p id="football-credit" class="football-credit">Football data provided by the <a href="https://www.football-data.org/">Football-Data.org API</a></p>';

function matchGroup(label, heading, games, full) {
  if (!games.length) return '';
  const more = games.slice(1).map(matchRow).join('');
  return `<section class="match-group">
    <h2><span>${label}</span>${heading}</h2>
    ${matchRow(games[0])}
    ${full || !more ? more : `<details>
      <summary>${heading}をもっと見る（あと${games.length - 1}件）</summary>${more}
    </details>`}
  </section>`;
}

export function renderMatches(part, now, full) {
  const games = isFresh(part, now) && Array.isArray(part.data) ? part.data : [];
  const { upcoming, finished } = selectMatches(games, now, full ? games.length : 5);
  const available = upcoming.length || finished.length;
  return `<section class="match-centre" id="matches" aria-label="ユナイテッドの試合日程と結果">
    ${available ? `<div id="match-cards" data-expires="${expiry(part)}">
      <div class="match-grid">
        ${matchGroup(full ? 'FIXTURES' : 'NEXT MATCH', '試合日程', upcoming, full)}
        ${matchGroup(full ? 'RESULTS' : 'LAST RESULT', '試合結果', finished, full)}
      </div>
      <p class="match-date">左がホームチーム ・ ${updated(part)}</p>
    </div>` : ''}
    <p class="unavailable"${available ? ' hidden' : ''}>最新の試合日程と結果はユナイテッド公式サイトでご確認ください。</p>
    <div class="match-links">
      ${full ? '' : '<a href="/matches/">試合日程・結果一覧 →</a>'}
      <a href="/standings/">プレミアリーグ順位表 →</a>
      <a href="https://www.manutd.com/en/matches/mens-team/fixtures" target="_blank" rel="noopener noreferrer">ユナイテッド公式の日程 ↗</a>
    </div>
  </section>`;
}

function tableRows(rows, full) {
  const united = rows.find(row => row.id === unitedId);
  const compact = rows.filter(row => row.position <= 5 || (united && Math.abs(row.position - united.position) <= 1));
  let previous = 0;
  return rows.map(row => {
    const extra = !full && !compact.includes(row);
    const gap = !extra && row.position > previous + 1;
    if (!extra) previous = row.position;
    const stats = [row.playedGames, row.won, row.draw, row.lost,
      row.goalDifference > 0 ? '+' + row.goalDifference : row.goalDifference, row.points];
    return `${gap ? '<tr class="table-gap" hidden><td colspan="8">…</td></tr>' : ''}
      <tr${extra ? ' data-extra' : ''}${row.id === unitedId ? ' class="united-row"' : ''}>
        <td>${escapeHtml(row.position)}</td><th scope="row">${name(row)}</th>
        ${stats.map(value => '<td>' + escapeHtml(value) + '</td>').join('')}
      </tr>`;
  }).join('');
}

export function renderStandings(part, now, full) {
  const rows = part?.data?.rows;
  const available = isFresh(part, now) && Array.isArray(rows) && rows.length;
  const united = available && rows.find(row => row.id === unitedId);
  return `<section id="standings" class="section standings" aria-label="プレミアリーグ順位表">
    ${available ? `<div data-expires="${expiry(part)}">
      <div class="section-heading">
        <div><p class="eyebrow">PREMIER LEAGUE ${escapeHtml(part.data.season || '')}</p>
        ${full ? '' : '<h2 id="table-title">プレミアリーグ順位表</h2>'}</div>
        <p id="table-date">${updated(part)}</p>
      </div>
      ${full && united ? `<p class="club-form">
        <span>${name(united)} <strong>${escapeHtml(united.position)}位</strong></span>
        <span>勝点 ${escapeHtml(united.points)}</span>
        <span>${escapeHtml(united.won)}勝 ${escapeHtml(united.draw)}分 ${escapeHtml(united.lost)}敗</span>
      </p>` : ''}
      <div class="table-wrap" role="region" aria-label="プレミアリーグ順位表" tabindex="0">
        <table>
          <caption class="sr-only">プレミアリーグ ${escapeHtml(part.data.season || '')} 総合順位</caption>
          <thead><tr>${['順位','クラブ','試合','勝','分','敗','得失差','勝点'].map(col => `<th scope="col">${col}</th>`).join('')}</tr></thead>
          <tbody id="table-body">${tableRows(rows, full)}</tbody>
        </table>
      </div>
      ${full ? '' : `<button id="table-toggle" type="button" hidden aria-expanded="false" aria-controls="table-body">全${rows.length}クラブを表示</button>`}
    </div>` : ''}
    <p class="unavailable"${available ? ' hidden' : ''}>最新順位は<a href="https://www.premierleague.com/en/tables/premier-league">プレミアリーグ公式サイト ↗</a>でご確認ください。</p>
    <div class="match-links">${full ? '<a href="/matches/">ユナイテッドの試合日程・結果 →</a>' : '<a href="/standings/">順位表の詳細へ →</a>'}</div>
  </section>`;
}
