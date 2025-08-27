'use server';

import { generateTradeSignal, type GenerateTradeSignalInput, type GenerateTradeSignalOutput } from '@/ai/flows/generate-trade-signal';
import { auth, db, isFirebaseConfigured } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function analyzeChartAction(
  input: GenerateTradeSignalInput,
  userId: string
): Promise<{ data?: GenerateTradeSignalOutput, error?: string }> {
  if (!isFirebaseConfigured) {
    return { error: "Firebase is not configured on the server." };
  }
  
  if (!userId) {
    return { error: "User is not authenticated." };
  }

  try {
    const result = await generateTradeSignal(input);
    
    // Save to Firestore asynchronously
    await addDoc(collection(db, 'analyses'), {
      userId: userId,
      ticker: input.ticker,
      interval: input.interval,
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
