import { useState } from "react";
import LayoutShell from "@/components/layout-shell";
import { useBroadcast } from "@/hooks/use-broadcast";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Send, Image, Video, Type } from "lucide-react";

// Use schema from api route input
const formSchema = api.broadcast.send.input;
type FormValues = z.infer<typeof formSchema>;

export default function BroadcastPage() {
  const { toast } = useToast();
  const broadcast = useBroadcast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "text",
      message: "",
      fileUrl: "",
      targetUserId: "",
    },
  });

  const type = form.watch("type");

  async function onSubmit(data: FormValues) {
    try {
      const res = await broadcast.mutateAsync(data);
      toast({
        title: "Xabar yuborildi",
        description: `${res.count} ta foydalanuvchiga muvaffaqiyatli yuborildi`,
      });
      form.reset();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Xatolik",
        description: error.message,
      });
    }
  }

  return (
    <LayoutShell>
      <div>
        <h1 className="text-3xl font-bold text-foreground font-display">Xabar yuborish</h1>
        <p className="text-muted-foreground mt-1">Barcha foydalanuvchilarga reklama yoki xabar yuborish</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Xabar ma'lumotlari</CardTitle>
              <CardDescription>
                Quyidagi formani to'ldirib xabar yuboring
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Xabar turi</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Turni tanlang" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="text">
                              <div className="flex items-center">
                                <Type className="mr-2 h-4 w-4" /> Matn
                              </div>
                            </SelectItem>
                            <SelectItem value="photo">
                              <div className="flex items-center">
                                <Image className="mr-2 h-4 w-4" /> Rasm
                              </div>
                            </SelectItem>
                            <SelectItem value="video">
                              <div className="flex items-center">
                                <Video className="mr-2 h-4 w-4" /> Video
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Xabar matni</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Salom, bizda yangi kinolar..." 
                            className="min-h-[150px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {type !== "text" && (
                    <FormField
                      control={form.control}
                      name="fileUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{type === "photo" ? "Rasm" : "Video"} havolasi</FormLabel>
                          <FormControl>
                            <Input placeholder="https://..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Faylning to'g'ridan-to'g'ri havolasini kiriting
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="targetUserId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Foydalanuvchi ID (ixtiyoriy)</FormLabel>
                        <FormControl>
                          <Input placeholder="Agar bo'sh qoldirilsa, hammaga yuboriladi" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    size="lg" 
                    className="w-full"
                    disabled={broadcast.isPending}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {broadcast.isPending ? "Yuborilmoqda..." : "Yuborish"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="bg-muted/30 border-dashed">
            <CardHeader>
              <CardTitle className="text-base">Eslatmalar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>• Xabarlar barcha faol foydalanuvchilarga yuboriladi.</p>
              <p>• Rasm va video havolalari to'g'ri formatda bo'lishi shart (jpg, png, mp4).</p>
              <p>• Spam yuborishdan saqlaning, foydalanuvchilar botni bloklashi mumkin.</p>
              <p>• Xabar yuborish foydalanuvchilar soniga qarab vaqt olishi mumkin.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </LayoutShell>
  );
}
