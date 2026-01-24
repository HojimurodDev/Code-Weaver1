import { useStats } from "@/hooks/use-stats";
import LayoutShell from "@/components/layout-shell";
import { StatCard } from "@/components/stat-card";
import { Film, Users, Search, Activity, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading } = useStats();

  return (
    <LayoutShell>
      <div>
        <h1 className="text-3xl font-bold text-foreground font-display">Statistika</h1>
        <p className="text-muted-foreground mt-1">Umumiy ko'rsatkichlar va oxirgi qidiruvlar</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Jami kinolar"
          value={stats?.totalMovies || 0}
          icon={Film}
          loading={isLoading}
          color="primary"
        />
        <StatCard
          title="Foydalanuvchilar"
          value={stats?.totalUsers || 0}
          icon={Users}
          loading={isLoading}
          color="accent"
        />
        <StatCard
          title="Qidiruvlar soni"
          value={stats?.totalSearches || 0}
          icon={Search}
          loading={isLoading}
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-sm border-border/60">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              Oxirgi qidiruvlar
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex justify-between items-center">
                    <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                    <div className="h-4 w-12 bg-muted rounded animate-pulse" />
                  </div>
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>So'rov</TableHead>
                    <TableHead>Turi</TableHead>
                    <TableHead>Natija</TableHead>
                    <TableHead className="text-right">Vaqt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.recentSearches.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.query}</TableCell>
                      <TableCell>
                        <span className="text-xs bg-muted px-2 py-1 rounded">
                          {log.type === 'code' ? 'Kod' : 'Nom'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={log.found ? "text-green-600" : "text-red-500"}>
                          {log.found ? "Topildi" : "Topilmadi"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {log.createdAt ? format(new Date(log.createdAt), "HH:mm") : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                  {stats?.recentSearches.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        Hozircha qidiruvlar yo'q
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Placeholder for future charts or logs */}
        <Card className="shadow-sm border-border/60 flex items-center justify-center p-8 bg-muted/20 border-dashed">
           <div className="text-center">
             <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
             <h3 className="text-lg font-medium text-foreground">Faollik grafigi</h3>
             <p className="text-sm text-muted-foreground mt-1">Tez orada qo'shiladi</p>
           </div>
        </Card>
      </div>
    </LayoutShell>
  );
}
