import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  color?: "primary" | "secondary" | "accent" | "blue";
  loading?: boolean;
}

export function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  trend,
  color = "primary",
  loading = false
}: StatCardProps) {
  
  const colors = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary text-secondary-foreground",
    accent: "bg-accent/10 text-accent",
    blue: "bg-blue-100 text-blue-600"
  };

  return (
    <Card className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className={cn("p-3 rounded-xl", colors[color])}>
            <Icon className="h-6 w-6" />
          </div>
          {trend && (
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              {trend}
            </span>
          )}
        </div>
        <div className="mt-4">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <div className="h-8 w-24 bg-muted animate-pulse rounded mt-1" />
          ) : (
            <h3 className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {value}
            </h3>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
