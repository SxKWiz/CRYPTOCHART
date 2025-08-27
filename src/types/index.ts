import type { Timestamp } from 'firebase/firestore';

export type OhlcData = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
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
};

export interface Analysis extends Omit<TradeSignal, 'analysisSummary'> {
  id: string;
  userId: string;
  ticker: string;
  analysisSummary: string;
  createdAt: Timestamp;
}
