'use server';

/**
 * @fileOverview This file defines a Genkit flow for handling follow-up questions in a chat conversation.
 * 
 * The flow takes the chat history and a new question as input, and returns a text-based response from the AI.
 * 
 * @exports chatFollowUp - The main function to trigger the chat follow-up flow.
 * @exports ChatFollowUpInput - The input type for the chatFollowUp function.
 * @exports ChatFollowUpOutput - The return type for the chatFollowUp function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import type { ChatHistory, TradeSignal } from '@/types';

// Define the schema for a single message in the chat history
const MessageSchema = z.object({
  role: z.enum(['user', 'model']),
  content: z.union([
    z.string(),
    z.object({
      analysisSummary: z.string(),
      entryPriceRange: z.string(),
      takeProfitTargets: z.array(z.string()),
      stopLossLevel: z.string(),
      riskRewardRatio: z.number(),
    }),
  ]),
});

const ChatFollowUpInputSchema = z.object({
  history: z.array(MessageSchema).describe('The chat history so far.'),
  question: z.string().describe('The user\'s follow-up question.'),
});
export type ChatFollowUpInput = z.infer<typeof ChatFollowUpInputSchema>;

const ChatFollowUpOutputSchema = z.object({
  response: z.string().describe('The AI\'s response to the follow-up question.'),
});
export type ChatFollowUpOutput = z.infer<typeof ChatFollowUpOutputSchema>;


export async function chatFollowUp(input: ChatFollowUpInput): Promise<ChatFollowUpOutput> {
  return chatFollowUpFlow(input);
}

// Helper function to stringify message content
function stringifyMessages(history: ChatHistory): string {
  return history.map(msg => {
    const prefix = msg.role === 'user' ? 'User' : 'AI';
    let contentStr;
    if (typeof msg.content === 'string') {
      contentStr = msg.content;
    } else {
      // Stringify the TradeSignal object
      const signal = msg.content as TradeSignal;
      contentStr = `
Analysis Summary: ${signal.analysisSummary}
Entry Price Range: ${signal.entryPriceRange}
Take Profit Targets: ${signal.takeProfitTargets.join(', ')}
Stop Loss Level: ${signal.stopLossLevel}
Risk/Reward Ratio: ${signal.riskRewardRatio.toFixed(2)}:1
      `;
    }
    return `${prefix}: ${contentStr.trim()}`;
  }).join('\n\n');
}

const followUpPrompt = ai.definePrompt({
  name: 'chatFollowUpPrompt',
  input: { schema: z.object({
    historyAsString: z.string(),
    question: z.string(),
  }) },
  output: { schema: ChatFollowUpOutputSchema },
  prompt: `You are an expert cryptocurrency trading analyst acting as a helpful assistant.
  The user has received an initial trade analysis from you and is now asking a follow-up question.
  
  Based on the chat history provided, answer the user's question concisely and accurately.
  Do not repeat the full analysis unless asked. Focus on answering the specific question.

  Chat History:
  {{{historyAsString}}}

  User's Question:
  {{{question}}}

  Your Answer:
  `,
});


const chatFollowUpFlow = ai.defineFlow(
  {
    name: 'chatFollowUpFlow',
    inputSchema: ChatFollowUpInputSchema,
    outputSchema: ChatFollowUpOutputSchema,
  },
  async (input) => {
    // Pre-process the history into a string here
    const historyAsString = stringifyMessages(input.history);

    // Call the prompt with the processed string
    const { output } = await followUpPrompt({
      historyAsString: historyAsString,
      question: input.question,
    });
    
    return output!;
  }
);
