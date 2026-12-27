const PEN_PALETTE = {
  blue:     '#1a47a8',
  black:    '#1e1e1e',
  red:      '#b81d24',
  green:    '#146c3e',
  graphite: '#4a4a4a'
};


/* =====================================================================
   ESTADO DA APLICAÇÃO & HISTÓRICO DE JOGADORES (ROSTER)
   ===================================================================== */
let state = getDefaultSheetState();
let roster = []; // Array de { id, name, avatar }

let activeScoreTarget = null;       // { playerId, cellKey }
let pendingDeletePlayerId = null;   // playerId aguardando confirmação
let lastGeneratedBlob = null;
let lastGeneratedDataUrl = null;
let toastTimer = null;

function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 9);
}

function createSheetPlayer(p) {
  return {id:uid('col'), scores:{}, ...p, members:p.members||[{name:p.name}], avatar:p.members?.[0]?.avatar||null};
}
function getDefaultSheetState() {
  return {penColor:'blue',showGuide:true,players:[],turn:0,round:1};
}

function saveSheetState() {
  account.changed();
}

function showToast(msg) {
  const el = document.getElementById('appToast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function calculateTotal(player) {
  let sum = 0;
  for (const cell of BOZO_CELLS) {
    const val = player.scores[cell.key];
    if (!val || val === 'X') continue;
    const n = parseInt(val, 10);
    if (!isNaN(n)) sum += n;
  }
  return sum;
}

function getLeadingScore() {
  let max = 0;
  for (const p of state.players) {
    const t = calculateTotal(p);
    if (t > max) max = t;
  }
  return max;
}

function isGameComplete() {
  if (state.players.length === 0) return false;
  return state.players.every((p) =>
    BOZO_CELLS.every((c) => Boolean(p.scores[c.key]))
  );
}

function updateCompletionIndicators() {
  const complete = isGameComplete();
  document.getElementById('gameCompleteBadge').classList.toggle('hidden', !complete);
  document.getElementById('btnShareTop').classList.toggle('btn-ready-pulse', complete);
}

function applyPenTheme() {
  document.body.setAttribute('data-pen', state.penColor);
  document.querySelectorAll('.pen-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-pen-choice') === state.penColor);
  });
}

function applyGuideTheme() {
  const sheet = document.getElementById('notepadSheet');
  const btn = document.getElementById('btnToggleGuide');
  const dot = document.getElementById('guideDot');
  sheet.classList.toggle('show-guide', state.showGuide);
  btn.setAttribute('aria-pressed', String(state.showGuide));
  dot.classList.toggle('off', !state.showGuide);

  document.querySelectorAll('.cell-guide-label').forEach((el) => {
    el.classList.toggle('is-hidden', !state.showGuide);
  });
}

/* =====================================================================
   CONTROLE CENTRAL DE MODAIS
   ===================================================================== */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('is-open');
  document.body.classList.add('modal-open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('is-open');
  if (!document.querySelector('.app-modal.is-open')) {
    document.body.classList.remove('modal-open');
  }
}

/* =====================================================================
   RENDERIZAÇÃO DA FOLHA DE JOGADORES
   ===================================================================== */
function renderPlayers(poppedCellKey = null, poppedPlayerId = null) {
  renderTurn();
  const container = document.getElementById('playersContainer');
  container.innerHTML = '';

  // Estado vazio elegante se o usuário excluiu todos os jogadores
  if (state.players.length === 0) {
    container.innerHTML = `
      <div class="empty-sheet-state">
        <h3 class="empty-sheet-title">Quem vai jogar?</h3>
        <p class="empty-sheet-desc">
          Crie uma tabela individual ou reúna várias pessoas na mesma tabela.
        </p>
        <button id="btnEmptyAddPlayer" type="button" class="btn btn-dark btn-full">
          + Criar primeira tabela
        </button>
      </div>
    `;
    document.getElementById('btnEmptyAddPlayer').addEventListener('click', openAddPlayerModal);
    updateCompletionIndicators();
    return;
  }

  const leaderScore = getLeadingScore();

  state.players.forEach((player, pIdx) => {
    const total = calculateTotal(player);
    const isLeader = leaderScore > 0 && total === leaderScore;

    const card = document.createElement('div');
    card.className = 'player-card';

    const headerHtml = teamHeader(player,card,pIdx);
    const grid3x3 = BOZO_CELLS.slice(0, 9);
    const generalCell = BOZO_CELLS[9];

    const gridHtml = `
      <div class="bozo-grid-wrap">
        <svg class="bozo-grid-svg" viewBox="0 0 204 168" fill="none">
          <path d="M 5 54 Q 68 51.5, 102 54.5 T 199 53" stroke="var(--pen-stroke)" stroke-width="2.4" stroke-linecap="round" />
          <path d="M 7 111 Q 71 113.5, 105 110.5 T 197 113" stroke="var(--pen-stroke)" stroke-width="2.4" stroke-linecap="round" />
          <path d="M 68 6 C 66.5 48, 67.5 96, 70 132 C 72 158, 92 164, 103 163 C 116 162, 134 154, 136 130 C 138 94, 137 46, 135.5 7"
                stroke="var(--pen-stroke)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>

        <div class="bozo-grid-cells">
          ${grid3x3
            .map((cell, cIdx) => {
              const val = player.scores[cell.key] || '';
              const isEmpty = !val;
              const isCrossed = val === 'X';
              const tiltClass = `tilt-${(pIdx * 3 + cIdx) % 6}`;
              const popClass = poppedPlayerId === player.id && poppedCellKey === cell.key ? 'ink-pop' : '';
              const slotExtra = cell.key === 'quadrada' ? 'slot-quadrada' : '';

              return `
                <div class="bozo-cell-slot ${slotExtra}">
                  <button
                    type="button"
                    data-score-player="${player.id}"
                    data-score-cell="${cell.key}"
                    aria-label="${escapeHtml(tableName(player))} - ${cell.name}: ${val || 'vazio'}"
                    class="bozo-cell-btn ${isCrossed ? 'is-crossed' : ''}"
                  >
                    ${
                      isEmpty
                        ? `<span class="cell-guide-label ${state.showGuide ? '' : 'is-hidden'}">${cell.guide}</span>`
                        : `<span class="cell-value ${tiltClass} ${popClass}">${escapeHtml(val)}</span>`
                    }
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    const genVal = player.scores[generalCell.key] || '';
    const genEmpty = !genVal;
    const genCrossed = genVal === 'X';
    const genPop = poppedPlayerId === player.id && poppedCellKey === generalCell.key ? 'ink-pop' : '';

    const generalHtml = `
      <div class="general-wrap">
        <div class="general-cell-box">
          <button
            type="button"
            data-score-player="${player.id}"
            data-score-cell="${generalCell.key}"
            aria-label="${escapeHtml(tableName(player))} - General: ${genVal || 'vazio'}"
            class="bozo-cell-btn ${genCrossed ? 'is-crossed' : ''}"
          >
            ${
              genEmpty
                ? `<span class="cell-guide-label ${state.showGuide ? '' : 'is-hidden'}">${generalCell.guide}</span>`
                : `<span class="cell-value tilt-3 ${genPop}">${escapeHtml(genVal)}</span>`
            }
          </button>
        </div>
      </div>
    `;

    const sumHtml = `
      <div class="sum-wrap">
        <svg width="184" height="14" viewBox="0 0 184 14" fill="none">
          <path d="M 4 8 Q 62 5, 118 7.5 T 180 6.5" stroke="var(--pen-stroke)" stroke-width="2.2" stroke-linecap="round" />
        </svg>

        <div class="sum-row">
          <svg width="24" height="24" style="margin-right:4px;flex-shrink:0;" viewBox="0 0 28 28" fill="none">
            <path d="M 4 11 Q 14 9.5, 23 11.5" stroke="var(--pen-stroke)" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M 5 18 Q 14 17, 22 18.5" stroke="var(--pen-stroke)" stroke-width="2.4" stroke-linecap="round"/>
          </svg>

          <div class="sum-oval-box">
            <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 108 56" fill="none">
              <path
                class="sum-oval-path ${total === 0 ? 'empty-oval' : ''}"
                d="M 20 12 C 42 3, 86 4, 98 18 C 108 31, 95 49, 64 51 C 32 53, 8 43, 8 28 C 8 15, 28 7, 56 8"
                stroke="var(--pen-stroke)" stroke-width="2.1" stroke-linecap="round"
              />
            </svg>
            <span class="sum-number tilt-${pIdx % 6}">${total}</span>
          </div>

          <div title="Maior pontuação" class="crown-slot ${isLeader ? 'is-leader' : ''}">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
              <path d="M 4 21 L 6 10 L 11 15 L 14 7 L 17 15 L 22 10 L 24 21 Z"
                    stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    `;

    card.innerHTML = headerHtml + gridHtml + generalHtml + sumHtml;
    container.appendChild(card);
  });

  if (watching) container.querySelectorAll('button').forEach(b=>b.disabled=true);
  else bindPlayerEvents();
  updateCompletionIndicators();
}

function bindPlayerEvents() {
  document.querySelectorAll('[data-edit-player]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      openPlayerEditModal(e.currentTarget.getAttribute('data-edit-player'));
    });
  });

  // Seletor obrigatório de pontuação (zero teclado)
  document.querySelectorAll('[data-score-cell]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const playerId = e.currentTarget.getAttribute('data-score-player');
      const cellKey = e.currentTarget.getAttribute('data-score-cell');
      openScoreModal(playerId, cellKey);
    });
  });
}

/* =====================================================================
   1. MODAL DE PONTUAÇÃO FIXA
   ===================================================================== */
function openScoreModal(playerId, cellKey) {
  const player = state.players.find((p) => p.id === playerId);
  const cellDef = BOZO_CELLS.find((c) => c.key === cellKey);
  if (!player || !cellDef) return;

  activeScoreTarget = { playerId, cellKey };
  const currentVal = player.scores[cellKey] || '';

  document.getElementById('scoreModalTitle').textContent = `${cellDef.name} — ${tableName(player)}`;
  document.getElementById('scoreModalHint').textContent = cellDef.tip;

  const grid = document.getElementById('scoreOptionsGrid');
  grid.innerHTML = '';

  cellDef.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isSelected = currentVal === opt.value;
    btn.className = `score-opt-btn ${opt.isCross ? 'is-cross' : ''} ${isSelected ? 'is-selected' : ''}`;
    btn.innerHTML = opt.sub
      ? `<span>${opt.label}</span><span class="score-opt-sub">${opt.sub}</span>`
      : `<span>${opt.label}</span>`;

    btn.addEventListener('click', () => {
      player.scores[cellKey] = opt.value;
      saveSheetState();
      closeModal('scoreModal');
      renderPlayers(cellKey, playerId);
    });

    grid.appendChild(btn);
  });

  openModal('scoreModal');
}

/* =====================================================================
   2. MODAL ADICIONAR JOGADOR (HISTÓRICO SALVO + CRIAR NOVO)
   ===================================================================== */
function openConfirmDeletePlayerModal(playerId) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return;
  pendingDeletePlayerId = playerId;

  const hasProfile = Boolean(player.profileId && roster.some((r) => r.id === player.profileId));
  document.getElementById('confirmDeletePlayerTitle').textContent = `Excluir placar de ${tableName(player)}?`;
  document.getElementById('confirmDeletePlayerDesc').textContent = hasProfile
    ? 'Deseja excluir mesmo o placar desse jogador desta folha? O perfil salvo (nome e foto) continuará no seu histórico de jogadores.'
    : 'Deseja excluir mesmo o placar desse jogador desta folha? Todas as pontuações anotadas nesta coluna serão apagadas.';

  openModal('confirmDeletePlayerModal');
}

function loadImageAsync(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getWinnersSummary() {
  const ranked = [...state.players]
    .map((p) => ({ name: tableName(p), total: calculateTotal(p) }))
    .sort((a, b) => b.total - a.total);
  const topScore = ranked.length ? ranked[0].total : 0;
  const winners = topScore > 0 ? ranked.filter((r) => r.total === topScore) : [];
  return { ranked, winners, topScore };
}

async function generateScoreboardPng() {
  if (state.players.length === 0) {
    showToast('Adicione pelo menos 1 jogador para gerar o placar.');
    return;
  }

  await document.fonts.ready;

  const penColor = PEN_PALETTE[state.penColor] || PEN_PALETTE.blue;
  const players = state.players;
  const cols = players.length === 1 ? 1 : 2;
  const rows = Math.ceil(players.length / cols);

  const scale = 2;
  const colW = 310;
  const rowH = 382;
  const padX = 44;
  const headerH = 114;
  const footerH = 66;

  const logicalW = cols * colW + padX * 2;
  const logicalH = headerH + rows * rowH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Fundo papel creme
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Pontilhado do bloco
  ctx.fillStyle = 'rgba(130, 112, 86, 0.16)';
  for (let y = 28; y < logicalH - 12; y += 20) {
    for (let x = 18; x < logicalW - 12; x += 20) {
      ctx.beginPath();
      ctx.arc(x, y, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Topo serrilhado
  ctx.fillStyle = '#d8cebc';
  ctx.fillRect(0, 0, logicalW, 18);
  ctx.strokeStyle = 'rgba(118, 102, 80, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(logicalW, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cabeçalho
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + ' · ' + now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  ctx.fillStyle = '#4a4035';
  ctx.font = '700 30px "Caveat", cursive';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOTAS · BOZÓ', padX, 58);

  ctx.fillStyle = '#8b7e6d';
  ctx.font = '500 13px "Inter", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(dateStr, logicalW - padX, 58);

  ctx.strokeStyle = 'rgba(130, 112, 86, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, 86);
  ctx.lineTo(logicalW - padX, 86);
  ctx.stroke();

  const avatarImgs = await Promise.all(
    players.map((p) => (p.avatar ? loadImageAsync(p.avatar) : Promise.resolve(null)))
  );

  const { winners, topScore } = getWinnersSummary();

  players.forEach((player, idx) => {
    const penColor = PEN_PALETTE[player.ink || state.penColor];
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = padX + col * colW + colW / 2;
    const topY = headerH + row * rowH;

    const nameY = topY + 24;
    if (avatarImgs[idx]) {
      const avatarR = 22;
      const avatarX = cx - 54;
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, nameY, avatarR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avatarImgs[idx], avatarX - avatarR, nameY - avatarR, avatarR * 2, avatarR * 2);
      ctx.restore();

      ctx.strokeStyle = penColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(avatarX, nameY, avatarR + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = penColor;
      ctx.font = `400 34px "${fontOf(player.font)}", cursive`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tableName(player), avatarX + avatarR + 14, nameY + 2, 156);
    } else {
      ctx.fillStyle = penColor;
      ctx.font = `400 36px "${fontOf(player.font)}", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tableName(player), cx, nameY + 2, 210);
    }

    // Grade Bozó com "U"
    const gX = cx - 102;
    const gY = topY + 62;

    ctx.strokeStyle = penColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(gX + 5, gY + 54);
    ctx.quadraticCurveTo(gX + 102, gY + 51, gX + 199, gY + 53.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gX + 7, gY + 111);
    ctx.quadraticCurveTo(gX + 104, gY + 113.5, gX + 197, gY + 112);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gX + 68, gY + 6);
    ctx.bezierCurveTo(gX + 66.5, gY + 48, gX + 67.5, gY + 96, gX + 70, gY + 132);
    ctx.bezierCurveTo(gX + 72, gY + 158, gX + 92, gY + 164, gX + 103, gY + 163);
    ctx.bezierCurveTo(gX + 116, gY + 162, gX + 134, gY + 154, gX + 136, gY + 130);
    ctx.bezierCurveTo(gX + 138, gY + 94, gX + 137, gY + 46, gX + 135.5, gY + 7);
    ctx.stroke();

    const cellCenters = [
      [34, 28], [102, 28], [170, 28],
      [34, 83], [102, 83], [170, 83],
      [34, 138], [102, 134], [170, 138]
    ];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    BOZO_CELLS.slice(0, 9).forEach((cell, cIdx) => {
      const val = player.scores[cell.key];
      if (!val) return;
      const [ox, oy] = cellCenters[cIdx];
      ctx.save();
      ctx.translate(gX + ox, gY + oy);
      ctx.rotate((((idx * 3 + cIdx) % 5) - 2) * 0.015);
      ctx.fillStyle = penColor;
      ctx.globalAlpha = val === 'X' ? 0.75 : 1;
      ctx.font = `400 32px "${fontOf(player.font)}", cursive`;
      ctx.fillText(val, 0, 0);
      ctx.restore();
    });

    const genVal = player.scores.general;
    if (genVal) {
      ctx.save();
      ctx.fillStyle = penColor;
      ctx.globalAlpha = genVal === 'X' ? 0.75 : 1;
      ctx.font = `400 32px "${fontOf(player.font)}", cursive`;
      ctx.fillText(genVal, cx, gY + 190);
      ctx.restore();
    }

    // Soma final
    const lineY = gY + 220;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 90, lineY);
    ctx.quadraticCurveTo(cx, lineY - 2.5, cx + 90, lineY - 0.5);
    ctx.stroke();

    const total = calculateTotal(player);
    const totalY = lineY + 38;

    ctx.beginPath();
    ctx.moveTo(cx - 72, totalY - 4);
    ctx.lineTo(cx - 56, totalY - 3);
    ctx.moveTo(cx - 71, totalY + 4);
    ctx.lineTo(cx - 57, totalY + 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, totalY, 46, 22, -0.04, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = penColor;
    ctx.font = `400 36px "${fontOf(player.font)}", cursive`;
    ctx.fillText(String(total), cx, totalY + 2);

    if (topScore > 0 && total === topScore) {
      const kx = cx + 62;
      const ky = totalY;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(kx - 10, ky + 7);
      ctx.lineTo(kx - 8, ky - 4);
      ctx.lineTo(kx - 3, ky + 1);
      ctx.lineTo(kx, ky - 7);
      ctx.lineTo(kx + 3, ky + 1);
      ctx.lineTo(kx + 8, ky - 4);
      ctx.lineTo(kx + 10, ky + 7);
      ctx.closePath();
      ctx.stroke();
    }
  });

  // Rodapé
  ctx.strokeStyle = 'rgba(130, 112, 86, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padX, logicalH - footerH + 8);
  ctx.lineTo(logicalW - padX, logicalH - footerH + 8);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (winners.length === 1) {
    ctx.fillStyle = '#92400e';
    ctx.font = '700 22px "Caveat", cursive';
    ctx.fillText(`Vencedor: ${winners[0].name} — ${topScore} pts`, logicalW / 2, logicalH - 28, logicalW - 30);
  } else if (winners.length > 1) {
    const names = winners.map((w) => w.name).join(' & ');
    ctx.fillStyle = '#92400e';
    ctx.font = '700 22px "Caveat", cursive';
    ctx.fillText(`Empate: ${names} — ${topScore} pts`, logicalW / 2, logicalH - 28, logicalW - 30);
  } else {
    ctx.fillStyle = '#8b7e6d';
    ctx.font = '600 18px "Caveat", cursive';
    ctx.fillText('Bloco de Bozó', logicalW / 2, logicalH - 28, logicalW - 30);
  }

  lastGeneratedDataUrl = canvas.toDataURL('image/png');
  lastGeneratedBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

  document.getElementById('sharePreviewImg').src = lastGeneratedDataUrl;
  openModal('shareModal');
}

function downloadPng() {
  if (!lastGeneratedDataUrl) return;
  const link = document.createElement('a');
  link.href = lastGeneratedDataUrl;
  link.download = 'placar-bozo.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Imagem baixada (placar-bozo.png)!');
}

function copyTextSummary() {
  const { ranked, topScore } = getWinnersSummary();
  const lines = ['🎲 *Placar — Bloco de Bozó*', ''];
  ranked.forEach((item, idx) => {
    const medal = topScore > 0 && item.total === topScore ? '👑' : `${idx + 1}º`;
    lines.push(`${medal} *${item.name}*: ${item.total} pts`);
  });

  const ta = document.createElement('textarea');
  ta.value = lines.join('\n');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    if (!document.execCommand('copy')) throw new Error('Cópia recusada');
    showToast('Resumo copiado para o WhatsApp!');
  } catch (err) {
    showToast('Não foi possível copiar o resumo.');
  }
  document.body.removeChild(ta);
}

/* =====================================================================
   INICIALIZAÇÃO & EVENTOS GLOBAIS
   ===================================================================== */
function initApp() {
  account.start();
  initTableControls();
  applyPenTheme();
  renderPlayers();
  applyGuideTheme();

  // 5 Cores de caneta
  document.querySelectorAll('.pen-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.penColor = btn.getAttribute('data-pen-choice');
      saveSheetState();
      applyPenTheme();
    });
  });

  document.getElementById('btnAddPlayer').addEventListener('click', openAddPlayerModal);
  // Toggle Gabarito
  document.getElementById('btnToggleGuide').addEventListener('click', () => {
    state.showGuide = !state.showGuide;
    saveSheetState();
    applyGuideTheme();
  });

  // Nova Folha
  document.getElementById('btnClearSheet').addEventListener('click', () => account.isLive() ? showToast('Encerre a transmissão antes de trocar a folha.') : openModal('confirmSheetModal'));
  document.getElementById('btnCancelClearSheet').addEventListener('click', () => closeModal('confirmSheetModal'));

  document.getElementById('btnConfirmClearPoints').addEventListener('click', () => {
    account.newGame();
    state.round=1; state.turn=0;
    state.players.forEach((p) => { p.scores = {}; });
    saveSheetState();
    renderPlayers();
    closeModal('confirmSheetModal');
    showToast('Pontuações apagadas!');
  });

  document.getElementById('btnConfirmResetSheet').addEventListener('click', () => {
    account.newGame();
    state = getDefaultSheetState();
    saveSheetState();
    applyPenTheme();
    applyGuideTheme();
    renderPlayers();
    closeModal('confirmSheetModal');
    showToast('Folha resetada!');
  });

  // Modal Pontuação
  document.getElementById('btnCloseScoreModal').addEventListener('click', () => closeModal('scoreModal'));
  document.getElementById('btnClearCell').addEventListener('click', () => {
    if (!activeScoreTarget) return;
    const p = state.players.find((pl) => pl.id === activeScoreTarget.playerId);
    if (p) {
      delete p.scores[activeScoreTarget.cellKey];
      saveSheetState();
      renderPlayers();
    }
    closeModal('scoreModal');
  });

  // Confirmação: Excluir Jogador da Folha
  document.getElementById('btnCancelDeletePlayer').addEventListener('click', () => {
    pendingDeletePlayerId = null;
    closeModal('confirmDeletePlayerModal');
  });

  document.getElementById('btnConfirmDeletePlayer').addEventListener('click', () => {
    if (!pendingDeletePlayerId) return;
    const removed = state.players.find((p) => p.id === pendingDeletePlayerId);
    const current = state.players[state.turn];
    state.players = state.players.filter((p) => p.id !== pendingDeletePlayerId);
    state.turn = current===removed ? state.turn % (state.players.length||1) : Math.max(0,state.players.indexOf(current));
    pendingDeletePlayerId = null;
    saveSheetState();
    renderPlayers();
    closeModal('confirmDeletePlayerModal');
    if (removed) showToast(`Placar de ${removed.name} excluído.`);
  });

  // Finalizar / Compartilhar Placar
  document.getElementById('btnShareTop').addEventListener('click', generateScoreboardPng);
  document.getElementById('btnShareBottom').addEventListener('click', generateScoreboardPng);
  document.getElementById('btnCloseShareModal').addEventListener('click', () => closeModal('shareModal'));
  document.getElementById('btnDownloadPng').addEventListener('click', downloadPng);
  document.getElementById('btnCopySummary').addEventListener('click', copyTextSummary);

  document.getElementById('btnNativeShare').addEventListener('click', async () => {
    if (!lastGeneratedBlob) return;
    try {
      const file = new File([lastGeneratedBlob], 'placar-bozo.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Placar de Bozó' });
      } else {
        downloadPng();
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') downloadPng();
    }
  });

  // Fechar modal ao tocar fora do card
  document.querySelectorAll('.app-modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal.id);
    });
  });
}

window.addEventListener('DOMContentLoaded', initApp);
