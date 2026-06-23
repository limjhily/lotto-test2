// Lotto Master Frontend Application Logic

// Core Application State
let state = {
  savedGames: [],      // Saved games: { id, numbers: [], label, createdAt }
  includeNumbers: [],  // Numbers to force include in auto-gen (max 5)
  excludeNumbers: [],  // Numbers to force exclude in auto-gen (max 15)
  manualSelection: [], // Currently selected numbers in manual slip (max 6)
  latestDrawNo: null,  // Latest drawn lotto number from server
  currentWinningInfo: null // Fetched official winning numbers and prize details
};

// DOM Elements
const headerLatestDraw = document.getElementById('header-latest-draw');
const tabAutoBtn = document.getElementById('tab-auto-btn');
const tabManualBtn = document.getElementById('tab-manual-btn');
const tabAutoContent = document.getElementById('tab-auto-content');
const tabManualContent = document.getElementById('tab-manual-content');

// Auto-Generator Elements
const toggleIncludeGridBtn = document.getElementById('toggle-include-grid-btn');
const toggleExcludeGridBtn = document.getElementById('toggle-exclude-grid-btn');
const includeSelectorGrid = document.getElementById('include-selector-grid');
const excludeSelectorGrid = document.getElementById('exclude-selector-grid');
const includeNumbersContainer = document.getElementById('include-numbers-container');
const excludeNumbersContainer = document.getElementById('exclude-numbers-container');
const autoIncludeTags = document.getElementById('auto-include-tags');
const autoExcludeTags = document.getElementById('auto-exclude-tags');
const generateCountSelect = document.getElementById('generate-count');
const generateAutoBtn = document.getElementById('generate-auto-btn');
const generatedResultsWrapper = document.getElementById('generated-results-wrapper');
const generatedGamesList = document.getElementById('generated-games-list');
const saveAllGeneratedBtn = document.getElementById('save-all-generated-btn');

// Manual Marker Elements
const manualSlipGrid = document.getElementById('manual-slip-grid');
const manualSelectionCount = document.getElementById('manual-selection-count');
const clearManualBtn = document.getElementById('clear-manual-btn');
const manualGameLabel = document.getElementById('manual-game-label');
const saveManualBtn = document.getElementById('save-manual-btn');

// Saved Games Elements
const savedGamesContainer = document.getElementById('saved-games-container');
const savedEmptyState = document.getElementById('saved-empty-state');
const clearAllSavedBtn = document.getElementById('clear-all-saved-btn');

// Winner Checker Elements
const targetDrawInput = document.getElementById('target-draw-input');
const fetchWinningBtn = document.getElementById('fetch-winning-btn');
const winningNumbersBoard = document.getElementById('winning-numbers-board');
const winningDrawTitle = document.getElementById('winning-draw-title');
const winningDrawDate = document.getElementById('winning-draw-date');
const winningPrizeInfo = document.getElementById('winning-prize-info');
const firstWinnerCount = document.getElementById('first-winner-count');
const firstWinnerAmount = document.getElementById('first-winner-amount');

// Temporary storage for current auto-generated batch
let currentGeneratedGames = [];

// Helper: Get lotto ball color CSS class based on the number
function getBallClass(number) {
  if (number >= 1 && number <= 10) return 'ball-1-10';
  if (number >= 11 && number <= 20) return 'ball-11-20';
  if (number >= 21 && number <= 30) return 'ball-21-30';
  if (number >= 31 && number <= 40) return 'ball-31-40';
  if (number >= 41 && number <= 45) return 'ball-41-45';
  return 'bg-gray-200 text-gray-700';
}

// ----------------------------------------------------
// Initialization
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  loadSavedGames();
  initializeTabs();
  renderSelectionGrids();
  setupEventListeners();
  fetchLatestDraw();
});

// Load games from localStorage
function loadSavedGames() {
  const data = localStorage.getItem('lotto_saved_games');
  if (data) {
    try {
      state.savedGames = JSON.parse(data);
    } catch (e) {
      console.error('Error parsing saved games:', e);
      state.savedGames = [];
    }
  }
  renderSavedGames();
}

// Save games to localStorage
function saveGamesToStorage() {
  localStorage.setItem('lotto_saved_games', JSON.stringify(state.savedGames));
  renderSavedGames();
}

// ----------------------------------------------------
// Tab Navigation
// ----------------------------------------------------
function initializeTabs() {
  tabAutoBtn.addEventListener('click', () => {
    switchTab('auto');
  });
  tabManualBtn.addEventListener('click', () => {
    switchTab('manual');
  });
}

function switchTab(tab) {
  if (tab === 'auto') {
    tabAutoBtn.className = 'flex-1 py-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all bg-indigo-600 text-white shadow-md';
    tabManualBtn.className = 'flex-1 py-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all text-gray-500 hover:text-gray-800';
    tabAutoContent.classList.remove('hidden');
    tabManualContent.classList.add('hidden');
  } else {
    tabManualBtn.className = 'flex-1 py-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all bg-purple-600 text-white shadow-md';
    tabAutoBtn.className = 'flex-1 py-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all text-gray-500 hover:text-gray-800';
    tabManualContent.classList.remove('hidden');
    tabAutoContent.classList.add('hidden');
  }
}

// ----------------------------------------------------
// Render Grids (Manual Marker & In/Exclude Selectors)
// ----------------------------------------------------
function renderSelectionGrids() {
  // 1. Manual Marker Slip (1 to 45)
  manualSlipGrid.innerHTML = '';
  for (let i = 1; i <= 45; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-10 h-10 mx-auto text-sm font-bold border border-gray-200 rounded-full flex items-center justify-center hover:bg-purple-50 transition';
    btn.textContent = i;
    btn.dataset.num = i;
    btn.addEventListener('click', () => toggleManualSelection(i, btn));
    manualSlipGrid.appendChild(btn);
  }

  // 2. Auto-Gen Include Selector (1 to 45)
  includeNumbersContainer.innerHTML = '';
  for (let i = 1; i <= 45; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-indigo-100 transition';
    btn.textContent = i;
    btn.dataset.num = i;
    btn.addEventListener('click', () => toggleIncludeNumber(i, btn));
    includeNumbersContainer.appendChild(btn);
  }

  // 3. Auto-Gen Exclude Selector (1 to 45)
  excludeNumbersContainer.innerHTML = '';
  for (let i = 1; i <= 45; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-rose-100 transition';
    btn.textContent = i;
    btn.dataset.num = i;
    btn.addEventListener('click', () => toggleExcludeNumber(i, btn));
    excludeNumbersContainer.appendChild(btn);
  }
}

// Global helper to close selector grids
window.closeSelectorGrid = function(id) {
  document.getElementById(id).classList.add('hidden');
};

// ----------------------------------------------------
// Interaction: Manual Marking
// ----------------------------------------------------
function toggleManualSelection(num, element) {
  const index = state.manualSelection.indexOf(num);
  if (index > -1) {
    state.manualSelection.splice(index, 1);
    element.className = 'w-10 h-10 mx-auto text-sm font-bold border border-gray-200 rounded-full flex items-center justify-center hover:bg-purple-50 transition';
  } else {
    if (state.manualSelection.length >= 6) {
      alert('로또 번호는 최대 6개까지만 마킹할 수 있습니다.');
      return;
    }
    state.manualSelection.push(num);
    element.className = 'w-10 h-10 mx-auto text-sm font-bold bg-purple-600 text-white rounded-full flex items-center justify-center shadow-md transition transform scale-110';
  }
  
  // Sort manually selected numbers
  state.manualSelection.sort((a, b) => a - b);
  manualSelectionCount.textContent = state.manualSelection.length;
}

function clearManualSelection() {
  state.manualSelection = [];
  manualSelectionCount.textContent = '0';
  manualGameLabel.value = '';
  
  // Reset grid styles
  Array.from(manualSlipGrid.children).forEach(btn => {
    btn.className = 'w-10 h-10 mx-auto text-sm font-bold border border-gray-200 rounded-full flex items-center justify-center hover:bg-purple-50 transition';
  });
}

function saveManualGame() {
  if (state.manualSelection.length !== 6) {
    alert('반드시 6개의 번호를 선택해야 저장할 수 있습니다.');
    return;
  }

  const label = manualGameLabel.value.trim() || `수동 번호 #${state.savedGames.length + 1}`;
  
  const newGame = {
    id: 'g_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    numbers: [...state.manualSelection],
    label: label,
    createdAt: new Date().toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  };

  state.savedGames.unshift(newGame);
  saveGamesToStorage();
  clearManualSelection();
  alert('선택한 번호가 성공적으로 저장되었습니다!');
}

// ----------------------------------------------------
// Interaction: In/Exclude Rules for Auto-Gen
// ----------------------------------------------------
function toggleIncludeNumber(num, element) {
  // If it's already in exclude, warn and remove from exclude
  if (state.excludeNumbers.includes(num)) {
    alert('해당 번호가 이미 "제외할 번호"에 포함되어 있어 해제 후 고정합니다.');
    state.excludeNumbers = state.excludeNumbers.filter(n => n !== num);
    const exBtn = excludeNumbersContainer.querySelector(`[data-num="${num}"]`);
    if (exBtn) exBtn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-rose-100 transition';
    updateExcludeTags();
  }

  const index = state.includeNumbers.indexOf(num);
  if (index > -1) {
    state.includeNumbers.splice(index, 1);
    element.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-indigo-100 transition';
  } else {
    if (state.includeNumbers.length >= 5) {
      alert('고정할 번호는 최대 5개까지 선택할 수 있습니다.');
      return;
    }
    state.includeNumbers.push(num);
    element.className = 'w-8 h-8 text-xs font-bold bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-sm scale-105';
  }
  
  updateIncludeTags();
}

function toggleExcludeNumber(num, element) {
  // If it's already in include, warn and remove from include
  if (state.includeNumbers.includes(num)) {
    alert('해당 번호가 이미 "고정할 번호"에 포함되어 있어 해제 후 제외합니다.');
    state.includeNumbers = state.includeNumbers.filter(n => n !== num);
    const inBtn = includeNumbersContainer.querySelector(`[data-num="${num}"]`);
    if (inBtn) inBtn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-indigo-100 transition';
    updateIncludeTags();
  }

  const index = state.excludeNumbers.indexOf(num);
  if (index > -1) {
    state.excludeNumbers.splice(index, 1);
    element.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-rose-100 transition';
  } else {
    if (state.excludeNumbers.length >= 15) {
      alert('제외할 번호는 최대 15개까지 선택할 수 있습니다.');
      return;
    }
    state.excludeNumbers.push(num);
    element.className = 'w-8 h-8 text-xs font-bold bg-rose-600 text-white rounded-full flex items-center justify-center shadow-sm scale-105';
  }
  
  updateExcludeTags();
}

function updateIncludeTags() {
  state.includeNumbers.sort((a, b) => a - b);
  if (state.includeNumbers.length === 0) {
    autoIncludeTags.innerHTML = '선택한 고정수가 여기에 표시됩니다.';
    return;
  }
  
  autoIncludeTags.innerHTML = state.includeNumbers.map(n => `
    <span class="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full font-bold text-xs">
      ${n}
      <button onclick="removeInclude(${n})" class="hover:text-indigo-950 font-bold">×</button>
    </span>
  `).join('');
}

function updateExcludeTags() {
  state.excludeNumbers.sort((a, b) => a - b);
  if (state.excludeNumbers.length === 0) {
    autoExcludeTags.innerHTML = '선택한 제외수가 여기에 표시됩니다.';
    return;
  }
  
  autoExcludeTags.innerHTML = state.excludeNumbers.map(n => `
    <span class="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full font-bold text-xs">
      ${n}
      <button onclick="removeExclude(${n})" class="hover:text-rose-950 font-bold">×</button>
    </span>
  `).join('');
}

window.removeInclude = function(num) {
  state.includeNumbers = state.includeNumbers.filter(n => n !== num);
  const btn = includeNumbersContainer.querySelector(`[data-num="${num}"]`);
  if (btn) btn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-indigo-100 transition';
  updateIncludeTags();
};

window.removeExclude = function(num) {
  state.excludeNumbers = state.excludeNumbers.filter(n => n !== num);
  const btn = excludeNumbersContainer.querySelector(`[data-num="${num}"]`);
  if (btn) btn.className = 'w-8 h-8 text-xs font-semibold border border-gray-200 rounded-full flex items-center justify-center hover:bg-rose-100 transition';
  updateExcludeTags();
};

// ----------------------------------------------------
// Core Logic: Generating Lotto Numbers
// ----------------------------------------------------
function generateLottoGames() {
  const count = parseInt(generateCountSelect.value) || 5;
  currentGeneratedGames = [];
  
  // Available pool: 1 to 45 minus exclude list
  const availablePool = [];
  for (let i = 1; i <= 45; i++) {
    if (!state.excludeNumbers.includes(i) && !state.includeNumbers.includes(i)) {
      availablePool.push(i);
    }
  }

  // Double check validation: must have enough numbers to form a games
  const requiredRandomCount = 6 - state.includeNumbers.length;
  if (availablePool.length < requiredRandomCount) {
    alert('고정수와 제외수 필터를 적용한 후 남은 숫자가 부족하여 번호를 생성할 수 없습니다. 제외수를 줄여주세요.');
    return;
  }

  for (let g = 0; g < count; g++) {
    const gameNumbers = [...state.includeNumbers];
    const poolCopy = [...availablePool];

    // Pick random unique elements from pool
    while (gameNumbers.length < 6) {
      const randomIndex = Math.floor(Math.random() * poolCopy.length);
      const picked = poolCopy.splice(randomIndex, 1)[0];
      gameNumbers.push(picked);
    }

    gameNumbers.sort((a, b) => a - b);
    currentGeneratedGames.push({
      id: 'g_temp_' + g + '_' + Date.now(),
      numbers: gameNumbers,
      isSelected: true // enabled to be saved by default
    });
  }

  renderGeneratedResults();
}

function renderGeneratedResults() {
  generatedResultsWrapper.classList.remove('hidden');
  generatedGamesList.innerHTML = '';

  currentGeneratedGames.forEach((game, index) => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-100 hover:bg-indigo-50/20 transition gap-2';
    
    // Toggle selector
    const leftPart = document.createElement('div');
    leftPart.className = 'flex items-center gap-3';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = game.isSelected;
    checkbox.className = 'w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300';
    checkbox.addEventListener('change', (e) => {
      game.isSelected = e.target.checked;
    });

    const indexBadge = document.createElement('span');
    indexBadge.className = 'text-xs font-black text-gray-400 bg-gray-200/60 px-2 py-1 rounded-md';
    indexBadge.textContent = String.fromCharCode(65 + index); // A, B, C, D, E

    const ballsWrap = document.createElement('div');
    ballsWrap.className = 'flex items-center gap-1.5 ml-1';
    game.numbers.forEach(num => {
      const ball = document.createElement('span');
      ball.className = `lotto-ball !w-8 !h-8 !text-sm ${getBallClass(num)}`;
      ball.textContent = num;
      ballsWrap.appendChild(ball);
    });

    leftPart.appendChild(checkbox);
    leftPart.appendChild(indexBadge);
    leftPart.appendChild(ballsWrap);

    // Custom Label for saving individual
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = `번호명 (기본: 스마트자동)`;
    input.className = 'hidden sm:block text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 w-36 focus:outline-none focus:ring-1 focus:ring-indigo-500';
    input.addEventListener('input', (e) => {
      game.customLabel = e.target.value.trim();
    });

    row.appendChild(leftPart);
    row.appendChild(input);
    generatedGamesList.appendChild(row);
  });
}

function saveSelectedGeneratedGames() {
  const gamesToSave = currentGeneratedGames.filter(g => g.isSelected);
  if (gamesToSave.length === 0) {
    alert('저장할 게임을 최소 하나 이상 선택해주세요.');
    return;
  }

  gamesToSave.forEach(game => {
    const label = game.customLabel || `자동 생성 번호 #${state.savedGames.length + 1}`;
    state.savedGames.unshift({
      id: 'g_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      numbers: [...game.numbers],
      label: label,
      createdAt: new Date().toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    });
  });

  saveGamesToStorage();
  
  // Hide results list and reset
  generatedResultsWrapper.classList.add('hidden');
  currentGeneratedGames = [];
  
  alert('선택한 번호들이 저장 목록에 추가되었습니다!');
}

// ----------------------------------------------------
// UI Render: Saved Games List
// ----------------------------------------------------
function renderSavedGames() {
  savedGamesContainer.innerHTML = '';
  
  if (state.savedGames.length === 0) {
    savedEmptyState.classList.remove('hidden');
    clearAllSavedBtn.classList.add('hidden');
    return;
  }

  savedEmptyState.classList.add('hidden');
  clearAllSavedBtn.classList.remove('hidden');

  // Parse winning numbers for calculation in matching
  const winNumbers = state.currentWinningInfo ? [
    state.currentWinningInfo.drwtNo1,
    state.currentWinningInfo.drwtNo2,
    state.currentWinningInfo.drwtNo3,
    state.currentWinningInfo.drwtNo4,
    state.currentWinningInfo.drwtNo5,
    state.currentWinningInfo.drwtNo6
  ] : [];
  const bonusNo = state.currentWinningInfo ? state.currentWinningInfo.bnusNo : null;
  const winSet = new Set(winNumbers);

  state.savedGames.forEach((game) => {
    const card = document.createElement('div');
    card.className = 'bg-gray-50 border border-gray-100 rounded-2xl p-4 flex flex-col gap-3 hover:border-indigo-300 hover:shadow-sm transition relative group';

    // Header info (label + date + action button)
    const cardHeader = document.createElement('div');
    cardHeader.className = 'flex justify-between items-start gap-2';
    
    const infoWrap = document.createElement('div');
    infoWrap.innerHTML = `
      <h3 class="font-bold text-gray-800 text-sm flex items-center gap-1.5">
        <span class="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
        ${escapeHTML(game.label)}
      </h3>
      <span class="text-[10px] text-gray-400 font-medium block mt-0.5">${game.createdAt}</span>
    `;

    // Match Result Indicator (Shown if winning info exists)
    let matchBadgeHTML = '';
    if (state.currentWinningInfo) {
      const matchCount = game.numbers.filter(n => winSet.has(n)).length;
      const isBonusMatched = game.numbers.includes(bonusNo);
      let rank = 0; // 0 means no prize

      if (matchCount === 6) rank = 1;
      else if (matchCount === 5 && isBonusMatched) rank = 2;
      else if (matchCount === 5) rank = 3;
      else if (matchCount === 4) rank = 4;
      else if (matchCount === 3) rank = 5;

      if (rank > 0) {
        let rankColor = '';
        switch(rank) {
          case 1: rankColor = 'bg-amber-500 text-white font-extrabold ring-4 ring-amber-200'; break;
          case 2: rankColor = 'bg-indigo-600 text-white font-black ring-2 ring-indigo-200'; break;
          case 3: rankColor = 'bg-indigo-500 text-white font-bold'; break;
          case 4: rankColor = 'bg-slate-700 text-white font-semibold'; break;
          case 5: rankColor = 'bg-slate-400 text-white font-semibold'; break;
        }
        matchBadgeHTML = `<span class="text-[10px] uppercase font-black px-2.5 py-1 rounded-lg shadow-sm ${rankColor}">${rank}등 당첨!</span>`;
      } else {
        matchBadgeHTML = `<span class="text-[10px] bg-gray-200 text-gray-400 font-semibold px-2 py-1 rounded-lg">낙첨 (${matchCount}개 일치)</span>`;
      }
    }

    const badgeAndAction = document.createElement('div');
    badgeAndAction.className = 'flex items-center gap-2';
    badgeAndAction.innerHTML = matchBadgeHTML;

    const delBtn = document.createElement('button');
    delBtn.className = 'p-1.5 text-gray-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition';
    delBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trash-2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>`;
    delBtn.addEventListener('click', () => deleteSavedGame(game.id));
    badgeAndAction.appendChild(delBtn);

    cardHeader.appendChild(infoWrap);
    cardHeader.appendChild(badgeAndAction);

    // Balls display
    const ballsRow = document.createElement('div');
    ballsRow.className = 'flex items-center gap-1.5 justify-start mt-1';
    
    game.numbers.forEach(num => {
      const ball = document.createElement('span');
      // Highlight ball if it matches official winning number!
      const isMatched = winSet.has(num);
      const isBonus = (num === bonusNo);
      
      let highlightClass = '';
      if (state.currentWinningInfo) {
        if (isMatched) {
          highlightClass = 'ring-4 ring-emerald-400 font-black scale-105 shadow-md';
        } else if (isBonus) {
          highlightClass = 'ring-4 ring-amber-400 font-black scale-105 shadow-md';
        } else {
          highlightClass = 'opacity-40'; // dim unselected ones to highlight winnings
        }
      }

      ball.className = `lotto-ball !w-8 !h-8 !text-sm ${getBallClass(num)} ${highlightClass}`;
      ball.textContent = num;
      ballsRow.appendChild(ball);
    });

    card.appendChild(cardHeader);
    card.appendChild(ballsRow);
    savedGamesContainer.appendChild(card);
  });
}

function deleteSavedGame(id) {
  state.savedGames = state.savedGames.filter(g => g.id !== id);
  saveGamesToStorage();
}

function clearAllSavedGames() {
  if (confirm('저장된 모든 로또 번호를 정말로 삭제하시겠습니까?')) {
    state.savedGames = [];
    saveGamesToStorage();
  }
}

// Helper: Escape HTML strings to prevent XSS
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ----------------------------------------------------
// Real Winning Number Fetch & Display
// ----------------------------------------------------
async function fetchLatestDraw() {
  try {
    const response = await fetch('/api/latest-draw');
    if (!response.ok) throw new Error('Failed to fetch latest draw info');
    const data = await response.json();
    
    state.latestDrawNo = data.latestDraw;
    headerLatestDraw.textContent = `제 ${state.latestDrawNo}회`;
    targetDrawInput.value = state.latestDrawNo;
    
    // Automatically load the latest draw's winning numbers!
    fetchWinningNumbers(state.latestDrawNo);
  } catch (error) {
    console.error('Error in fetchLatestDraw:', error);
    headerLatestDraw.textContent = '조회 불가';
  }
}

async function fetchWinningNumbers(drawNo) {
  if (!drawNo) return;
  
  try {
    // Show loading state
    fetchWinningBtn.disabled = true;
    fetchWinningBtn.innerHTML = `<span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>`;

    const response = await fetch(`/api/lotto?draw=${drawNo}`);
    if (!response.ok) {
      throw new Error('해당 회차는 존재하지 않거나 발표 전입니다.');
    }

    const data = await response.json();
    state.currentWinningInfo = data;
    
    renderWinningNumbers(data);
    // Re-render saved list so matched numbers are highlighted
    renderSavedGames();

  } catch (error) {
    console.error('Error fetching winning numbers:', error);
    alert(error.message || '당첨 결과를 불러오는 데 실패했습니다.');
    state.currentWinningInfo = null;
    winningNumbersBoard.classList.add('hidden');
    renderSavedGames(); // Re-render to clear highlights
  } finally {
    fetchWinningBtn.disabled = false;
    fetchWinningBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-search"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg> 조회`;
  }
}

function renderWinningNumbers(data) {
  winningNumbersBoard.classList.remove('hidden');
  
  if (data.isSimulated) {
    winningDrawTitle.innerHTML = `제 ${data.drwNo}회 당첨 결과 <span class="bg-indigo-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-1">시뮬레이션</span>`;
  } else {
    winningDrawTitle.innerHTML = `제 ${data.drwNo}회 당첨 결과 <span class="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-1">실시간</span>`;
  }
  
  winningDrawDate.textContent = `${data.drwNoDate} 추첨`;

  // Set Balls
  const ballIds = [1, 2, 3, 4, 5, 6];
  ballIds.forEach(id => {
    const ballElement = document.getElementById(`win-ball-${id}`);
    const num = data[`drwtNo${id}`];
    ballElement.textContent = num;
    ballElement.className = `lotto-ball ${getBallClass(num)}`;
  });

  const bonusElement = document.getElementById('win-ball-bonus');
  bonusElement.textContent = data.bnusNo;
  bonusElement.className = `lotto-ball ${getBallClass(data.bnusNo)}`;

  // Set Prizes
  if (data.firstWinamnt && data.firstPrzwnerCo) {
    winningPrizeInfo.classList.remove('hidden');
    firstWinnerCount.textContent = `${Number(data.firstPrzwnerCo).toLocaleString()}명`;
    firstWinnerAmount.textContent = `${Number(data.firstWinamnt).toLocaleString()}원`;
  } else {
    winningPrizeInfo.classList.add('hidden');
  }
}

// ----------------------------------------------------
// Setup Event Listeners
// ----------------------------------------------------
function setupEventListeners() {
  // Grids toggles
  toggleIncludeGridBtn.addEventListener('click', () => {
    includeSelectorGrid.classList.toggle('hidden');
    excludeSelectorGrid.classList.add('hidden');
  });

  toggleExcludeGridBtn.addEventListener('click', () => {
    excludeSelectorGrid.classList.toggle('hidden');
    includeSelectorGrid.classList.add('hidden');
  });

  // Main Generator Buttons
  generateAutoBtn.addEventListener('click', generateLottoGames);
  saveAllGeneratedBtn.addEventListener('click', saveSelectedGeneratedGames);

  // Manual Slate Buttons
  clearManualBtn.addEventListener('click', clearManualSelection);
  saveManualBtn.addEventListener('click', saveManualGame);

  // Winner Inquiry Button
  fetchWinningBtn.addEventListener('click', () => {
    const drawNo = parseInt(targetDrawInput.value);
    if (!drawNo || drawNo <= 0) {
      alert('올바른 회차를 입력해주세요.');
      return;
    }
    fetchWinningNumbers(drawNo);
  });

  // Enter key support for input
  targetDrawInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      fetchWinningBtn.click();
    }
  });

  // Clear All Saved Button
  clearAllSavedBtn.addEventListener('click', clearAllSavedGames);
}
