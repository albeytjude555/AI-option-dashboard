export enum OrderStatus {
  PENDING = 'PENDING',
  EXECUTED = 'EXECUTED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED'
}

export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT'
}

export enum Direction {
  BUY = 'BUY',
  SELL = 'SELL'
}

export enum InstrumentType {
  CE = 'CE',
  PE = 'PE',
  FUT = 'FUT'
}

export interface Instrument {
  token: number;
  symbol: string;
  strike: number;
  type: InstrumentType;
  expiry: string;
  ltp: number;
  change: number;
  iv: number;
  delta: number;
  theta: number;
  oi: number;
  volume: number;
}

export interface Order {
  id: string;
  instrument: string;
  qty: number;
  price: number;
  type: OrderType;
  direction: Direction;
  status: OrderStatus;
  timestamp: number;
}

export interface Position {
  id: string;
  instrument: string;
  qty: number;
  avgPrice: number;
  ltp: number;
  pnl: number;
}

export interface MarketState {
  spotPrice: number;
  instruments: Instrument[];
  timestamp: number;
}

export interface Signal {
  type: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  confidence: number;
  timestamp: number;
  source: 'ML_FOREST' | 'GEMINI_AI';
  reasoning: string;
}

export interface RiskConfig {
  maxLossPerDay: number;
  maxLotSize: number;
  enableCircuitBreaker: boolean;
  paperMode: boolean;
}