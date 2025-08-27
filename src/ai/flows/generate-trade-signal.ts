'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating trade signals based on candlestick chart analysis.
 *
 * The flow takes OHLCV data and chart image as input, uses Gemini 2.5 Pro to analyze the data, and returns a trade signal with entry price range, take profit target(s), and stop loss levels.
 *
 * @exports generateTradeSignal - The main function to trigger the trade signal generation flow.
 * @exports GenerateTradeSignalInput - The input type for the generateTradeSignal function.
 * @exports GenerateTradeSignalOutput - The return type for the generateTradeSignal function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import wav from 'wav';

const OHLCVSchema = z.object({
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
  time: z.number(),
});

const GenerateTradeSignalInputSchema = z.object({
  chartDataUri: z.string().describe(
    "A candlestick chart image as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
  ),
  ohlcvData: z.array(OHLCVSchema).describe('The OHLCV data for the chart.'),
  ticker: z.string().describe('The ticker symbol of the cryptocurrency.'),
  interval: z.string().describe('The chart interval (e.g., 15m, 1h, 4h, 1d).'),
});
export type GenerateTradeSignalInput = z.infer<typeof GenerateTradeSignalInputSchema>;

const TradeSignalSchema = z.object({
  analysisSummary: z.string().describe('A summary of the candlestick chart analysis.'),
  entryPriceRange: z.string().describe('The recommended entry price range for the trade.'),
  takeProfitTargets: z.array(z.string()).describe('The recommended take profit targets for the trade.'),
  stopLossLevel: z.string().describe('The recommended stop loss level for the trade.'),
  riskRewardRatio: z.number().describe('The calculated risk/reward ratio for the trade, based on the first take profit target.'),
});

const GenerateTradeSignalOutputSchema = z.object({
  tradeSignal: TradeSignalSchema.describe('The generated trade signal.'),
});
export type GenerateTradeSignalOutput = z.infer<typeof GenerateTradeSignalOutputSchema>;

export async function generateTradeSignal(input: GenerateTradeSignalInput): Promise<GenerateTradeSignalOutput> {
  return generateTradeSignalFlow(input);
}

const analyzeChartPrompt = ai.definePrompt({
  name: 'analyzeChartPrompt',
  input: { schema: GenerateTradeSignalInputSchema },
  output: { schema: GenerateTradeSignalOutputSchema },
  prompt: `You are an expert cryptocurrency trading analyst.

  You are provided a candlestick chart image and OHLCV data for a cryptocurrency, your task is to provide a detailed analysis of the chart and a trade signal.
  The trade signal should include the entry price range, take profit targets, and stop loss level.
  You must not be creative with the analysis and be very strict, only using the information provided.

  You must also calculate the risk/reward ratio. The potential reward is the difference between the first take-profit target and the average entry price. The risk is the difference between the average entry price and the stop-loss level. The ratio is reward / risk.

  Here is the candlestick chart:
  {{media url=chartDataUri}}

  Here is the OHLCV data:
  {{ohlcvData}}

  Here is the ticker symbol:
  {{ticker}}
  
  Here is the chart interval:
  {{interval}}
  `,
});

const generateTradeSignalFlow = ai.defineFlow(
  {
    name: 'generateTradeSignalFlow',
    inputSchema: GenerateTradeSignalInputSchema,
    outputSchema: GenerateTradeSignalOutputSchema,
  },
  async input => {
    const { output } = await analyzeChartPrompt(input);
    return output!;
  }
);
