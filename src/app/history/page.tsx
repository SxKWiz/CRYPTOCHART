import { db, isFirebaseConfigured } from '@/lib/firebase';
import type { Analysis } from '@/types';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

async function getAnalyses(): Promise<Analysis[]> {
  if (!isFirebaseConfigured) {
    console.log("Firebase not configured, skipping fetch.");
    return [];
  }
  const analysesCol = collection(db, 'analyses');
  const q = query(analysesCol, orderBy('createdAt', 'desc'), limit(50));
  const analysesSnapshot = await getDocs(q);
  const analysesList = analysesSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as Analysis[];
  return analysesList;
}

export default async function HistoryPage() {
  const analyses = await getAnalyses();

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Analysis History</h1>
        <p className="text-muted-foreground">
          Browse your last 50 AI-generated trade analyses.
        </p>
      </div>

      {!isFirebaseConfigured ? (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 text-center">
            <h3 className="text-xl font-semibold">Firebase Not Configured</h3>
            <p className="mt-2 text-sm text-muted-foreground">
                Please add your Firebase credentials to `.env.local` to view analysis history.
            </p>
        </div>
      ) : analyses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 text-center">
            <h3 className="text-xl font-semibold">No History Found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
                Perform an analysis on the home page to see your history here.
            </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {analyses.map((analysis) => (
            <Card key={analysis.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{analysis.ticker}</CardTitle>
                  <Badge variant="outline">
                     {new Date(analysis.createdAt.seconds * 1000).toLocaleDateString()}
                  </Badge>
                </div>
                <CardDescription className="pt-2 line-clamp-3">
                  {analysis.tradeSignal.analysisSummary}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm font-mono">
                <div>
                  <p className="text-xs font-sans text-muted-foreground uppercase tracking-wider">Entry</p>
                  <p>{analysis.tradeSignal.entryPriceRange}</p>
                </div>
                 <div>
                  <p className="text-xs font-sans text-muted-foreground uppercase tracking-wider">Stop Loss</p>
                  <p className="text-destructive/80">{analysis.tradeSignal.stopLossLevel}</p>
                </div>
              </CardContent>
              <CardFooter>
                 <div className="flex flex-wrap gap-2">
                    {analysis.tradeSignal.takeProfitTargets.map((tp, i) => (
                        <Badge key={i} variant="secondary" className="bg-green-500/10 text-green-400 border-green-500/20">
                            TP {i+1}: {tp}
                        </Badge>
                    ))}
                 </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export const revalidate = 60; // Revalidate every 60 seconds
