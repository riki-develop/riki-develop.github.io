import { readFileSync } from 'node:fs';
import { escapeHtml as esc } from '../../src/js/common.js';
import { renderEleven, shirt } from '../../src/js/lineup.js';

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

export function renderPlayers() {
  const groups = Object.entries(positions).map(([code, title]) => {
    const players = squad.players.filter(p => p.position === code).sort((a, b) => a.number - b.number);
    return `<section class="squad-group" id="${code}">
      <h3><span lang="en">${code}</span> ${title}</h3>
      <ul class="squad-grid">${players.map(p => `<li id="player-${p.id}" tabindex="-1">
        ${shirt(p)}
        <div><h4>${esc(p.name)}</h4><p lang="en">${esc(p.english)}</p><span>${esc(p.country)}</span></div>
        <button hidden type="button" data-pick="${p.id}" aria-label="${esc(p.name)}を配置する">＋</button>
      </li>`).join('')}</ul>
    </section>`;
  });
  const manager = squad.manager;
  return `<div class="section squad">
    <section id="formation">
      <div class="squad-bar">
        <h2>予想フォーメーション</h2>
        <a class="more-link" href="#roster">選手一覧へ ↓</a>
      </div>
      <div class="formation-tools" hidden>
        <select aria-label="フォーメーション" id="shape"></select>
        <button type="button" id="reset-lineup">初期配置に戻す</button>
        <button type="button" id="save-lineup">画像を保存</button>
      </div>
      <p class="lineup-help" id="lineup-status" role="status">${shape} の配置例</p>
      <div class="formation-layout">${renderEleven(rows.map(row => row.map(([role]) => role)), ids.map(id => byId.get(id)))}</div>
      <dialog class="squad-dialog" aria-labelledby="picker-title">
        <header><h3 id="picker-title"></h3><form method="dialog"><button aria-label="閉じる">×</button></form></header>
        <div class="picker-body"></div>
      </dialog>
    </section>
    <div class="squad-bar" id="roster">
      <h2>選手一覧 <small>${esc(squad.season)}</small></h2>
      <a class="more-link" href="#formation">フォーメーションへ ↑</a>
    </div>
    <nav class="jump-links" aria-label="ポジション別に移動">
      ${Object.keys(positions).map(code => `<a href="#${code}">${code}</a>`).join('')}
      <a href="#manager">監督</a>
    </nav>
    ${groups.join('')}
    <section class="squad-group" id="manager">
      <h3><span lang="en">HEAD COACH</span> 監督</h3>
      <ul class="squad-grid"><li><strong class="coach-mark">HC</strong>
        <div><h4>${esc(manager.name)}</h4><p lang="en">${esc(manager.english)}</p><span>${esc(manager.country)}</span></div>
      </li></ul>
    </section>
    <p class="squad-source">名簿・背番号の出典　<a href="${esc(squad.source)}" target="_blank" rel="noopener noreferrer">プレミアリーグ公式 ↗</a></p>
  </div>`;
}
