'use client';

import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import { createChart, type IChartApi, type ISeriesApi, type UTCTimestamp, LineStyle, ColorType, PriceScaleOptions, PriceLineOptions } from 'lightweight-charts';
import type { OhlcData, VolumeData } from '@/types';
import type { IndicatorVisibility } from '@/app/page';

interface CryptoChartProps {
  ticker: string;
  interval: string;
  onDataLoaded: (data: OhlcData[]) => void;
  indicatorVisibility: IndicatorVisibility;
}

export interface CryptoChartRef {
  takeScreenshot: () => Promise<string | null>;
}

// Indicator Calculation Helpers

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

function calculateBollingerBands(data: OhlcData[], period: number, stdDev: number) {
    const bbData = { upper: [], middle: [], lower: [] };

    if (data.length < period) return bbData;

    for (let i = period - 1; i < data.length; i++) {
        let sum = 0;
        for (let j = 0; j < period; j++) {
            sum += data[i - j].close;
        }
        const middle = sum / period;
        
        let stdSum = 0;
        for (let j = 0; j < period; j++) {
            stdSum += Math.pow(data[i - j].close - middle, 2);
        }
        const stdev = Math.sqrt(stdSum / period);

        const time = data[i].time;
        bbData.upper.push({ time, value: middle + stdev * stdDev });
        bbData.middle.push({ time, value: middle });
        bbData.lower.push({ time, value: middle - stdev * stdDev });
    }
    return bbData;
}


function calculateRSI(data: OhlcData[], period: number) {
  const rsiData = [];
  if (data.length <= period) return rsiData;

  let gains = 0;
  let losses = 0;

  // Calculate initial average gain and loss
  for (let i = 1; i <= period; i++) {
    const change = data[i].close - data[i - 1].close;
    if (change > 0) {
      gains += change;
    } else {
      losses -= change;
    }
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  if (avgLoss === 0) {
     rsiData.push({ time: data[period].time, value: 100 });
  } else {
     rsiData.push({ time: data[period].time, value: 100 - 100 / (1 + (avgGain / avgLoss)) });
  }

  for (let i = period + 1; i < data.length; i++) {
    const change = data[i].close - data[i - 1].close;
    
    if (change > 0) {
      avgGain = (avgGain * (period - 1) + change) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) - change) / period;
    }
    
    const rs = avgLoss === 0 ? Infinity : avgGain / avgLoss;
    const rsi = rs === Infinity ? 100 : 100 - (100 / (1 + rs));
    rsiData.push({ time: data[i].time, value: rsi });
  }

  return rsiData;
}

function calculateEMA(data: number[], period: number) {
    const ema = [];
    const k = 2 / (period + 1);
    let sum = 0;
    for(let i=0; i<period; i++) {
        sum += data[i];
    }
    ema.push(sum / period);
    for (let i = period; i < data.length; i++) {
        ema.push(data[i] * k + ema[ema.length - 1] * (1 - k));
    }
    return ema;
}

function calculateMACD(data: OhlcData[], fastPeriod: number, slowPeriod: number, signalPeriod: number) {
    const macdData = { macdLine: [], signalLine: [], histogram: [] };
    if (data.length < slowPeriod) return macdData;

    const closePrices = data.map(d => d.close);
    const emaFast = calculateEMA(closePrices, fastPeriod);
    const emaSlow = calculateEMA(closePrices, slowPeriod);
    
    const macdLine = [];
    // Align EMA arrays. emaSlow is shorter.
    const emaFastAligned = emaFast.slice(emaFast.length - emaSlow.length);

    for (let i = 0; i < emaSlow.length; i++) {
        macdLine.push(emaFastAligned[i] - emaSlow[i]);
    }
    
    if (macdLine.length < signalPeriod) return macdData;

    const signalLine = calculateEMA(macdLine, signalPeriod);
    const macdLineAligned = macdLine.slice(macdLine.length - signalLine.length);
    const dataAligned = data.slice(data.length - signalLine.length);

    for (let i = 0; i < signalLine.length; i++) {
        const time = dataAligned[i].time;
        const histogramValue = macdLineAligned[i] - signalLine[i];
        macdData.macdLine.push({ time, value: macdLineAligned[i] });
        macdData.signalLine.push({ time, value: signalLine[i] });
        macdData.histogram.push({
            time,
            value: histogramValue,
            color: histogramValue >= 0 ? 'rgba(0, 150, 136, 0.5)' : 'rgba(255, 82, 82, 0.5)'
        });
    }

    return macdData;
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


export const CryptoChart = forwardRef<CryptoChartRef, CryptoChartProps>(({ ticker, interval, onDataLoaded, indicatorVisibility }, ref) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const sma20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sma50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  
  const rsiSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdLineSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdSignalSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdHistogramSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  const rsiPriceScaleId = 'rsiPriceScale';
  const macdPriceScaleId = 'macdPriceScale';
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
      height: 500,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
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
    
    // Main candlestick series
    candlestickSeriesRef.current = chart.addCandlestickSeries({
        upColor: '#26a69a',
        downColor: '#ef5350',
        borderDownColor: '#ef5350',
        borderUpColor: '#26a69a',
        wickDownColor: '#ef5350',
        wickUpColor: '#26a69a',
    });

    // Volume series on a separate pane (bottom)
    volumeSeriesRef.current = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
    });
    chart.priceScale('').applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
        visible: false,
    });

    // RSI Series (creates the RSI pane)
    rsiSeriesRef.current = chart.addLineSeries({
      priceScaleId: rsiPriceScaleId,
      color: 'rgba(255, 215, 0, 1)',
      lineWidth: 2,
    });
    
    rsiSeriesRef.current.createPriceLine({ price: 70, color: 'rgba(255, 0, 0, 0.5)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'Overbought' });
    rsiSeriesRef.current.createPriceLine({ price: 30, color: 'rgba(0, 255, 0, 0.5)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'Oversold' });

    // RSI pane options (applied after the series is created)
    chart.priceScale(rsiPriceScaleId).applyOptions({
        height: 100,
        scaleMargins: { top: 0.9, bottom: 0 },
        visible: false,
    });

    // MACD Series
    macdLineSeriesRef.current = chart.addLineSeries({ priceScaleId: macdPriceScaleId, color: 'rgba(30, 144, 255, 1)', lineWidth: 2 });
    macdSignalSeriesRef.current = chart.addLineSeries({ priceScaleId: macdPriceScaleId, color: 'rgba(255, 165, 0, 1)', lineWidth: 2 });
    macdHistogramSeriesRef.current = chart.addHistogramSeries({ priceScaleId: macdPriceScaleId, priceFormat: { type: 'volume' }});

    chart.priceScale(macdPriceScaleId).applyOptions({
      height: 100,
      scaleMargins: { top: 0.9, bottom: 0 },
      visible: false,
    });


    // SMAs
    sma20SeriesRef.current = chart.addLineSeries({ color: 'rgba(255, 165, 0, 1)', lineWidth: 2, priceScaleId: 'right' });
    sma50SeriesRef.current = chart.addLineSeries({ color: 'rgba(30, 144, 255, 1)', lineWidth: 2, priceScaleId: 'right' });
    
    // Bollinger Bands
    const bbColor = 'rgba(30, 144, 255, 0.2)';
    bbUpperSeriesRef.current = chart.addLineSeries({ color: bbColor, lineWidth: 1, priceScaleId: 'right', lineStyle: LineStyle.Dashed });
    bbLowerSeriesRef.current = chart.addLineSeries({ color: bbColor, lineWidth: 1, priceScaleId: 'right', lineStyle: LineStyle.Dashed });

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.resize(chartContainerRef.current.clientWidth, 500);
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
        background: { type: ColorType.Solid, color: 'transparent' },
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
    if (data.length < 20) return;
    if (sma20SeriesRef.current) {
      const sma20 = calculateSMA(data, 20);
      sma20SeriesRef.current.setData(sma20);
    }
    if (sma50SeriesRef.current && data.length >= 50) {
      const sma50 = calculateSMA(data, 50);
      sma50SeriesRef.current.setData(sma50);
    }
    if (bbUpperSeriesRef.current && bbLowerSeriesRef.current) {
        const bb = calculateBollingerBands(data, 20, 2);
        bbUpperSeriesRef.current.setData(bb.upper);
        bbLowerSeriesRef.current.setData(bb.lower);
    }
    if (rsiSeriesRef.current && data.length >= 15) { 
        const rsi = calculateRSI(data, 14);
        rsiSeriesRef.current.setData(rsi);
    }
    if (macdLineSeriesRef.current && macdSignalSeriesRef.current && macdHistogramSeriesRef.current && data.length >= 26) {
        const macd = calculateMACD(data, 12, 26, 9);
        macdLineSeriesRef.current.setData(macd.macdLine);
        macdSignalSeriesRef.current.setData(macd.signalLine);
        macdHistogramSeriesRef.current.setData(macd.histogram);
    }
  };

  useEffect(() => {
    if (!chartRef.current) return;

    sma20SeriesRef.current?.applyOptions({ visible: indicatorVisibility.sma20 });
    sma50SeriesRef.current?.applyOptions({ visible: indicatorVisibility.sma50 });
    bbUpperSeriesRef.current?.applyOptions({ visible: indicatorVisibility.bb });
    bbLowerSeriesRef.current?.applyOptions({ visible: indicatorVisibility.bb });
    
    rsiSeriesRef.current?.applyOptions({ visible: indicatorVisibility.rsi });
    chartRef.current.priceScale(rsiPriceScaleId).applyOptions({ visible: indicatorVisibility.rsi });
    
    macdLineSeriesRef.current?.applyOptions({ visible: indicatorVisibility.macd });
    macdSignalSeriesRef.current?.applyOptions({ visible: indicatorVisibility.macd });
    macdHistogramSeriesRef.current?.applyOptions({ visible: indicatorVisibility.macd });
    chartRef.current.priceScale(macdPriceScaleId).applyOptions({ visible: indicatorVisibility.macd });
    
  }, [indicatorVisibility])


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
              const lastCandle = dataRef.current[dataRef.current.length - 1];
              if (newCandle.time === lastCandle.time) {
                dataRef.current[dataRef.current.length - 1] = newCandle;
              } else {
                dataRef.current.push(newCandle);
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

  return <div ref={chartContainerRef} style={{ width: '100%', height: '500px' }} />;
});

CryptoChart.displayName = 'CryptoChart';
