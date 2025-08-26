'use server';

/**
 * @fileOverview Crypto chart analysis flow using Gemini 2.5 Pro.
 *
 * - analyzeCryptoChart - A function that triggers the AI analysis of a crypto chart and provides trade signals.
 * - AnalyzeCryptoChartInput - The input type for the analyzeCryptoChart function.
 * - AnalyzeCryptoChartOutput - The return type for the analyzeCryptoChart function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeCryptoChartInputSchema = z.object({
  chartDataUri: z
    .string()
    .describe(
      "A data URI of the TradingView chart image. It must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  ticker: z.string().describe('The ticker symbol of the cryptocurrency.'),
});
export type AnalyzeCryptoChartInput = z.infer<typeof AnalyzeCryptoChartInputSchema>;

const AnalyzeCryptoChartOutputSchema = z.object({
  analysisSummary: z.string().describe('A summary of the chart analysis.'),
  tradeSignal: z.object({
    entryPriceRange: z.string().describe('The entry price range for the trade.'),
    takeProfitTargets: z.array(z.string()).describe('The take profit targets for the trade.'),
    stopLoss: z.string().describe('The stop loss level for the trade.'),
  }).describe('The trade signal based on the chart analysis.'),
});
export type AnalyzeCryptoChartOutput = z.infer<typeof AnalyzeCryptoChartOutputSchema>;

export async function analyzeCryptoChart(input: AnalyzeCryptoChartInput): Promise<AnalyzeCryptoChartOutput> {
  return analyzeCryptoChartFlow(input);
}

const tradingAnalysisTool = ai.defineTool({
  name: 'tradingAnalysis',
  description: 'Analyze the provided chart image and derive potential trade signals. Focus on candlestick patterns, support and resistance levels, and other technical indicators. Do not be creative.',
  inputSchema: z.object({
    chartDataUri: z.string().describe("A data URI of the TradingView chart image. It must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
    ticker: z.string().describe('The ticker symbol of the cryptocurrency.'),
  }),
  outputSchema: z.object({
    analysisSummary: z.string().describe('A summary of the chart analysis.'),
    tradeSignal: z.object({
      entryPriceRange: z.string().describe('The entry price range for the trade.'),
      takeProfitTargets: z.array(z.string()).describe('The take profit targets for the trade.'),
      stopLoss: z.string().describe('The stop loss level for the trade.'),
    }).describe('The trade signal based on the chart analysis.'),
  }),
  async (input) => {
    // Placeholder implementation, the actual implementation would perform detailed chart analysis.
    return {
      analysisSummary: `AI analysis summary of ${input.ticker} chart.`, // Replace with actual analysis.
      tradeSignal: {
        entryPriceRange: 'Enter between $X and $Y', // Replace with actual values
        takeProfitTargets: ['$TP1', '$TP2'], // Replace with actual values
        stopLoss: '$SL', // Replace with actual value
      },
    };
  },
});

const prompt = ai.definePrompt({
  name: 'analyzeCryptoChartPrompt',
  tools: [tradingAnalysisTool],
  input: {schema: AnalyzeCryptoChartInputSchema},
  output: {schema: AnalyzeCryptoChartOutputSchema},
  prompt: `You are a crypto trading expert, use the tradingAnalysis tool to analyze the provided chart and give the user a trading signal, and respond in a JSON format.\n\nChart: {{media url=chartDataUri}}\n\nTicker: {{{ticker}}}`,
});

const analyzeCryptoChartFlow = ai.defineFlow(
  {
    name: 'analyzeCryptoChartFlow',
    inputSchema: AnalyzeCryptoChartInputSchema,
    outputSchema: AnalyzeCryptoChartOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
