import { Instrument, InstrumentType } from '../types';

// Helper to generate simulated option chain
export const generateOptionChain = (spotPrice: number): Instrument[] => {
  const strikes = [];
  const startStrike = Math.floor(spotPrice / 100) * 100 - 500;
  const endStrike = Math.floor(spotPrice / 100) * 100 + 500;

  for (let s = startStrike; s <= endStrike; s += 100) {
    // Call simulation
    const distC = (spotPrice - s) / s;
    const priceC = Math.max(0.5, (spotPrice - s) + (Math.random() * 20));
    const ivC = 15 + Math.random() * 5 + (Math.abs(distC) * 10);
    const deltaC = 0.5 + (distC * 2); 

    strikes.push({
      token: s * 10 + 1,
      symbol: `NIFTY24OCT${s}CE`,
      strike: s,
      type: InstrumentType.CE,
      expiry: '24-OCT',
      ltp: parseFloat(priceC.toFixed(2)),
      change: parseFloat((Math.random() * 5 - 2.5).toFixed(2)),
      iv: parseFloat(ivC.toFixed(2)),
      delta: parseFloat(Math.max(0, Math.min(1, deltaC)).toFixed(2)),
      theta: parseFloat((-1 * (Math.random() * 5)).toFixed(2)),
      oi: Math.floor(Math.random() * 100000),
      volume: Math.floor(Math.random() * 500000)
    });

    // Put simulation
    const distP = (s - spotPrice) / s;
    const priceP = Math.max(0.5, (s - spotPrice) + (Math.random() * 20));
    const ivP = 15 + Math.random() * 5 + (Math.abs(distP) * 10);
    const deltaP = -0.5 + (distP * 2);

    strikes.push({
      token: s * 10 + 2,
      symbol: `NIFTY24OCT${s}PE`,
      strike: s,
      type: InstrumentType.PE,
      expiry: '24-OCT',
      ltp: parseFloat(priceP.toFixed(2)),
      change: parseFloat((Math.random() * 5 - 2.5).toFixed(2)),
      iv: parseFloat(ivP.toFixed(2)),
      delta: parseFloat(Math.max(-1, Math.min(0, deltaP)).toFixed(2)),
      theta: parseFloat((-1 * (Math.random() * 5)).toFixed(2)),
      oi: Math.floor(Math.random() * 100000),
      volume: Math.floor(Math.random() * 500000)
    });
  }
  return strikes;
};

// Simulate tick updates
export const simulateTick = (instruments: Instrument[], spotPrice: number): { instruments: Instrument[], spotPrice: number } => {
  // Random walk spot price
  const spotMove = (Math.random() - 0.5) * 2; // +/- 1 movement
  const newSpot = spotPrice + spotMove;

  const newInstruments = instruments.map(inst => {
    // Price moves based on delta approx
    const theoreticalMove = spotMove * inst.delta;
    const noise = (Math.random() - 0.5) * 0.5;
    let newLtp = inst.ltp + theoreticalMove + noise;
    
    if (newLtp < 0.05) newLtp = 0.05;

    return {
      ...inst,
      ltp: parseFloat(newLtp.toFixed(2)),
      iv: parseFloat((inst.iv + (Math.random() - 0.5)).toFixed(2)),
      oi: inst.oi + Math.floor((Math.random() - 0.4) * 100), // Random OI change
      volume: inst.volume + Math.floor(Math.random() * 50)
    };
  });

  return { instruments: newInstruments, spotPrice: parseFloat(newSpot.toFixed(2)) };
};