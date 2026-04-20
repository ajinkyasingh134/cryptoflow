# 📈 CryptoFlow — Real-time Crypto Market Dashboard

> A real-time cryptocurrency market dashboard built with **pure HTML, CSS & JavaScript** — no frameworks, no build tools, no API keys required.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 🔴 Live Preview

> Open `index.html` in any browser — works instantly, no server needed!

---

## ✨ Features

| Feature | Description |
|---|---|
| 📊 **Live Market Data** | Top 50 coins by market cap from CoinGecko API, auto-refreshes every 60 seconds |
| 📈 **Sparkline Charts** | 7-day mini price charts drawn on HTML5 Canvas for every coin |
| 🔍 **Search** | Instantly filter coins by name or ticker symbol |
| 🚀 **Filter Tabs** | Switch between All, Gainers (↑), Losers (↓), and your Watchlist |
| ↕️ **Sorting** | Sort by Market Cap, Price, 24h Change, Volume, or Name |
| ⭐ **Watchlist** | Star your favorite coins — saved to localStorage forever |
| 💥 **Price Flash** | Prices flash green/red when they update to show direction |
| 🔢 **Global Stats** | Live total market cap, 24h volume, BTC dominance, active coins |
| ⏱️ **Refresh Timer** | Animated ring countdown showing seconds until next refresh |
| 🔍 **Detail Modal** | Click any coin for full stats (ATH, supply, high/low) |
| ⌨️ **Keyboard Shortcuts** | Ctrl+K to search, Escape to close modal |
| 📱 **Responsive** | Works on desktop, tablet, and mobile |
| 🌙 **Dark Theme** | Sleek dark UI with smooth animations |

---

## 🚀 Quick Start

### Option 1: Open Directly (Easiest)
```bash
# Just open in your browser
open index.html   # macOS
start index.html  # Windows
xdg-open index.html  # Linux
```

### Option 2: Local Server (Recommended for CORS)
```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx serve .

# Using VS Code
# Install the "Live Server" extension → right-click index.html → "Open with Live Server"
```
Then visit `http://localhost:8000`

---

## 📁 Project Structure

```
cryptoflow/
├── index.html    ← Page structure (header, grid, modal)
├── style.css     ← All styles (dark theme, animations, responsive)
├── app.js        ← API calls, rendering, sparklines, events
└── README.md
```

No `node_modules`, no `package.json`, no build step. Just 3 files.

---

## 🔌 API Used

**CoinGecko Public API** — 100% free, no API key required.

| Endpoint | Purpose |
|---|---|
| `/coins/markets` | Live prices, market caps, sparkline data for top 50 coins |
| `/global` | Total market cap, BTC dominance, active coin count |

**Rate limit**: ~30 requests/minute on the free tier. The app refreshes every 60 seconds, well within limits.

---

## 🛠️ How It Works

```
App starts
    │
    ├─ fetch /global ──────────────────────► Render market stats bar
    └─ fetch /coins/markets?sparkline=true ─► Render 50 coin cards
                                               │
                                               ├─ Draw sparklines (Canvas API)
                                               ├─ Apply search/filter/sort
                                               └─ Flash prices that changed
                                    ↑
                          [Wait 60 seconds]
                                    │
                          Refresh timer counts down
                          Fetch again on complete
```

### Key technical highlights:
- **Canvas API** — Custom sparkline drawing with gradient fills and end-dot markers
- **Fetch API** — Promise-based API calls with error handling
- **LocalStorage** — Watchlist persistence across sessions
- **requestAnimationFrame** — Smooth timer ring animation
- **CSS Custom Properties** — Consistent theming across all components
- **Event Delegation** — Efficient event handling for dynamic card grid
- **BOM APIs** — `Page Visibility API` to pause/resume on tab switch

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` (or `Cmd + K`) | Focus search bar |
| `Escape` | Close modal |

---

## 📸 Sections Explained

### Header Bar
- Brand logo on the left
- 4 live market stats in the center (updates on refresh)
- Animated countdown ring on the right

### Controls Bar
- Search input (real-time filtering as you type)
- Filter tabs: All / Gainers / Losers / ⭐ Watchlist
- Sort dropdown (8 sort options)

### Coin Cards Grid
- Auto-responsive grid (1–4 columns based on screen width)
- Each card: icon, name, symbol, rank, price, 24h change, 7-day sparkline, market cap, volume
- Star button to add/remove from watchlist
- Click to open detail modal
- Price flashes green ▲ or red ▼ when updated

### Detail Modal
- Large sparkline chart
- 6 key statistics: Market Cap, 24h Volume, Circulating Supply, ATH, 24h High, 24h Low
- Watchlist toggle
- Click backdrop or press Escape to close

---

## 🌐 Deployment (Make it Live)

### GitHub Pages (Free)
```bash
git init
git add .
git commit -m "Initial commit: CryptoFlow Dashboard"
git remote add origin https://github.com/YOUR_USERNAME/cryptoflow.git
git push -u origin main

# Then go to Settings → Pages → Deploy from branch → main
# Your live URL: https://YOUR_USERNAME.github.io/cryptoflow
```

### Netlify (Free, Drag & Drop)
1. Go to [netlify.com](https://netlify.com)
2. Drag the `cryptoflow/` folder onto the deploy area
3. Get a live URL instantly!

### Vercel (Free)
```bash
npx vercel
```

---

## 🗺️ Roadmap / Future Enhancements

- [ ] **Portfolio Tracker** — Enter coin amounts, see total value in real time
- [ ] **Price Alerts** — Set notifications for target prices (using Browser Notifications API)
- [ ] **Currency Switcher** — Toggle between USD, EUR, INR, GBP
- [ ] **Multiple Pages** — Page 2, 3 for coins ranked 51–100+
- [ ] **News Feed** — Latest crypto news from a public RSS feed
- [ ] **Historical Charts** — Full OHLC candle chart on coin click
- [ ] **Dark/Light Toggle** — Optional light mode

---

## 🤝 Contributing

PRs are welcome! Please:
1. Fork the repo
2. Create a feature branch
3. Keep it plain HTML/CSS/JS (no build tools)

---

## 📄 License

MIT — do whatever you want with this.

---

> Built with ❤️ using zero dependencies. Just the web platform.
