import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type BroadcastInput = z.infer<typeof api.broadcast.send.input>;

export function useBroadcast() {
  return useMutation({
    mutationFn: async (data: BroadcastInput) => {
      const res = await fetch(api.broadcast.send.path, {
        method: api.broadcast.send.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to send broadcast");
      return api.broadcast.send.responses[200].parse(await res.json());
    },
  });
}
