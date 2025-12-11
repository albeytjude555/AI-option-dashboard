import React, { useState } from 'react';
import { Instrument, Order, OrderType, Direction, OrderStatus, Signal, Position } from '../types';

interface TradingPanelProps {
  selectedInstrument: Instrument | null;
  orders: Order[];
  positions: Position[];
  signal: Signal | null;
  onPlaceOrder: (inst: Instrument, qty: number, direction: Direction) => void;
  onCancelOrder: (id: string) => void;
  isPaperMode: boolean;
}

const TradingPanel: React.FC<TradingPanelProps> = ({ 
  selectedInstrument, 
  orders, 
  positions,
  signal,
  onPlaceOrder, 
  onCancelOrder,
  isPaperMode
}) => {
  const [qty, setQty] = useState(50);

  const pnl = positions.reduce((acc, p) => acc + (p.pnl), 0);

  return (
    <div className="h-full flex flex-col gap-4">
      
      {/* P&L & STATUS */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
          <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-1">Total P&L</h3>
          <div className={`text-2xl font-bold font-mono ${pnl >= 0 ? 'text-trade-up' : 'text-trade-down'}`}>
            {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}
          </div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
          <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-1">Mode</h3>
          <div className={`text-lg font-bold ${isPaperMode ? 'text-yellow-400' : 'text-red-500 animate-pulse'}`}>
            {isPaperMode ? 'PAPER TRADING' : 'LIVE EXECUTION'}
          </div>
        </div>
      </div>

      {/* SIGNAL BOX */}
      <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
        <div className="flex justify-between items-center mb-2">
           <h3 className="text-gray-400 text-xs uppercase tracking-wider">Algorithmic Signal</h3>
           <span className="text-[10px] bg-gray-700 px-2 py-0.5 rounded text-gray-300">{signal?.source || 'WAITING'}</span>
        </div>
        {signal ? (
          <div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className={`text-xl font-bold ${
                signal.type === 'BULLISH' ? 'text-trade-up' : 
                signal.type === 'BEARISH' ? 'text-trade-down' : 'text-gray-400'
              }`}>
                {signal.type}
              </span>
              <span className="text-sm text-gray-500">Conf: {signal.confidence}%</span>
            </div>
            <p className="text-xs text-gray-400 italic">"{signal.reasoning}"</p>
          </div>
        ) : (
          <div className="text-gray-500 text-sm animate-pulse">Analyzing market microstructure...</div>
        )}
      </div>

      {/* ORDER ENTRY */}
      <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 flex-1">
        <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-4">Order Entry</h3>
        {selectedInstrument ? (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="font-mono text-lg font-bold text-white">{selectedInstrument.symbol}</span>
              <span className="font-mono text-yellow-400">{selectedInstrument.ltp.toFixed(2)}</span>
            </div>
            
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400 w-16">Qty (Lot)</label>
              <input 
                type="number" 
                value={qty} 
                onChange={(e) => setQty(Number(e.target.value))}
                step={50}
                className="bg-gray-900 border border-gray-600 rounded px-2 py-1 w-full text-white font-mono focus:border-blue-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
              <button 
                onClick={() => onPlaceOrder(selectedInstrument, qty, Direction.BUY)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded transition-colors"
              >
                BUY
              </button>
              <button 
                onClick={() => onPlaceOrder(selectedInstrument, qty, Direction.SELL)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded transition-colors"
              >
                SELL
              </button>
            </div>
            <div className="text-[10px] text-gray-500 text-center mt-2">
              Margin Req: ₹{((selectedInstrument.ltp * qty) * 0.2).toFixed(0)} (Est)
            </div>
          </div>
        ) : (
          <div className="h-32 flex items-center justify-center text-gray-600 text-sm text-center">
            Select an instrument<br/>from the Option Chain
          </div>
        )}
      </div>

      {/* POSITIONS LIST */}
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden flex-1 flex flex-col max-h-64">
        <h3 className="text-gray-400 text-xs uppercase tracking-wider p-3 bg-gray-850 border-b border-gray-700">Open Positions</h3>
        <div className="overflow-y-auto flex-1 p-2 space-y-2">
          {positions.length === 0 && <div className="text-center text-gray-600 text-xs py-4">No open positions</div>}
          {positions.map(pos => (
            <div key={pos.id} className="bg-gray-900 p-2 rounded border border-gray-700 flex justify-between items-center">
              <div>
                <div className="text-xs font-bold text-white">{pos.instrument}</div>
                <div className="text-[10px] text-gray-400">{pos.qty} @ {pos.avgPrice.toFixed(2)}</div>
              </div>
              <div className={`font-mono font-bold text-sm ${pos.pnl >= 0 ? 'text-trade-up' : 'text-trade-down'}`}>
                {pos.pnl.toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default TradingPanel;