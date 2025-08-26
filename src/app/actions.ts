'use server';

import { generateTradeSignal, type GenerateTradeSignalInput, type GenerateTradeSignalOutput } from '@/ai/flows/generate-trade-signal';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function analyzeChartAction(
  input: GenerateTradeSignalInput
): Promise<{ data?: GenerateTradeSignalOutput, error?: string }> {
  if (!isFirebaseConfigured) {
    return { error: "Firebase is not configured on the server." };
  }
  
  try {
    const result = await generateTradeSignal(input);
    
    // Save to Firestore asynchronously
    await addDoc(collection(db, 'analyses'), {
      ticker: input.ticker,
      tradeSignal: result.tradeSignal,
      createdAt: serverTimestamp(),
    });

    return { data: result };
  } catch (error) {
    console.error("Error in analyzeChartAction:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during analysis.";
    return { error: errorMessage };
  }
}
