import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  colorClassName?: string;
}

export function StatCard({ title, value, icon: Icon, trend, colorClassName }: StatCardProps) {
  return (
    <Card className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <h3 className="text-2xl font-headline font-bold">{value}</h3>
            {trend && (
              <div className="flex items-center gap-1">
                <span className={cn(
                  "text-xs font-semibold px-1.5 py-0.5 rounded-full",
                  trend.isPositive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                )}>
                  {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
                </span>
                <span className="text-[10px] text-muted-foreground">from last month</span>
              </div>
            )}
          </div>
          <div className={cn("p-3 rounded-2xl", colorClassName || "bg-primary/10 text-primary")}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
