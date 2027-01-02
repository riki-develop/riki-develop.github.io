import squad from '../data/players.json';
import defaults from '../data/formation.json';
import { changeShape, placePlayer, renderEleven } from './lineup.js';
import { lineupImage } from './lineupImage.js';

const initial = defaults.map(row => Object.keys(row));
const players = new Map(squad.players.map(p => [p.id, p]));
const initialPlayers = defaults.flatMap(row => Object.values(row).map(id => players.get(id)));
const shapeName = rows => rows.slice(0, -1).reverse().map(row => row.length).join('-');
const shapes = [
  initial,
  [['LW','CF','RW'], ['LCM','DM','RCM'], ['LB','LCB','RCB','RB'], ['GK']],
  [['LS','RS'], ['LM','LCM','RCM','RM'], ['LB','LCB','RCB','RB'], ['GK']],
  [['LW','CF','RW'], ['LWB','LCM','RCM','RWB'], ['LCB','CB','RCB'], ['GK']],
];

export function enableFormation() {
  const root = document.querySelector('#formation');
  const board = root.querySelector('.formation-layout');
  const selector = root.querySelector('#shape');
  const status = root.querySelector('#lineup-status');
  const dialog = root.querySelector('dialog');
  const body = dialog.querySelector('.picker-body');
  let imageURL;
  dialog.addEventListener('close', () => {
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
    body.replaceChildren();
  });
  const picks = document.querySelectorAll('[data-pick]');
  if (!dialog.showModal) return;
  let lineup = initialPlayers;
  let rows = initial;
  for (const shape of shapes) selector.add(new Option(shapeName(shape)));
  selector.selectedIndex = 0;
  const hint = 'ピッチの選手をタップして交代。選手一覧の「＋」からも選べます。';

  function refresh(message) {
    board.innerHTML = renderEleven(rows, lineup, true);
    const roles = rows.flat();
    for (const button of picks) {
      const player = players.get(button.dataset.pick);
      const i = lineup.indexOf(player);
      button.hidden = false;
      button.textContent = i < 0 ? '＋' : roles[i];
      button.classList.toggle('selected', i >= 0);
      button.setAttribute('aria-label', player.name + (i < 0 ? 'を配置する' : 'の配置を変更（' + roles[i] + '）'));
    }
    status.textContent = message;
  }

  function open(title) {
    dialog.querySelector('h3').textContent = title;
    body.replaceChildren();
    dialog.showModal();
    body.scrollTop = 0;
  }

  function edit(index, player) {
    const fromRoster = Boolean(player);
    const roles = rows.flat();
    open(fromRoster ? player.name + 'の配置先' : roles[index] + ' の選手を選択');
    const choices = fromRoster ? lineup : squad.players;
    for (const [i, candidate] of choices.entries()) {
      const current = lineup.indexOf(candidate);
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = fromRoster ? candidate === player : index === current;
      const badge = document.createElement('b');
      badge.textContent = fromRoster ? roles[i] : candidate.position;
      const note = document.createElement('small');
      note.textContent = button.disabled ? '現在' : (fromRoster ? '交代' : current < 0 ? '' : roles[current] + ' と交換');
      button.append(badge, candidate.number + '　' + candidate.name, note);
      button.onclick = () => {
        const slot = fromRoster ? i : index;
        const selected = player || candidate;
        lineup = placePlayer(lineup, slot, selected);
        dialog.close();
        refresh(roles[slot] + ' に' + selected.name + 'を配置しました。');
        const target = board.querySelector('[data-slot="' + slot + '"]');
        target.focus({ preventScroll: true });
        if (fromRoster) root.scrollIntoView({ block: 'start' });
      };
      body.append(button);
    }
  }

  board.addEventListener('click', event => {
    const button = event.target.closest('[data-slot]');
    if (button) edit(Number(button.dataset.slot));
  });
  for (const button of picks) button.onclick = () => edit(null, players.get(button.dataset.pick));
  selector.onchange = () => {
    const next = shapes[selector.selectedIndex];
    lineup = changeShape(lineup, rows, next);
    rows = next;
    refresh(hint);
  };
  root.querySelector('#reset-lineup').onclick = () => {
    selector.selectedIndex = 0;
    rows = initial;
    lineup = initialPlayers;
    refresh(hint);
  };
  root.querySelector('#save-lineup').onclick = async () => {
    open('予想フォーメーションを保存');
    try {
      const pending = document.createElement('p');
      pending.textContent = '画像を作成中…';
      body.append(pending);
      const blob = await lineupImage(rows, lineup, shapeName(rows), squad.season);
      if (!pending.isConnected || !dialog.open) return;
      if (!blob) throw new Error('Failed to encode PNG');
      pending.remove();
      const image = new Image();
      imageURL = URL.createObjectURL(blob);
      image.src = imageURL;
      image.alt = '予想フォーメーションのプレビュー';
      const download = document.createElement('a');
      download.download = 'united-' + shapeName(rows) + '.png';
      download.href = image.src;
      download.textContent = 'PNGをダウンロード';
      body.append(image, download, 'スマホでは画像を長押しして保存することもできます。');
    } catch {
      body.textContent = '画像を生成できませんでした。ブラウザを変えてお試しください。';
    }
  };
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  root.querySelector('.formation-tools').hidden = false;
  refresh(hint);
}
