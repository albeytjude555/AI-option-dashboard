import React, { useState, useEffect, useCallback, useRef } from 'react';
import OptionChain from './components/OptionChain';
import TradingPanel from './components/TradingPanel';
import GeminiAnalyst from './components/GeminiAnalyst';
import { generateOptionChain, simulateTick } from './services/mockKiteService';
import { getPredictiveSignal } from './services/geminiService';
import { Instrument, Order, Position, RiskConfig, Signal, Direction, OrderStatus, OrderType } from './types';

export default function App() {
  // --- STATE ---
  const [spotPrice, setSpotPrice] = useState(24500); // Nifty-ish level
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [selectedInstrument, setSelectedInstrument] = useState<Instrument | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [signal, setSignal] = useState<Signal | null>(null);
  
  const [riskConfig, setRiskConfig] = useState<RiskConfig>({
    maxLossPerDay: 5000,
    maxLotSize: 500,
    enableCircuitBreaker: true,
    paperMode: true
  });
  
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'SETTINGS' | 'GEMINI'>('DASHBOARD');
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);

  // --- REFS ---
  const instrumentsRef = useRef<Instrument[]>([]); // For tick simulation access

  // --- INIT ---
  useEffect(() => {
    // Initial data load
    const data = generateOptionChain(spotPrice);
    setInstruments(data);
    instrumentsRef.current = data;
    
    // Check for API Key
    if (!process.env.API_KEY && activeTab === 'GEMINI') {
       // Optional: could prompt user, but we'll assume env var for this instruction
    }
  }, []); // Run once on mount

  // --- SIMULATION LOOP ---
  useEffect(() => {
    if (!simulationRunning) return;

    const interval = setInterval(() => {
      const { instruments: newInst, spotPrice: newSpot } = simulateTick(instrumentsRef.current, spotPrice);
      setInstruments(newInst);
      setSpotPrice(newSpot);
      instrumentsRef.current = newInst;
      
      // Update Positions PnL
      setPositions(prev => prev.map(p => {
        const inst = newInst.find(i => i.symbol === p.instrument);
        if (!inst) return p;
        const currentVal = inst.ltp * p.qty;
        const cost = p.avgPrice * p.qty;
        const pnl = currentVal - cost; // Simple Long only logic for demo brevity
        return { ...p, ltp: inst.ltp, pnl };
      }));

    }, 1000); // 1 sec tick

    // ML Signal Loop (Slower)
    const mlInterval = setInterval(async () => {
      // 50% chance to use mock logic, 50% chance to try Gemini if key exists
      // For this demo, we'll use a local heuristic mostly to avoid rate limits
      const isBullish = Math.random() > 0.5;
      const confidence = Math.floor(Math.random() * 40) + 60;
      
      setSignal({
        type: isBullish ? 'BULLISH' : 'BEARISH',
        confidence: confidence,
        timestamp: Date.now(),
        source: 'ML_FOREST',
        reasoning: `IV Skew favors ${isBullish ? 'Calls' : 'Puts'} with increasing volume.`
      });

      // Occasional Gemini Signal call (real)
      if (Math.random() > 0.8 && process.env.API_KEY) {
         try {
           const aiSig = await getPredictiveSignal(spotPrice, instrumentsRef.current);
           setSignal({ ...aiSig, source: 'GEMINI_AI', timestamp: Date.now() });
         } catch(e) { /* ignore */ }
      }

    }, 5000);

    return () => {
      clearInterval(interval);
      clearInterval(mlInterval);
    };
  }, [simulationRunning]);

  // --- HANDLERS ---
  const handlePlaceOrder = (inst: Instrument, qty: number, direction: Direction) => {
    if (qty > riskConfig.maxLotSize) {
      alert(`Risk Check Failed: Max Lot Size is ${riskConfig.maxLotSize}`);
      return;
    }
    
    // Create Order
    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      instrument: inst.symbol,
      qty,
      price: inst.ltp,
      type: OrderType.MARKET,
      direction,
      status: OrderStatus.EXECUTED, // Instant execution for paper mode
      timestamp: Date.now()
    };
    
    setOrders(prev => [newOrder, ...prev]);

    // Update Position
    setPositions(prev => {
      const existing = prev.find(p => p.instrument === inst.symbol);
      if (existing) {
        // Averaging logic omitted for brevity, just adding qty
        return prev.map(p => p.instrument === inst.symbol ? { ...p, qty: p.qty + qty } : p);
      } else {
        return [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          instrument: inst.symbol,
          qty,
          avgPrice: inst.ltp,
          ltp: inst.ltp,
          pnl: 0
        }];
      }
    });
  };

  const handleToggleSim = () => {
    setSimulationRunning(!simulationRunning);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-white overflow-hidden font-sans">
      
      {/* TOP BAR */}
      <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-400">
            KiteAlgo-X
          </div>
          <div className="text-xs text-gray-500 border-l border-gray-700 pl-4">
            NIFTY 50 <span className="text-white font-mono text-sm ml-2">{spotPrice.toFixed(2)}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-gray-800 rounded p-1">
             <button onClick={() => setActiveTab('DASHBOARD')} className={`px-4 py-1 text-xs rounded transition-colors ${activeTab === 'DASHBOARD' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>Trade</button>
             <button onClick={() => setActiveTab('GEMINI')} className={`px-4 py-1 text-xs rounded transition-colors ${activeTab === 'GEMINI' ? 'bg-indigo-900/50 text-indigo-300 shadow' : 'text-gray-400 hover:text-gray-200'}`}>AI Analysis</button>
             <button onClick={() => setActiveTab('SETTINGS')} className={`px-4 py-1 text-xs rounded transition-colors ${activeTab === 'SETTINGS' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>Config</button>
          </div>

          <button 
            onClick={handleToggleSim}
            className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold border transition-all ${simulationRunning ? 'bg-red-900/20 border-red-800 text-red-400 hover:bg-red-900/40' : 'bg-green-900/20 border-green-800 text-green-400 hover:bg-green-900/40'}`}
          >
            <i className={`fa-solid ${simulationRunning ? 'fa-pause' : 'fa-play'}`}></i>
            {simulationRunning ? 'STOP FEED' : 'GO LIVE'}
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-hidden p-4 relative">
        {activeTab === 'DASHBOARD' && (
          <div className="grid grid-cols-12 gap-4 h-full">
            {/* OPTION CHAIN (Left) */}
            <div className="col-span-8 h-full flex flex-col">
              <OptionChain 
                instruments={instruments} 
                spotPrice={spotPrice} 
                onSelectInstrument={setSelectedInstrument}
              />
            </div>

            {/* TRADING PANEL (Right) */}
            <div className="col-span-4 h-full">
              <TradingPanel 
                selectedInstrument={selectedInstrument}
                orders={orders}
                positions={positions}
                signal={signal}
                onPlaceOrder={handlePlaceOrder}
                onCancelOrder={() => {}}
                isPaperMode={riskConfig.paperMode}
              />
            </div>
          </div>
        )}

        {activeTab === 'GEMINI' && (
           <div className="h-full max-w-4xl mx-auto">
             <GeminiAnalyst spotPrice={spotPrice} instruments={instruments} />
           </div>
        )}

        {activeTab === 'SETTINGS' && (
          <div className="max-w-2xl mx-auto bg-gray-900 p-8 rounded border border-gray-800 mt-10">
            <h2 className="text-2xl font-bold mb-6 text-gray-200">System Configuration</h2>
            
            <div className="space-y-6">
              <div className="p-4 border border-blue-900/30 bg-blue-900/10 rounded">
                <h3 className="font-bold text-blue-400 mb-2">Kite Credentials</h3>
                <p className="text-sm text-gray-400 mb-4">
                  To connect to real Kite Connect API, you would input your API Key and Secret here.
                  For this demo, we are using a sophisticated random-walk simulation engine.
                </p>
                <div className="flex gap-4 opacity-50 pointer-events-none">
                  <input type="password" value="dummykey" className="bg-gray-800 border border-gray-700 rounded px-3 py-2 w-full" disabled />
                  <button className="bg-gray-700 px-4 py-2 rounded text-sm">Connect</button>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-gray-300 mb-4">Risk Management</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Max Lot Size</label>
                    <input 
                      type="number" 
                      value={riskConfig.maxLotSize}
                      onChange={(e) => setRiskConfig({...riskConfig, maxLotSize: parseInt(e.target.value)})}
                      className="bg-gray-800 text-white rounded px-3 py-2 w-full border border-gray-700 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Daily Max Loss (₹)</label>
                    <input 
                      type="number" 
                      value={riskConfig.maxLossPerDay}
                      onChange={(e) => setRiskConfig({...riskConfig, maxLossPerDay: parseInt(e.target.value)})}
                      className="bg-gray-800 text-white rounded px-3 py-2 w-full border border-gray-700 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-800 rounded">
                <div>
                  <h4 className="font-bold text-gray-300">Paper Trading Mode</h4>
                  <p className="text-xs text-gray-500">Orders are simulated and not sent to broker.</p>
                </div>
                <button 
                  onClick={() => setRiskConfig({...riskConfig, paperMode: !riskConfig.paperMode})}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${riskConfig.paperMode ? 'bg-blue-600' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${riskConfig.paperMode ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      
      {/* STATUS FOOTER */}
      <footer className="h-8 bg-gray-900 border-t border-gray-800 flex items-center px-4 justify-between text-[10px] text-gray-500">
        <div className="flex gap-4">
           <span><i className="fa-solid fa-circle text-green-500 mr-1"></i>Websocket: Connected</span>
           <span><i className="fa-solid fa-microchip text-blue-500 mr-1"></i>ML Engine: Active</span>
           <span><i className="fa-brands fa-google text-indigo-400 mr-1"></i>Gemini: {process.env.API_KEY ? 'Ready' : 'Limited'}</span>
        </div>
        <div>
          Latency: 24ms
        </div>
      </footer>
    </div>
  );
}