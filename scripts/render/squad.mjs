import { readFileSync } from 'node:fs';
import { escapeHtml as esc } from '../../src/js/common.js';

const positions = { GK: 'ゴールキーパー', DF: 'ディフェンダー', MF: 'ミッドフィルダー', FW: 'フォワード' };
const read = file => JSON.parse(readFileSync(new URL('../../src/data/' + file + '.json', import.meta.url), 'utf8'));
const squad = read('players');
const rows = read('formation').map(row => Object.entries(row));
const byId = new Map(squad.players.map(player => [player.id, player]));
const ids = rows.flat().map(([, id]) => id);
if (byId.size !== squad.players.length || squad.players.some(p =>
  !/^[a-z0-9-]+$/.test(p.id) || !Object.hasOwn(positions, p.position) || !Number.isInteger(p.number)
  || !p.name || !p.english || !p.country)) throw new Error('Invalid player or duplicate player ID');
if (ids.length !== 11 || new Set(ids).size !== 11 || ids.some(id => !byId.has(id))
  || rows.at(-1).length !== 1 || rows.at(-1)[0][0] !== 'GK') throw new Error('Invalid formation');
const shape = rows.slice(0, -1).reverse().map(row => row.length).join('-');

function shirt(player) {
  return `<span class="kit kit--${player.position}" aria-label="背番号${player.number}">${player.number}</span>`;
}

export function renderPlayers() {
  const groups = Object.entries(positions).map(([code, title]) => {
    const players = squad.players.filter(p => p.position === code).sort((a, b) => a.number - b.number);
    return `<section class="squad-group" id="${code}">
      <h2><span lang="en">${code}</span> ${title} <small>${players.length}人</small></h2>
      <ul class="squad-grid">${players.map(p => `<li id="player-${p.id}" tabindex="-1">
        ${shirt(p)}
        <div><h3>${esc(p.name)}</h3><p lang="en">${esc(p.english)}</p><span>${esc(p.country)}</span></div>
      </li>`).join('')}</ul>
    </section>`;
  });
  return `<div class="section squad">
    <div class="squad-bar">
      <p class="eyebrow">SQUAD &nbsp; ${esc(squad.season)} &nbsp; / &nbsp; ${squad.players.length} PLAYERS</p>
      <a class="more-link" href="/formation/">フォーメーションを見る →</a>
    </div>
    <nav class="jump-links" aria-label="ポジション別に移動">
      ${Object.keys(positions).map(code => `<a href="#${code}">${code}</a>`).join('')}
    </nav>
    ${groups.join('')}
    <p class="squad-source">名簿・背番号の出典　<a href="${esc(squad.source)}" target="_blank" rel="noopener noreferrer">プレミアリーグ公式 ↗</a></p>
  </div>`;
}

export function renderFormation() {
  return `<section class="section formation">
    <div class="squad-bar">
      <h2>${shape} の配置例</h2>
      <a class="more-link" href="/players/">選手一覧へ →</a>
    </div>
    <div class="formation-layout">
      <div class="pitch" role="group" aria-label="ピッチ上の配置。上が攻撃方向">
        <div class="pitch-lines" aria-hidden="true"><i></i><i></i></div>
        ${rows.map(row => `<div class="pitch-row">${row.map(([role, id]) => {
          const p = byId.get(id);
          return `<a href="/players/#player-${id}" aria-label="${esc(role)} 背番号${p.number} ${esc(p.name)}">
            ${shirt(p)}<span class="pitch-name">${esc(p.shortName || p.name.split('・').at(-1))}</span>
          </a>`;
        }).join('')}</div>`).join('')}
      </div>
      <div class="lineup">
        <h3 class="eyebrow">LINEUP &nbsp; / &nbsp; ${esc(squad.season)}</h3>
        <ul>${rows.flat().map(([role, id]) => {
          const p = byId.get(id);
          return `<li><a href="/players/#player-${id}"><span>${esc(role)}</span><b>${p.number}</b>${esc(p.name)}</a></li>`;
        }).join('')}</ul>
      </div>
    </div>
  </section>`;
}
