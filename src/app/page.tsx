'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CryptoChart, type CryptoChartRef } from '@/components/crypto-chart';
import { ChatMessages } from '@/components/chat-messages';
import { useToast } from '@/hooks/use-toast';
import { analyzeChartAction, chatFollowUpAction } from './actions';
import type { TradeSignal, OhlcData, Message } from '@/types';
import { ChevronDown, LoaderCircle } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import Link from 'next/link';
import { ChatInput } from '@/components/chat-input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const popularPairs = [
    'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'DOGEUSDT', 'XRPUSDT', 
    'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'DOTUSDT', 'MATICUSDT', 'LTCUSDT',
    'BCHUSDT', 'UNIUSDT', 'NEARUSDT', 'TRXUSDT', 'SHIBUSDT', 'ATOMUSDT',
    'ETCUSDT', 'FILUSDT', 'ICPUSDT', 'XLMUSDT', 'AAVEUSDT', 'HBARUSDT'
];
const timeframes = [
  { value: '15m', label: '15 Minutes' },
  { value: '1h', label: '1 Hour' },
  { value: '4h', label: '4 Hours' },
  { value: '1d', label: '1 Day' },
];

export interface IndicatorVisibility {
  sma20: boolean;
  sma50: boolean;
  bb: boolean;
  rsi: boolean;
  macd: boolean;
}

export default function Home() {
  const [ticker, setTicker] = useState('BTCUSDT');
  const [interval, setInterval] = useState('1h');
  const [ohlcvData, setOhlcvData] = useState<OhlcData[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const chartRef = useRef<CryptoChartRef>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const [indicators, setIndicators] = useState<IndicatorVisibility>({
    sma20: true,
    sma50: true,
    bb: true,
    rsi: true,
    macd: false,
  })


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
    setMessages([]);

    try {
      const chartDataUri = await chartRef.current.takeScreenshot();
      if (!chartDataUri) {
        throw new Error('Failed to capture chart screenshot.');
      }

      const aiInput = {
        chartDataUri,
        ohlcvData,
        ticker,
        interval,
      };

      const result = await analyzeChartAction(aiInput, user.uid);

      if (result.error) {
        throw new Error(result.error);
      }
      
      if (result.data) {
        setMessages([{ role: 'model', content: result.data.tradeSignal }]);
        toast({
          title: 'Analysis Complete',
          description: `Successfully analyzed ${ticker} on the ${interval} timeframe.`,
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
  }, [ticker, ohlcvData, toast, user, interval]);

  const handleSendMessage = async (messageContent: string) => {
    if (!user) return;
    
    const newUserMessage: Message = { role: 'user', content: messageContent };
    const newMessages = [...messages, newUserMessage];
    setMessages(newMessages);
    setIsResponding(true);

    try {
      const result = await chatFollowUpAction({
        history: newMessages,
        question: messageContent,
      });

      if (result.error) {
        throw new Error(result.error);
      }
      if (result.data?.response) {
        const newModelMessage: Message = { role: 'model', content: result.data.response };
        setMessages(prev => [...prev, newModelMessage]);
      }
    } catch (error) {
       const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      toast({
        variant: 'destructive',
        title: 'Follow-up Failed',
        description: errorMessage,
      });
    } finally {
      setIsResponding(false);
    }
  };
  
  const userMessagesCount = messages.filter(m => m.role === 'user').length;
  const isChatDisabled = messages.length === 0 || isLoading || isResponding || userMessagesCount >= 5;

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>{ticker} Chart</CardTitle>
                <p className="text-muted-foreground text-sm">{timeframes.find(t => t.value === interval)?.label} interval from Binance</p>
              </div>
              <div className="flex flex-wrap gap-2">
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline">
                        Indicators
                        <ChevronDown className="ml-2 h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuLabel>Toggle Indicators</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuCheckboxItem
                        checked={indicators.sma20}
                        onCheckedChange={(checked) => setIndicators(prev => ({...prev, sma20: !!checked}))}
                      >
                        SMA 20
                      </DropdownMenuCheckboxItem>
                       <DropdownMenuCheckboxItem
                        checked={indicators.sma50}
                        onCheckedChange={(checked) => setIndicators(prev => ({...prev, sma50: !!checked}))}
                      >
                        SMA 50
                      </DropdownMenuCheckboxItem>
                       <DropdownMenuCheckboxItem
                        checked={indicators.bb}
                        onCheckedChange={(checked) => setIndicators(prev => ({...prev, bb: !!checked}))}
                      >
                        Bollinger Bands
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={indicators.rsi}
                        onCheckedChange={(checked) => setIndicators(prev => ({...prev, rsi: !!checked}))}
                      >
                        RSI
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={indicators.macd}
                        onCheckedChange={(checked) => setIndicators(prev => ({...prev, macd: !!checked}))}
                      >
                        MACD
                      </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                <Select value={interval} onValueChange={setInterval}>
                    <SelectTrigger className="w-auto min-w-[120px]">
                      <SelectValue placeholder="Select interval" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeframes.map((tf) => (
                        <SelectItem key={tf.value} value={tf.value}>
                          {tf.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={ticker} onValueChange={setTicker}>
                    <SelectTrigger className="w-auto min-w-[150px]">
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
              </div>
            </CardHeader>
            <CardContent>
              <CryptoChart
                ref={chartRef}
                ticker={ticker}
                interval={interval}
                onDataLoaded={setOhlcvData}
                indicatorVisibility={indicators}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-20 flex min-h-[80vh] flex-col">
            <CardHeader>
              <CardTitle>AI Analysis</CardTitle>
              <p className="text-muted-foreground text-sm">Powered by Gemini 2.5 Pro</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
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
              <div className="flex-1 space-y-4 overflow-y-auto pr-4">
                 {messages.length > 0 ? (
                    <ChatMessages messages={messages} isLoading={isResponding} />
                 ) : (
                    <div className="flex h-full min-h-[300px] items-center justify-center rounded-lg border-2 border-dashed bg-muted/50">
                        <p className="text-center text-muted-foreground">
                        {isLoading ? 'Generating insights...' : 'Click "Analyze Chart" to get AI trade signals.'}
                        </p>
                    </div>
                 )}
              </div>
               <div className="mt-auto pt-4">
                <ChatInput onSubmit={handleSendMessage} disabled={isChatDisabled} />
                {userMessagesCount >= 5 && (
                    <p className="text-xs text-center text-muted-foreground mt-2">
                        You have reached the 5-question limit for this analysis.
                    </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
