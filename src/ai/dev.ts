import { config } from 'dotenv';
config();

import '@/ai/flows/generate-trade-signal.ts';
import '@/ai/flows/analyze-crypto-chart.ts';
import '@/ai/flows/chat-follow-up.ts';
