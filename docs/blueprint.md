# **App Name**: CryptoChartAI

## Core Features:

- Real-time Chart: Display a TradingView Lightweight Charts candlestick chart with OHLCV data fetched directly from Binance.
- AI Chart Analysis: Connect to Gemini 2.5 Pro via Genkit to analyze the candlestick chart.  The Gemini 2.5 pro LLM uses a 'tool' to avoid 'creative' outputs, only incorporating information in its response if deemed highly relevant according to pre-programmed criteria.
- Trade Signal Generation: Provide a summary analysis of the chart, including entry price range, take profit target(s), and stop loss levels. The Gemini 2.5 pro LLM uses a 'tool' to avoid 'creative' outputs, only incorporating information in its response if deemed highly relevant according to pre-programmed criteria.
- Home Page: Home page to display the chart and analysis button.
- Analysis History: Store analysis history to Firestore database.
- Settings Page: Settings page for user preferences. Due to this being MVP, only preference being provided is light and dark mode for UI.
- Binance Connectivity: Data retrieval from Binance for live updates of charts and AI analysis

## Style Guidelines:

- Primary color: A vibrant blue (#29ABE2) to represent technology and trust.
- Background color: Dark gray (#333333) to create a focused viewing experience (dark scheme).
- Accent color: A vivid pink (#E91E63) to draw attention to key interactive elements such as the "Analyze" button.
- Body and headline font: 'Inter', a grotesque-style sans-serif for its modern, neutral look that's suitable for both headlines and body text.
- Use crisp, minimalist icons to represent different functions and data points.
- A clean and intuitive layout with a focus on data visualization and readability.
- Subtle transitions and animations to enhance user engagement and provide feedback.