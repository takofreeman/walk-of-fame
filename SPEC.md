# Walk of Fame/Shame - Product Specification

## Overview
- **Product Name:** Walk of Fame/Shame
- **Type:** Web Application (Stock Prediction Tracker)
- **Core Functionality:** Track predictions on stock charts, visualize accuracy over time
- **Target Users:** Traders, investors, anyone who wants to track their prediction accuracy

## Value Proposition
Everyone makes predictions about stocks. Few track how accurate they are. This tool lets you document predictions at any point on a chart, then visualize your accuracy over time - earning your place on the Walk of Fame (accurate) or Walk of Shame (not so accurate).

## Core Features

### 1. Chart Prediction Interface
- Search any stock symbol
- Interactive candlestick chart
- Click any bar to add a prediction
- Record: prediction type, price target, date, notes

### 2. Prediction Types
- **Price Target** - "Stock will hit $X by date Y"
- **Direction** - "Stock will go up/down"
- **Pattern** - "Stock will form X pattern"
- **Event** - "Stock will react to earnings/news"

### 3. Walk of Fame/Shame Display
- Aggregate all predictions across all stocks
- Calculate accuracy percentage
- Display as timeline or leaderboard
- "Fame" = >70% accuracy
- "Shame" = <30% accuracy

### 4. Multi-User Tracking
- Add predictions from other traders you follow
- Track their accuracy over time
- Compare your accuracy vs others
- "Influencer排行榜"

### 5. Timeline View
- Predictions plotted on chart over time
- Green = correct, Red = incorrect
- Shows evolution of predictions

## User Flow

1. **Search** → Enter ticker (e.g., TSLA)
2. **View Chart** → See interactive candlestick chart
3. **Add Prediction** → Click bar, enter prediction details
4. **Track** → Predictions stored and tracked
5. **Review** → See accuracy on Walk of Fame/Shame
6. **Compare** → Add others' predictions

## UI/UX

### Design
- Dark theme (trader preference)
- Chart-centric interface
- Clear accuracy indicators (green/red)
- Celebratory design for "Fame", cautionary for "Shame"

### Layout
```
┌─────────────────────────────────────────────────────────┐
│ [Logo]  Walk of Fame/Shame    [Search: ____] [Login]   │
├─────────────────────────────────────────────────────────┤
│  Ticker: TSLA  [Price: $245]  [+ Add Prediction]       │
├─────────────────────────────────────────────────────────┤
│                                                          │
│              📈 Candlestick Chart                        │
│                    with predictions                       │
│                    marked on bars                         │
│                                                          │
├─────────────────────────────────────────────────────────┤
│  Your Predictions (12)  |  Walk of Fame (8 correct)    │
│  ─────────────────────  |  ─────────────────────────     │
│  • AAPL: Up to $200    |  #1 You: 85% (17/20)        │
│  • NVDA: Down to $800  |  #2 Warren B: 72%           │
│  • MSFT: Earnings play |  #3 Cathie W: 68%            │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## Technical Stack
- Frontend: React + TypeScript + Tailwind + Recharts
- Charts: Lightweight Charts (TradingView) or Recharts
- Data: Yahoo Finance for prices
- Storage: LocalStorage (free) or user accounts (future)

## Tiers

### Free
- Track own predictions
- Basic charts
- Limited history

### Pro ($9.99/mo)
- Unlimited predictions
- Add other traders
- Advanced analytics
- Export data

### Enterprise
- Team tracking
- API access
- White-label

## MVP (Phase 1)
1. Stock search with chart
2. Click to add prediction
3. Track prediction outcomes
4. Basic accuracy display
5. Local storage (no auth)

## Future Features
- Social features (share predictions)
- Comparison charts
- Time-weighted accuracy
- Sector-based analysis
- Integration with trading platforms
