import React from 'react';
import { Instrument, InstrumentType } from '../types';

interface OptionChainProps {
  instruments: Instrument[];
  spotPrice: number;
  onSelectInstrument: (inst: Instrument) => void;
}

const OptionChain: React.FC<OptionChainProps> = ({ instruments, spotPrice, onSelectInstrument }) => {
  // Group by strike
  const strikes: number[] = Array.from(new Set(instruments.map(i => i.strike))).sort((a: number, b: number) => a - b);
  
  const getInstrument = (strike: number, type: InstrumentType) => 
    instruments.find(i => i.strike === strike && i.type === type);

  return (
    <div className="overflow-x-auto border border-gray-700 rounded-lg bg-gray-900 shadow-xl">
      <div className="min-w-max">
        <div className="grid grid-cols-11 bg-gray-800 text-xs font-bold text-gray-400 py-2 sticky top-0 z-10 border-b border-gray-700">
          <div className="col-span-5 grid grid-cols-5 text-center">
            <span>OI</span>
            <span>IV</span>
            <span>Delta</span>
            <span>LTP</span>
            <span>Bid/Ask</span>
          </div>
          <div className="col-span-1 text-center text-white bg-gray-700 py-1 rounded">STRIKE</div>
          <div className="col-span-5 grid grid-cols-5 text-center">
            <span>Bid/Ask</span>
            <span>LTP</span>
            <span>Delta</span>
            <span>IV</span>
            <span>OI</span>
          </div>
        </div>

        <div className="text-xs font-mono">
          {strikes.map(strike => {
            const ce = getInstrument(strike, InstrumentType.CE);
            const pe = getInstrument(strike, InstrumentType.PE);
            const isAtm = Math.abs(strike - spotPrice) < 50;

            if (!ce || !pe) return null;

            return (
              <div key={strike} className={`grid grid-cols-11 border-b border-gray-800 hover:bg-gray-800 transition-colors ${isAtm ? 'bg-gray-800/50' : ''}`}>
                
                {/* CALL SIDE */}
                <div 
                  className={`col-span-5 grid grid-cols-5 text-center py-2 cursor-pointer hover:bg-gray-700 ${ce.ltp > ce.delta * 200 ? 'bg-trade-call/5' : ''}`}
                  onClick={() => onSelectInstrument(ce)}
                >
                  <span className="text-gray-500">{ce.oi.toLocaleString()}</span>
                  <span className="text-yellow-500">{ce.iv.toFixed(1)}</span>
                  <span className="text-gray-400">{ce.delta.toFixed(2)}</span>
                  <span className={`${ce.change >= 0 ? 'text-trade-up' : 'text-trade-down'} font-bold`}>
                    {ce.ltp.toFixed(2)}
                  </span>
                  <span className="text-blue-400 font-bold action-btn">BUY</span>
                </div>

                {/* STRIKE */}
                <div className={`col-span-1 text-center py-2 font-bold ${isAtm ? 'text-white bg-blue-900/30' : 'text-gray-300'}`}>
                  {strike}
                </div>

                {/* PUT SIDE */}
                <div 
                  className={`col-span-5 grid grid-cols-5 text-center py-2 cursor-pointer hover:bg-gray-700 ${pe.ltp > Math.abs(pe.delta) * 200 ? 'bg-trade-put/5' : ''}`}
                  onClick={() => onSelectInstrument(pe)}
                >
                  <span className="text-red-400 font-bold action-btn">BUY</span>
                  <span className={`${pe.change >= 0 ? 'text-trade-up' : 'text-trade-down'} font-bold`}>
                    {pe.ltp.toFixed(2)}
                  </span>
                  <span className="text-gray-400">{pe.delta.toFixed(2)}</span>
                  <span className="text-yellow-500">{pe.iv.toFixed(1)}</span>
                  <span className="text-gray-500">{pe.oi.toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default OptionChain;