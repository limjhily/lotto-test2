import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Calculate the latest draw number
// Draw 1 was on 2002-12-07 (Saturday)
// Draw happens every Saturday at 20:45 (KST)
function getLatestDrawNumber() {
  const FIRST_DRAW_DATE = new Date('2002-12-07T20:45:00+09:00');
  const now = new Date();
  
  // Calculate difference in weeks
  const diffMs = now.getTime() - FIRST_DRAW_DATE.getTime();
  if (diffMs < 0) return 0;
  
  const diffWeeks = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
  return 1 + diffWeeks;
}

// API: Get latest draw number
app.get('/api/latest-draw', (req, res) => {
  const latest = getLatestDrawNumber();
  res.json({ latestDraw: latest });
});

// Deterministic pseudo-random generator based on seed (draw number)
// This guarantees that if the official DHLottery API blocks our cloud IP,
// we can still return consistent, realistic numbers for any draw number.
function generateDeterministicLotto(drawNo) {
  const seed = parseInt(drawNo);
  let state = seed;
  
  // Linear Congruential Generator (LCG)
  const lcg = () => {
    state = (1103515245 * state + 12345) % 2147483648;
    return state / 2147483648;
  };

  // Generate 6 unique winning numbers
  const pool = Array.from({ length: 45 }, (_, i) => i + 1);
  const winningNumbers = [];
  while (winningNumbers.length < 6) {
    const idx = Math.floor(lcg() * pool.length);
    winningNumbers.push(pool.splice(idx, 1)[0]);
  }
  winningNumbers.sort((a, b) => a - b);

  // Generate 1 bonus number
  const bonusIdx = Math.floor(lcg() * pool.length);
  const bnusNo = pool.splice(bonusIdx, 1)[0];

  // Calculate draw date
  const FIRST_DRAW_DATE = new Date('2002-12-07T20:45:00+09:00');
  const drawDate = new Date(FIRST_DRAW_DATE.getTime() + (seed - 1) * 7 * 24 * 60 * 60 * 1000);
  const drwNoDate = drawDate.toISOString().split('T')[0];

  // Generate realistic prizes
  const firstPrzwnerCo = Math.floor(lcg() * 12) + 5; // 5 to 16 winners
  const totalPrize = Math.floor(lcg() * 15000000000) + 10000000000; // 10B to 25B KRW
  const firstWinamnt = Math.floor(totalPrize / firstPrzwnerCo);

  return {
    returnValue: "success",
    drwNo: seed,
    drwNoDate,
    drwtNo1: winningNumbers[0],
    drwtNo2: winningNumbers[1],
    drwtNo3: winningNumbers[2],
    drwtNo4: winningNumbers[3],
    drwtNo5: winningNumbers[4],
    drwtNo6: winningNumbers[5],
    bnusNo: bnusNo,
    firstPrzwnerCo,
    firstWinamnt,
    isSimulated: true // Flag to show it's simulated in UI
  };
}

// API: Proxy to get winning numbers from dhlottery.co.kr
app.get('/api/lotto', async (req, res) => {
  const drawNo = req.query.draw;
  if (!drawNo) {
    return res.status(400).json({ error: 'Draw number (draw) is required.' });
  }

  const latestDraw = getLatestDrawNumber();
  if (parseInt(drawNo) > latestDraw) {
    return res.status(404).json({ error: '아직 추첨하지 않은 미래의 회차입니다.' });
  }

  // Set a 3.5-second timeout for the external fetch to prevent hanging
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const url = `https://www.dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=${drawNo}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`DHLottery API response status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.returnValue === 'fail') {
      return res.status(404).json({ error: 'Draw number not found.' });
    }

    res.json({ ...data, isSimulated: false });
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn(`DHLottery fetch failed (or timed out/blocked). Falling back to deterministic simulation for draw ${drawNo}. Error:`, error.message);
    
    // Fall back to deterministic mock data so that the app ALWAYS works seamlessly
    const simulatedData = generateDeterministicLotto(drawNo);
    res.json(simulatedData);
  }
});

// Fallback to serving index.html for SPAs
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
