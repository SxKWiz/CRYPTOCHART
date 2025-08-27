import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { TradeSignal } from "@/types";
import { Badge } from "./ui/badge";
import { CheckCircle, TrendingDown, TrendingUp, XCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnalysisResultProps {
  analysis: TradeSignal;
}

export function AnalysisResult({ analysis }: AnalysisResultProps) {

  const getRatioColor = (ratio: number) => {
    if (ratio >= 2) return "text-green-500";
    if (ratio >= 1) return "text-yellow-500";
    return "text-red-500";
  }

  return (
    <div className="space-y-4 text-sm">
      <div>
        <h3 className="font-semibold mb-2">Summary</h3>
        <p className="text-muted-foreground">{analysis.analysisSummary}</p>
      </div>

      <Separator />
      
       <div>
        <h3 className="font-semibold mb-2">Risk/Reward Ratio</h3>
        <div className="flex items-center gap-2">
            <Info className={cn("h-5 w-5", getRatioColor(analysis.riskRewardRatio))} />
            <p className={cn("font-mono font-bold", getRatioColor(analysis.riskRewardRatio))}>
              {analysis.riskRewardRatio.toFixed(2)} : 1
            </p>
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold mb-2">Entry Price</h3>
        <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-500" />
            <p className="font-mono">{analysis.entryPriceRange}</p>
        </div>
      </div>
      
      <Separator />

      <div>
        <h3 className="font-semibold mb-2">Take Profit Targets</h3>
        <ul className="space-y-2">
          {analysis.takeProfitTargets.map((target, index) => (
            <li key={index} className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="font-mono">{target}</span>
            </li>
          ))}
        </ul>
      </div>

      <Separator />
      
      <div>
        <h3 className="font-semibold mb-2">Stop Loss</h3>
        <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-500" />
            <p className="font-mono">{analysis.stopLossLevel}</p>
        </div>
      </div>
    </div>
  );
}
