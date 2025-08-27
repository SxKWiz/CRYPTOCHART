import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Message, TradeSignal } from "@/types";
import { Badge } from "./ui/badge";
import { CheckCircle, TrendingDown, TrendingUp, XCircle, Info, Bot, LoaderCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "./ui/avatar";

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

function AnalysisResult({ analysis }: { analysis: TradeSignal }) {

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


export function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
  return (
    <div className="space-y-4">
      {messages.map((message, index) => (
        <div key={index} className={cn("flex items-start gap-3", message.role === 'user' ? 'justify-end' : 'justify-start')}>
            {message.role === 'model' && (
                <Avatar className="h-8 w-8 border">
                    <AvatarFallback className="bg-primary/10">
                        <Bot className="h-5 w-5 text-primary" />
                    </AvatarFallback>
                </Avatar>
            )}
             <div className={cn(
              "rounded-lg p-3 text-sm max-w-[90%]",
              message.role === 'user' ? 'bg-muted' : 'bg-card border'
            )}>
              {typeof message.content === 'string' ? (
                <p>{message.content}</p>
              ) : (
                <AnalysisResult analysis={message.content} />
              )}
          </div>
           {message.role === 'user' && (
                <Avatar className="h-8 w-8 border">
                    <AvatarFallback>
                        <User className="h-5 w-5 text-muted-foreground" />
                    </AvatarFallback>
                </Avatar>
            )}
        </div>
      ))}
       {isLoading && (
         <div className="flex items-start gap-3">
           <div className="bg-primary/10 p-2 rounded-full">
             <Bot className="h-5 w-5 text-primary" />
           </div>
           <div className="rounded-lg p-3 text-sm bg-card border flex items-center">
             <LoaderCircle className="h-5 w-5 animate-spin text-muted-foreground" />
           </div>
         </div>
      )}
    </div>
  );
}
