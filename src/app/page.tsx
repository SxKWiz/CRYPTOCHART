'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CryptoChart, type CryptoChartRef } from '@/components/crypto-chart';
import { AnalysisResult } from '@/components/analysis-result';
import { useToast } from '@/hooks/use-toast';
import { analyzeChartAction } from './actions';
import type { TradeSignal, OhlcData } from '@/types';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import Link from 'next/link';

const popularPairs = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'DOGEUSDT', 'XRPUSDT'];

export default function Home() {
  const [ticker, setTicker] = useState('BTCUSDT');
  const [ohlcvData, setOhlcvData] = useState<OhlcData[]>([]);
  const [analysis, setAnalysis] = useState<TradeSignal | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const chartRef = useRef<CryptoChartRef>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleAnalysis = useCallback(async () => {
    if (!chartRef.current || !user) {
       toast({
        variant: 'destructive',
        title: 'Authentication Required',
        description: 'You must be logged in to perform an analysis.',
      });
      return;
    }

    setIsLoading(true);
    setAnalysis(null);

    try {
      const chartDataUri = await chartRef.current.takeScreenshot();
      if (!chartDataUri) {
        throw new Error('Failed to capture chart screenshot.');
      }

      const aiInput = {
        chartDataUri,
        ohlcvData: ohlcvData.map(d => ({...d, timestamp: d.time, volume: d.volume})),
        ticker,
      };

      const result = await analyzeChartAction(aiInput, user.uid);

      if (result.error) {
        throw new Error(result.error);
      }
      
      if (result.data) {
        setAnalysis(result.data.tradeSignal);
        toast({
          title: 'Analysis Complete',
          description: `Successfully analyzed ${ticker}.`,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      toast({
        variant: 'destructive',
        title: 'Analysis Failed',
        description: errorMessage,
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [ticker, ohlcvData, toast, user]);

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>{ticker} Chart</CardTitle>
                <p className="text-muted-foreground text-sm">1-hour interval from Binance</p>
              </div>
              <Select value={ticker} onValueChange={setTicker}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select a pair" />
                </SelectTrigger>
                <SelectContent>
                  {popularPairs.map((pair) => (
                    <SelectItem key={pair} value={pair}>
                      {pair}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              <CryptoChart
                ref={chartRef}
                ticker={ticker}
                onDataLoaded={setOhlcvData}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>AI Analysis</CardTitle>
              <p className="text-muted-foreground text-sm">Powered by Gemini 2.5 Pro</p>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Button onClick={handleAnalysis} disabled={isLoading || !user} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                {isLoading ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Analyze Chart'
                )}
              </Button>
              {!user && (
                 <p className="text-xs text-center p-2 rounded-md border">
                  Please <Link href="/login" className="underline font-semibold">login</Link> to use the analysis feature.
                </p>
              )}
              {analysis ? (
                 <AnalysisResult analysis={analysis} />
              ) : (
                <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed bg-muted/50">
                  <p className="text-muted-foreground">
                    {isLoading ? 'Generating insights...' : 'Click "Analyze Chart" to get AI trade signals.'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
