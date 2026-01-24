import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertMovieSchema, type Movie } from "@shared/schema";
import { useCreateMovie, useUpdateMovie } from "@/hooks/use-movies";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Extend schema to allow string input for year, thencoerce
const formSchema = insertMovieSchema.extend({
  year: z.coerce.number().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface MovieDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movie?: Movie | null;
}

export function MovieDialog({ open, onOpenChange, movie }: MovieDialogProps) {
  const { toast } = useToast();
  const createMovie = useCreateMovie();
  const updateMovie = useUpdateMovie();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
      title: "",
      year: undefined,
      watchLink: "",
      downloadLink: "",
    },
  });

  useEffect(() => {
    if (movie) {
      form.reset({
        code: movie.code,
        title: movie.title,
        year: movie.year || undefined,
        watchLink: movie.watchLink,
        downloadLink: movie.downloadLink || "",
      });
    } else {
      form.reset({
        code: "",
        title: "",
        year: undefined,
        watchLink: "",
        downloadLink: "",
      });
    }
  }, [movie, form, open]);

  const onSubmit = async (data: FormValues) => {
    try {
      if (movie) {
        await updateMovie.mutateAsync({ id: movie.id, ...data });
        toast({ title: "Muvaffaqiyatli", description: "Kino yangilandi" });
      } else {
        await createMovie.mutateAsync(data);
        toast({ title: "Muvaffaqiyatli", description: "Yangi kino qo'shildi" });
      }
      onOpenChange(false);
    } catch (error: any) {
      toast({ 
        variant: "destructive",
        title: "Xatolik", 
        description: error.message || "Something went wrong" 
      });
    }
  };

  const isPending = createMovie.isPending || updateMovie.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{movie ? "Kinoni tahrirlash" : "Yangi kino qo'shish"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kino kodi *</FormLabel>
                    <FormControl>
                      <Input placeholder="A102" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Yili</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="2024" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nomi *</FormLabel>
                  <FormControl>
                    <Input placeholder="Titanic" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="watchLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ko'rish havolasi *</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="downloadLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Yuklab olish havolasi</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." value={field.value || ""} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-4">
              <Button type="button" variant="ghost" className="mr-2" onClick={() => onOpenChange(false)}>
                Bekor qilish
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saqlanmoqda..." : movie ? "Saqlash" : "Qo'shish"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
