import { GoogleGenAI } from "@google/genai";
import { Instrument } from "../types";

// Safety check for API key availability without user prompting in code
const API_KEY = process.env.API_KEY || '';

// We only initialize if key exists, otherwise we return mock errors or handle gracefully in UI
const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

export const analyzeMarket = async (spotPrice: number, instruments: Instrument[]): Promise<string> => {
  if (!ai) {
    throw new Error("Gemini API Key not configured.");
  }

  // Summarize data to save tokens and provide focused context
  const atmStrike = Math.floor(spotPrice / 100) * 100;
  const relevantStrikes = instruments.filter(i => Math.abs(i.strike - atmStrike) <= 200);
  
  const marketContext = {
    spotPrice,
    atmStrike,
    chainSnippet: relevantStrikes.map(i => ({
      symbol: i.symbol,
      price: i.ltp,
      iv: i.iv,
      delta: i.delta,
      oi: i.oi
    }))
  };

  const prompt = `
    Act as a senior quantitative options trader. Analyze this NIFTY option chain data.
    Spot Price: ${marketContext.spotPrice}.
    
    Data: ${JSON.stringify(marketContext.chainSnippet)}

    1. Calculate the Put-Call Ratio (PCR) roughly based on the provided OI.
    2. Identify if there is any IV skew (Calls vs Puts IV).
    3. Provide a trading signal: BULLISH, BEARISH, or NEUTRAL.
    4. Suggest a strategy (e.g., Short Straddle, Long Call, Iron Condor) based on IV and momentum.
    
    Keep response concise, under 150 words. Format with Markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return "Error generating analysis. Please check API connectivity.";
  }
};

export const getPredictiveSignal = async (spotPrice: number, instruments: Instrument[]): Promise<{ signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL', confidence: number, reasoning: string }> => {
   if (!ai) {
    // Fallback if no API key for demo purposes
    return { signal: 'NEUTRAL', confidence: 0, reasoning: "API Key Missing" };
  }

  const atmStrike = Math.floor(spotPrice / 100) * 100;
  const relevantStrikes = instruments.filter(i => Math.abs(i.strike - atmStrike) <= 100); // Tighter context

  const prompt = `
    You are an algorithmic trading engine. Based on the option chain skew and price action:
    Spot: ${spotPrice}.
    Data: ${JSON.stringify(relevantStrikes.map(i => ({ t: i.type, p: i.ltp, d: i.delta, iv: i.iv })))}
    
    Return a valid JSON object ONLY:
    { "signal": "BULLISH" | "BEARISH" | "NEUTRAL", "confidence": number (0-100), "reasoning": "short string" }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    
    const text = response.text;
    if(!text) throw new Error("Empty response");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Signal Gen Failed:", error);
    return { signal: 'NEUTRAL', confidence: 50, reasoning: "Error in inference" };
  }
};