import { escapeHtml as esc } from './common.js';

export const shortName = p => p.shortName || p.name.split('・').pop();

export function placePlayer(lineup, index, player) {
  const next = [...lineup];
  const old = next.indexOf(player);
  if (old !== -1) next[old] = next[index];
  next[index] = player;
  return next;
}

export function changeShape(lineup, from, to) {
  const before = from.flat();
  const after = to.flat();
  const remaining = lineup.filter((_, i) => !after.includes(before[i]));
  return after.map(role => lineup[before.indexOf(role)] ?? remaining.shift());
}

export function shirt(player, keeper = player.position === 'GK') {
  return `<span class="kit${keeper ? ' kit--GK' : ''}" aria-label="背番号${player.number}">${player.number}</span>`;
}

export function renderEleven(rows, lineup, editable = false) {
  let index = 0;
  function slot(i, role, body) {
    const p = lineup[i];
    const label = esc(`${role} 背番号${p.number} ${p.name}`);
    return editable
      ? `<button type="button" data-slot="${i}" aria-label="${label}を変更">${body}</button>`
      : `<a href="#player-${p.id}" aria-label="${label}">${body}</a>`;
  }
  const pitch = rows.map(row => `<div class="pitch-row">${row.map(role => {
    const p = lineup[index];
    return slot(index++, role, shirt(p, role === 'GK') + `<span class="pitch-name"><span>${esc(shortName(p))}</span></span>`);
  }).join('')}</div>`).join('');
  const list = rows.flat().map((role, i) => {
    const p = lineup[i];
    return `<li>${slot(i, role, `<span>${esc(role)}</span><b>${p.number}</b>${esc(p.name)}`)}</li>`;
  }).join('');
  return `<div class="pitch" data-rows="${rows.length}" role="group" aria-label="ピッチ上の配置。上が攻撃方向">
    <div class="pitch-lines" aria-hidden="true"><i></i><i></i></div>${pitch}
  </div><div class="lineup"><h3 class="eyebrow">STARTING XI</h3><ul>${list}</ul></div>`;
}
