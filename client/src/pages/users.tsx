import LayoutShell from "@/components/layout-shell";
import { useTelegramUsers } from "@/hooks/use-users";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Users as UsersIcon } from "lucide-react";

export default function UsersPage() {
  const { data: users, isLoading } = useTelegramUsers();

  return (
    <LayoutShell>
      <div>
        <h1 className="text-3xl font-bold text-foreground font-display">Foydalanuvchilar</h1>
        <p className="text-muted-foreground mt-1">Bot obunachilari ro'yxati</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UsersIcon className="h-5 w-5" />
            Jami: {users?.length || 0}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Telegram ID</TableHead>
                <TableHead>Ism</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Holati</TableHead>
                <TableHead className="text-right">Qo'shilgan vaqti</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3].map((i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-32 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : (
                users?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {user.telegramId}
                    </TableCell>
                    <TableCell className="font-medium">{user.firstName || "-"}</TableCell>
                    <TableCell>{user.username ? `@${user.username}` : "-"}</TableCell>
                    <TableCell>
                      <Badge variant={user.isAdmin ? "default" : "secondary"} className="mr-2">
                        {user.isAdmin ? "Admin" : "User"}
                      </Badge>
                      {user.isSubscribed ? (
                        <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                          Faol
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">
                          No-faol
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {user.createdAt ? format(new Date(user.createdAt), "dd.MM.yyyy") : "-"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </LayoutShell>
  );
}
