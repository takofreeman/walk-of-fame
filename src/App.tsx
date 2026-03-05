import { useState, useEffect, useMemo } from 'react';
import { Search, TrendingUp, TrendingDown, Plus, Trophy, Skull, Calendar, Target, Users, X, Check, XCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

// Types
interface Prediction {
  id: string;
  symbol: string;
  date: string;
  priceAtPrediction: number;
  predictedDirection: 'up' | 'down' | 'target';
  targetPrice?: number;
  targetDate?: string;
  notes: string;
  outcome?: 'correct' | 'incorrect' | 'pending';
  actualPrice?: number;
}

interface ChartData {
  date: string;
  price: number;
  prediction?: Prediction;
}

// Local storage helpers
const STORAGE_KEY = 'walk_of_fame_predictions';

function loadPredictions(): Prediction[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function savePredictions(predictions: Prediction[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(predictions));
}

// Yahoo Finance fetch
async function fetchChartData(symbol: string, days: number = 365) {
  const end = Math.floor(Date.now() / 1000);
  const start = end - days * 24 * 60 * 60;
  
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?period1=${start}&period2=${end}&interval=1d`;
  
  const response = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  
  const data = response.data.chart.result[0];
  const timestamps = data.timestamp as number[];
  const quote = data.indicators?.quote?.[0];
  
  return timestamps.map((t, i) => ({
    date: new Date(t * 1000).toISOString().split('T')[0],
    price: quote?.close?.[i] || 0,
    volume: quote?.volume?.[i] || 0,
  })).filter(d => d.price > 0);
}

async function fetchQuote(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d`;
  const response = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const data = response.data.chart.result[0];
  const meta = data.meta;
  return {
    symbol: meta.symbol,
    price: meta.regularMarketPrice,
    change: meta.regularMarketChange,
    changePercent: meta.regularMarketChangePercent
  };
}

// Main App
function App() {
  const [symbol, setSymbol] = useState('TSLA');
  const [searchInput, setSearchInput] = useState('TSLA');
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [quote, setQuote] = useState<{ symbol: string; price: number; change: number; changePercent: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [view, setView] = useState<'chart' | 'rankings'>('chart');
  
  // Predictions
  const [predictions, setPredictions] = useState<Prediction[]>(loadPredictions);
  
  // New prediction form
  const [newPrediction, setNewPrediction] = useState({
    direction: 'up' as 'up' | 'down' | 'target',
    targetPrice: '',
    targetDate: '',
    notes: ''
  });

  // Load data
  useEffect(() => {
    loadData();
  }, [symbol]);

  useEffect(() => {
    savePredictions(predictions);
  }, [predictions]);

  async function loadData() {
    setLoading(true);
    try {
      const [chart, q] = await Promise.all([
        fetchChartData(symbol),
        fetchQuote(symbol)
      ]);
      setChartData(chart);
      setQuote(q);
    } catch (e) {
      console.error('Error loading data:', e);
    }
    setLoading(false);
  }

  // Add prediction
  function addPrediction() {
    if (!selectedDate || !quote) return;
    
    const priceAtPrediction = chartData.find(d => d.date === selectedDate)?.price || quote.price;
    
    const prediction: Prediction = {
      id: Date.now().toString(),
      symbol,
      date: selectedDate,
      priceAtPrediction,
      predictedDirection: newPrediction.direction,
      targetPrice: newPrediction.targetPrice ? parseFloat(newPrediction.targetPrice) : undefined,
      targetDate: newPrediction.targetDate || undefined,
      notes: newPrediction.notes,
      outcome: 'pending'
    };
    
    setPredictions([...predictions, prediction]);
    setShowAddModal(false);
    setNewPrediction({ direction: 'up', targetPrice: '', targetDate: '', notes: '' });
  }

  // Check outcomes
  function checkOutcomes() {
    if (!chartData.length) return;
    
    const latestPrice = chartData[chartData.length - 1].price;
    
    setPredictions(predictions.map(p => {
      if (p.outcome !== 'pending') return p;
      
      const actual = latestPrice;
      let isCorrect = false;
      
      if (p.predictedDirection === 'up') {
        isCorrect = actual > p.priceAtPrediction;
      } else if (p.predictedDirection === 'down') {
        isCorrect = actual < p.priceAtPrediction;
      } else if (p.predictedDirection === 'target' && p.targetPrice) {
        // Check if target was hit
        isCorrect = actual >= p.targetPrice * 0.95 && actual <= p.targetPrice * 1.05;
      }
      
      return { ...p, outcome: isCorrect ? 'correct' : 'incorrect', actualPrice: actual };
    }));
  }

  // Stats
  const stats = useMemo(() => {
    const userPreds = predictions.filter(p => p.symbol === symbol);
    const total = userPreds.length;
    const correct = userPreds.filter(p => p.outcome === 'correct').length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    
    return { total, correct, accuracy };
  }, [predictions, symbol]);

  // Rankings
  const rankings = useMemo(() => {
    const allPreds = predictions;
    const userStats = { name: 'You', correct: 0, total: 0 };
    
    allPreds.forEach(p => {
      if (p.outcome === 'correct') userStats.correct++;
      if (p.outcome !== 'pending') userStats.total++;
    });
    
    const accuracy = userStats.total > 0 ? Math.round((userStats.correct / userStats.total) * 100) : 0;
    
    return [{ ...userStats, accuracy }].sort((a, b) => b.accuracy - a.accuracy);
  }, [predictions]);

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Walk of Fame/Shame</h1>
              <p className="text-xs text-slate-400">Track your predictions</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex bg-slate-700 rounded-lg p-1">
              <button onClick={() => setView('chart')} className={`px-4 py-2 rounded-lg text-sm ${view === 'chart' ? 'bg-blue-500' : ''}`}>Chart</button>
              <button onClick={() => setView('rankings')} className={`px-4 py-2 rounded-lg text-sm ${view === 'rankings' ? 'bg-blue-500' : ''}`}>Rankings</button>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && setSymbol(searchInput)}
                placeholder="Symbol..."
                className="bg-slate-700 border border-slate-600 rounded-lg pl-10 pr-4 py-2 w-32 text-white"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {view === 'chart' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart Section */}
            <div className="lg:col-span-2 space-y-4">
              {/* Quote Header */}
              {quote && (
                <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">{quote.symbol}</h2>
                      <p className="text-slate-400">Click a bar to add prediction</p>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-bold">${quote.price.toFixed(2)}</span>
                      <p className={quote.change >= 0 ? 'text-green-400' : 'text-red-400'}>
                        {quote.change >= 0 ? '+' : ''}{quote.change.toFixed(2)} ({quote.changePercent?.toFixed(2)}%)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Chart */}
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                {loading ? (
                  <div className="h-96 flex items-center justify-center">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={400}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                      <YAxis domain={['auto', 'auto']} stroke="#64748b" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                        labelStyle={{ color: '#94a3b8' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="price" 
                        stroke="#3b82f6" 
                        fill="url(#priceGradient)" 
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
                
                {/* Date Selection */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {chartData.slice(-30).map((d) => {
                    const hasPrediction = predictions.some(p => p.symbol === symbol && p.date === d.date);
                    return (
                      <button
                        key={d.date}
                        onClick={() => { setSelectedDate(d.date); setShowAddModal(true); }}
                        className={`px-3 py-1 rounded text-xs ${hasPrediction ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500' : 'bg-slate-700 hover:bg-slate-600'}`}
                      >
                        {d.date.slice(5)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Stats Card */}
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <h3 className="font-semibold mb-3">Your Stats ({symbol})</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">{stats.total}</div>
                    <div className="text-xs text-slate-400">Predictions</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-400">{stats.correct}</div>
                    <div className="text-xs text-slate-400">Correct</div>
                  </div>
                  <div>
                    <div className={`text-2xl font-bold ${stats.accuracy >= 70 ? 'text-yellow-400' : stats.accuracy < 30 ? 'text-red-400' : 'text-slate-400'}`}>
                      {stats.accuracy}%
                    </div>
                    <div className="text-xs text-slate-400">Accuracy</div>
                  </div>
                </div>
                <button onClick={checkOutcomes} className="mt-4 w-full bg-blue-500 hover:bg-blue-600 py-2 rounded-lg text-sm">
                  Check Outcomes
                </button>
              </div>

              {/* Recent Predictions */}
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <h3 className="font-semibold mb-3">Recent Predictions</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {predictions.filter(p => p.symbol === symbol).slice(-10).reverse().map(p => (
                    <div key={p.id} className="bg-slate-700/50 rounded-lg p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">{p.date}</span>
                        {p.outcome === 'correct' && <Check className="w-4 h-4 text-green-400" />}
                        {p.outcome === 'incorrect' && <XCircle className="w-4 h-4 text-red-400" />}
                        {p.outcome === 'pending' && <Target className="w-4 h-4 text-yellow-400" />}
                      </div>
                      <div className="mt-1">
                        {p.predictedDirection === 'up' && <span className="text-green-400">↑ Up from ${p.priceAtPrediction.toFixed(2)}</span>}
                        {p.predictedDirection === 'down' && <span className="text-red-400">↓ Down from ${p.priceAtPrediction.toFixed(2)}</span>}
                        {p.predictedDirection === 'target' && <span className="text-blue-400">→ Target: ${p.targetPrice}</span>}
                      </div>
                      {p.notes && <div className="text-slate-500 text-xs mt-1">{p.notes}</div>}
                    </div>
                  ))}
                  {predictions.filter(p => p.symbol === symbol).length === 0 && (
                    <p className="text-slate-500 text-sm">No predictions yet. Click a date on the chart to add one.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Rankings View */
          <div className="max-w-2xl mx-auto">
            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
              <div className="p-6 border-b border-slate-700">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Trophy className="w-8 h-8 text-yellow-400" />
                  Walk of Fame Rankings
                </h2>
              </div>
              
              <div className="divide-y divide-slate-700">
                {rankings.map((r, i) => (
                  <div key={i} className="p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                        i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-slate-400' : i === 2 ? 'bg-orange-700' : 'bg-slate-700'
                      }`}>
                        {i + 1}
                      </div>
                      <div>
                        <div className="font-bold text-lg">{r.name}</div>
                        <div className="text-slate-400 text-sm">{r.total} predictions</div>
                      </div>
                    </div>
                    <div className={`text-3xl font-bold ${
                      r.accuracy >= 70 ? 'text-green-400' : r.accuracy < 30 ? 'text-red-400' : 'text-slate-400'
                    }`}>
                      {r.accuracy}%
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="p-6 bg-slate-700/30">
                <div className="flex items-center justify-center gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-2"><Trophy className="w-4 h-4 text-yellow-400" /> 70%+ = Walk of Fame</span>
                  <span className="flex items-center gap-2"><Skull className="w-4 h-4 text-red-400" /> &lt;30% = Walk of Shame</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Prediction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Add Prediction</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">Date: {selectedDate}</label>
                <label className="block text-sm text-slate-400 mb-2">Price: ${chartData.find(d => d.date === selectedDate)?.price.toFixed(2) || quote?.price.toFixed(2)}</label>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-2">Prediction</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setNewPrediction({ ...newPrediction, direction: 'up' })}
                    className={`py-2 rounded-lg flex items-center justify-center gap-2 ${newPrediction.direction === 'up' ? 'bg-green-500/20 text-green-400 border border-green-500' : 'bg-slate-700'}`}
                  >
                    <TrendingUp className="w-4 h-4" /> Up
                  </button>
                  <button
                    onClick={() => setNewPrediction({ ...newPrediction, direction: 'down' })}
                    className={`py-2 rounded-lg flex items-center justify-center gap-2 ${newPrediction.direction === 'down' ? 'bg-red-500/20 text-red-400 border border-red-500' : 'bg-slate-700'}`}
                  >
                    <TrendingDown className="w-4 h-4" /> Down
                  </button>
                  <button
                    onClick={() => setNewPrediction({ ...newPrediction, direction: 'target' })}
                    className={`py-2 rounded-lg flex items-center justify-center gap-2 ${newPrediction.direction === 'target' ? 'bg-blue-500/20 text-blue-400 border border-blue-500' : 'bg-slate-700'}`}
                  >
                    <Target className="w-4 h-4" /> Target
                  </button>
                </div>
              </div>
              
              {newPrediction.direction === 'target' && (
                <div>
                  <label className="block text-sm text-slate-400 mb-2">Target Price ($)</label>
                  <input
                    type="number"
                    value={newPrediction.targetPrice}
                    onChange={(e) => setNewPrediction({ ...newPrediction, targetPrice: e.target.value })}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2"
                    placeholder="150.00"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm text-slate-400 mb-2">Notes (optional)</label>
                <textarea
                  value={newPrediction.notes}
                  onChange={(e) => setNewPrediction({ ...newPrediction, notes: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 h-20"
                  placeholder="Why do you think this?"
                />
              </div>
              
              <button
                onClick={addPrediction}
                className="w-full bg-blue-500 hover:bg-blue-600 py-3 rounded-lg font-semibold"
              >
                Add Prediction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
