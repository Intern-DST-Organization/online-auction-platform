import { z } from 'zod';

export const chatMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Hãy nhập vào tin nhắn')
    .max(5000, 'Tin nhắn không được vượt quá 5000 ký tự.'),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
