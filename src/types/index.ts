import type { Timestamp } from 'firebase/firestore';

export type OhlcData = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma20?: number;
  sma50?: number;
};

export type VolumeData = {
  time: number;
  value: number;
  color: string;
};

export type TradeSignal = {
  analysisSummary: string;
  entryPriceRange: string;
  takeProfitTargets: string[];
  stopLossLevel: string;
  riskRewardRatio: number;
};

export interface Analysis {
  id: string;
  userId: string;
  ticker: string;
  interval: string;
  tradeSignal: TradeSignal;
  createdAt: Timestamp;
}

export type Message = {
    role: 'user' | 'model';
    content: string | TradeSignal;
}

export type ChatHistory = Message[];
