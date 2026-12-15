import { escapeHtml, fetchJson } from './common.js';
import { isFresh, selectMatches, unitedId } from './football.js';

const format = options => new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', ...options });
const date = format({ month: 'numeric', day: 'numeric', weekday: 'short' });
const clock = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const stamp = format({ month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const name = team => team.id === unitedId ? 'マンチェスターU' : escapeHtml(team.name);
const updated = part => stamp.format(new Date(part.fetchedAt)) + ' 取得（日本時間・配信遅延あり）';

function matchRow(match) {
  const { home, away, score, penalties, status, competition } = match;
  const kickoff = new Date(match.utcDate);
  const time = status === 'SCHEDULED' ? '時刻未定' : clock.format(kickoff);
  const middle = score ? score.home + ' – ' + score.away : time;
  return `<div class="fixture">
    <p>${date.format(kickoff)} <span>／</span> ${escapeHtml(competition)}</p>
    <div class="fixture__teams">
      <span>${name(home)}</span><strong${status === 'SCHEDULED' ? ' class="time-tbd"' : ''}>${escapeHtml(middle)}</strong><span>${name(away)}</span>
    </div>
    ${penalties ? `<small>PK ${escapeHtml(penalties.home)} – ${escapeHtml(penalties.away)}</small>` : ''}
  </div>`;
}

function matchGroup(label, heading, games) {
  if (!games.length) return '';
  return `<section class="match-group">
    <h2><span>${label}</span>${heading}</h2>
    ${matchRow(games[0])}
    ${games.length > 1 ? `<details>
      <summary>${heading}をもっと見る（あと${games.length - 1}件）</summary>
      ${games.slice(1).map(matchRow).join('')}
    </details>` : ''}
  </section>`;
}

function showMatches(part, now) {
  if (!isFresh(part, now) || !Array.isArray(part.data)) return;
  const { upcoming, finished } = selectMatches(part.data, now);
  if (!upcoming.length && !finished.length) return;
  document.querySelector('#match-cards').innerHTML = `<div class="match-grid">
    ${matchGroup('NEXT MATCH', '試合日程', upcoming)}
    ${matchGroup('LAST RESULT', '試合結果', finished)}
  </div><p class="match-date">左がホームチーム ・ ${updated(part)}</p>`;
  document.querySelector('#football-credit').hidden = false;
}

function showStandings(part, now) {
  const rows = part?.data?.rows;
  if (!isFresh(part, now) || !Array.isArray(rows) || !rows.length) return;
  const body = document.querySelector('#table-body');
  const toggle = document.querySelector('#table-toggle');
  const united = rows.find(row => row.id === unitedId);
  const compact = rows.filter(row => row.position <= 5 || (united && Math.abs(row.position - united.position) <= 1));
  function render(all) {
    const visible = all ? rows : compact;
    body.innerHTML = visible.map((row, index) => {
      const gap = index && row.position !== visible[index - 1].position + 1;
      const stats = [row.playedGames, row.won, row.draw, row.lost,
        row.goalDifference > 0 ? '+' + row.goalDifference : row.goalDifference, row.points];
      return `${gap ? '<tr class="table-gap"><td colspan="8">…</td></tr>' : ''}
        <tr${row.id === unitedId ? ' class="united-row"' : ''}>
          <td>${escapeHtml(row.position)}</td><th scope="row">${name(row)}</th>
          ${stats.map(value => '<td>' + escapeHtml(value) + '</td>').join('')}
        </tr>`;
    }).join('');
    toggle.setAttribute('aria-expanded', String(all));
    toggle.textContent = all ? '表示を戻す' : '全' + rows.length + 'クラブを表示';
  }
  render(false);
  toggle.hidden = compact.length === rows.length;
  toggle.onclick = () => render(toggle.getAttribute('aria-expanded') !== 'true');
  document.querySelector('#season').textContent = part.data.season || '';
  document.querySelector('#table-date').textContent = updated(part);
  document.querySelector('#standings').hidden = false;
  const link = document.querySelector('#table-link');
  link.href = '#standings';
  link.textContent = 'プレミアリーグ順位表 ↓';
  document.querySelector('#football-credit').hidden = false;
}

export async function loadFootball() {
  const snapshot = await fetchJson('./data/football.json');
  const now = Date.now();
  showMatches(snapshot?.matches, now);
  showStandings(snapshot?.standings, now);
}
