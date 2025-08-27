'use client';

import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import { createChart, type IChartApi, type ISeriesApi, type UTCTimestamp, LineStyle } from 'lightweight-charts';
import type { OhlcData, VolumeData } from '@/types';

interface CryptoChartProps {
  ticker: string;
  interval: string;
  onDataLoaded: (data: OhlcData[]) => void;
}

export interface CryptoChartRef {
  takeScreenshot: () => Promise<string | null>;
}

function calculateSMA(data: OhlcData[], period: number) {
  const smaData = [];
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j].close;
    }
    smaData.push({
      time: data[i].time,
      value: sum / period,
    });
  }
  return smaData;
}


async function fetchBinanceData(ticker: string, interval: string): Promise<{ ohlc: OhlcData[], volume: VolumeData[] }> {
  const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${ticker.toUpperCase()}&interval=${interval}&limit=200`);
  if (!response.ok) {
    throw new Error(`Failed to fetch data from Binance for ${ticker}`);
  }
  const data = await response.json();
  
  const ohlc: OhlcData[] = [];
  const volume: VolumeData[] = [];

  data.forEach((d: any) => {
    const time = (d[0] / 1000) as UTCTimestamp;
    const open = parseFloat(d[1]);
    const high = parseFloat(d[2]);
    const low = parseFloat(d[3]);
    const close = parseFloat(d[4]);
    const vol = parseFloat(d[5]);
    
    ohlc.push({ time, open, high, low, close, volume: vol });
    volume.push({ time, value: vol, color: close > open ? 'rgba(0, 150, 136, 0.5)' : 'rgba(255, 82, 82, 0.5)' });
  });

  return { ohlc, volume };
}


export const CryptoChart = forwardRef<CryptoChartRef, CryptoChartProps>(({ ticker, interval, onDataLoaded }, ref) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const sma20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sma50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const dataRef = useRef<OhlcData[]>([]);


  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const handleThemeChange = () => {
        const isDark = document.documentElement.classList.contains('dark');
        setTheme(isDark ? 'dark' : 'light');
    };
    handleThemeChange();
    const observer = new MutationObserver(handleThemeChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 400,
      layout: {
        background: { color: 'transparent' },
        textColor: theme === 'dark' ? '#d1d5db' : '#1f2937',
      },
      grid: {
        vertLines: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
        horzLines: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
      },
      timeScale: {
        borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
      },
    });
    chartRef.current = chart;
    
    candlestickSeriesRef.current = chart.addCandlestickSeries({
        upColor: '#26a69a',
        downColor: '#ef5350',
        borderDownColor: '#ef5350',
        borderUpColor: '#26a69a',
        wickDownColor: '#ef5350',
        wickUpColor: '#26a69a',
    });

    volumeSeriesRef.current = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
    });
    chart.priceScale('').applyOptions({ scaleMargins: { top: 0.7, bottom: 0 } });
    
    sma20SeriesRef.current = chart.addLineSeries({ color: 'rgba(255, 165, 0, 1)', lineWidth: 2 });
    sma50SeriesRef.current = chart.addLineSeries({ color: 'rgba(30, 144, 255, 1)', lineWidth: 2 });


    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.resize(chartContainerRef.current.clientWidth, 400);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    if (!chartRef.current) return;
    
    chartRef.current.applyOptions({
      layout: {
        textColor: theme === 'dark' ? '#d1d5db' : '#1f2937',
      },
      grid: {
        vertLines: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
        horzLines: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
      },
       timeScale: {
        borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
      },
      rightPriceScale: {
        borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
      },
    })
  }, [theme])

  const updateIndicators = (data: OhlcData[]) => {
    if (sma20SeriesRef.current) {
      const sma20 = calculateSMA(data, 20);
      sma20SeriesRef.current.setData(sma20);
    }
    if (sma50SeriesRef.current) {
      const sma50 = calculateSMA(data, 50);
      sma50SeriesRef.current.setData(sma50);
    }
  };


  useEffect(() => {
    let isMounted = true;
    let ws: WebSocket | null = null;
  
    async function setupChart() {
      try {
        const { ohlc, volume } = await fetchBinanceData(ticker, interval);
        if (isMounted && candlestickSeriesRef.current && volumeSeriesRef.current) {
          dataRef.current = ohlc;
          candlestickSeriesRef.current.setData(ohlc);
          volumeSeriesRef.current.setData(volume);
          updateIndicators(ohlc);
          chartRef.current?.timeScale().fitContent();
          onDataLoaded(ohlc);
          
          const streamName = `${ticker.toLowerCase()}@kline_${interval}`;
          ws = new WebSocket(`wss://stream.binance.com:9443/ws/${streamName}`);
          
          ws.onmessage = (event) => {
            const message = JSON.parse(event.data);
            const kline = message.k;
            const newCandle: OhlcData = {
              time: (kline.t / 1000) as UTCTimestamp,
              open: parseFloat(kline.o),
              high: parseFloat(kline.h),
              low: parseFloat(kline.l),
              close: parseFloat(kline.c),
              volume: parseFloat(kline.v),
            };
            const newVolume = {
              time: (kline.t / 1000) as UTCTimestamp,
              value: parseFloat(kline.v),
              color: newCandle.close > newCandle.open ? 'rgba(0, 150, 136, 0.5)' : 'rgba(255, 82, 82, 0.5)',
            };
            
            if (candlestickSeriesRef.current && volumeSeriesRef.current) {
               // Update or add the new candle
              const lastCandle = dataRef.current[dataRef.current.length - 1];
              if (newCandle.time === lastCandle.time) {
                dataRef.current[dataRef.current.length - 1] = newCandle;
              } else {
                dataRef.current.push(newCandle);
                dataRef.current.shift(); // Keep the array size constant
              }
              candlestickSeriesRef.current.update(newCandle);
              volumeSeriesRef.current.update(newVolume);
              updateIndicators(dataRef.current);
            }
          };
        }
      } catch (error) {
        console.error(error);
      }
    }
  
    setupChart();
  
    return () => { 
      isMounted = false;
      if (ws) {
        ws.close();
      }
    };
  }, [ticker, interval, onDataLoaded]);
  
  useImperativeHandle(ref, () => ({
    takeScreenshot: async () => {
      if (!chartRef.current) return null;
      try {
        const canvas = await chartRef.current.takeScreenshot();
        return canvas.toDataURL('image/png');
      } catch (error) {
        console.error("Error taking screenshot:", error);
        return null;
      }
    },
  }));

  return <div ref={chartContainerRef} style={{ width: '100%', height: '400px' }} />;
});

CryptoChart.displayName = 'CryptoChart';
