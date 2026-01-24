import { useState } from "react";
import LayoutShell from "@/components/layout-shell";
import { useMovies, useDeleteMovie } from "@/hooks/use-movies";
import { MovieDialog } from "@/components/movie-dialog";
import { Movie } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, MoreVertical, Edit, Trash2, Search, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function MoviesPage() {
  const [search, setSearch] = useState("");
  const { data: movies, isLoading } = useMovies(search);
  const deleteMovie = useDeleteMovie();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleEdit = (movie: Movie) => {
    setSelectedMovie(movie);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedMovie(null);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMovie.mutateAsync(deleteId);
      toast({ title: "O'chirildi", description: "Kino muvaffaqiyatli o'chirildi" });
    } catch (error) {
      toast({ variant: "destructive", title: "Xatolik", description: "O'chirishda xatolik yuz berdi" });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <LayoutShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground font-display">Kinolar</h1>
          <p className="text-muted-foreground mt-1">Barcha kinolar ro'yxati va boshqaruv</p>
        </div>
        <Button onClick={handleCreate} size="lg" className="shadow-lg shadow-primary/20">
          <Plus className="mr-2 h-5 w-5" />
          Yangi kino
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-border shadow-sm p-4">
        <div className="flex items-center mb-6">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Qidirish..." 
              className="pl-9 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[100px]">Kod</TableHead>
                <TableHead>Nomi</TableHead>
                <TableHead>Yili</TableHead>
                <TableHead>Link</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3].map((i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-4 w-12 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-32 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-12 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                ))
              ) : movies?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    Kinolar topilmadi
                  </TableCell>
                </TableRow>
              ) : (
                movies?.map((movie) => (
                  <TableRow key={movie.id} className="group hover:bg-muted/30">
                    <TableCell className="font-medium font-mono text-primary">
                      {movie.code}
                    </TableCell>
                    <TableCell className="font-medium">{movie.title}</TableCell>
                    <TableCell className="text-muted-foreground">{movie.year || "-"}</TableCell>
                    <TableCell>
                      <a 
                        href={movie.watchLink} 
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-flex items-center text-sm text-blue-600 hover:underline"
                      >
                        Ko'rish <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(movie)}>
                            <Edit className="mr-2 h-4 w-4" /> Tahrirlash
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => setDeleteId(movie.id)}
                            className="text-red-600 focus:text-red-600 focus:bg-red-50"
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> O'chirish
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <MovieDialog 
        open={dialogOpen} 
        onOpenChange={setDialogOpen} 
        movie={selectedMovie} 
      />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ishonchingiz komilmi?</AlertDialogTitle>
            <AlertDialogDescription>
              Bu amalni ortga qaytarib bo'lmaydi. Kino butunlay o'chiriladi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              O'chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </LayoutShell>
  );
}
