import { z } from "zod";

export const currentUserSchema = z
  .object({
    id: z.string().meta({ example: "user_123" }),
    roles: z.array(z.string()).meta({ example: ["admin"] }),
  })
  .meta({ id: "CurrentUser" });

export type CurrentUser = z.infer<typeof currentUserSchema>;
