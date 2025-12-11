import React, { useState } from 'react';
import { Instrument } from '../types';
import { analyzeMarket } from '../services/geminiService';

interface GeminiAnalystProps {
  spotPrice: number;
  instruments: Instrument[];
}

const GeminiAnalyst: React.FC<GeminiAnalystProps> = ({ spotPrice, instruments }) => {
  const [analysis, setAnalysis] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    const result = await analyzeMarket(spotPrice, instruments);
    setAnalysis(result);
    setLoading(false);
  };

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
          <i className="fa-solid fa-brain mr-2"></i>Gemini Market Analyst
        </h2>
        <button 
          onClick={handleAnalyze}
          disabled={loading}
          className={`px-3 py-1 text-xs font-bold rounded flex items-center gap-2 ${loading ? 'bg-gray-600 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg'}`}
        >
          {loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
          GENERATE INSIGHTS
        </button>
      </div>

      <div className="flex-1 bg-gray-900 rounded p-4 overflow-y-auto text-sm leading-relaxed text-gray-300 font-mono border border-gray-700 shadow-inner">
        {analysis ? (
          <div dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>') }} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-600 opacity-50">
            <i className="fa-brands fa-google text-4xl mb-3"></i>
            <p className="text-center">Click "Generate Insights" to let Gemini 2.5 Flash<br/>analyze the option chain skew and PCR.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GeminiAnalyst;