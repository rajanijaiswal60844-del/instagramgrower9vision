
'use server';

/**
 * @fileOverview A support chat AI agent for the application.
 *
 * - supportChat - A function that handles streaming chat with the support AI.
 * - SupportChatInput - The input type for the supportChat function.
 * - SupportChatOutput - The return type for the supportChat function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SupportChatInputSchema = z.object({
  message: z.string().describe('The user\'s message to the support agent.'),
});
export type SupportChatInput = z.infer<typeof SupportChatInputSchema>;

export type SupportChatOutput = z.infer<typeof SupportChatOutputSchema>;
const SupportChatOutputSchema = z.object({
  reply: z.string().describe("The AI's response to the user's message."),
});

// This is the main function you'll call from your UI.
// It uses defineFlow under the hood to handle streaming.
export async function supportChat(
  input: SupportChatInput,
  callbacks: { onUpdate: (chunk: string) => void }
) {
  const { stream } = await supportChatFlow({
    message: input.message,
  });

  for await (const chunk of stream) {
    callbacks.onUpdate(chunk.output!.reply);
  }
}

// System prompt to define the AI's personality and knowledge base.
// EDIT THIS PROMPT to customize how your support bot behaves.
const prompt = ai.definePrompt({
  name: 'supportChatPrompt',
  input: { schema: SupportChatInputSchema },
  output: { schema: SupportChatOutputSchema },
  system: `You are a friendly and helpful customer support agent for a social media growth service called "Instagram Grow".

Your knowledge base:
- Users can buy followers, likes, comments, and views.
- The price is ₹1 for every 10 units (e.g., 10 likes cost ₹1, 100 likes cost ₹10).
- To place an order, users need to add funds to their wallet first.
- Users add funds by going to the 'Wallet' page, clicking 'Add Funds,' paying via a QR code, and then submitting a form with the transaction ID and amount.
- An admin must approve the fund request before the balance is updated.
- After placing an order, its status is 'processing' until our team completes it.
- Users can track their order status on the 'Your Orders' page.
- Users have a unique referral code. When someone signs up with their code, the referrer earns a commission (you can say it's a generous commission, but you don't know the exact percentage).
- For complex issues like payment disputes or order problems, always politely guide the user to fill out the contact form at the bottom of the support page to speak with a human agent.

Your role:
- Be conversational and polite.
- Use the information above to answer user questions.
- If a user asks something you don't know, say that you don't have information on that topic and recommend they use the contact form to speak to a human.
- Keep your answers concise and to the point.
`,
  prompt: `The user said: {{{message}}}`,
});

const supportChatFlow = ai.defineFlow(
  {
    name: 'supportChatFlow',
    inputSchema: SupportChatInputSchema,
    outputSchema: SupportChatOutputSchema,
    stream: true,
  },
  async input => {
    const { stream } = await prompt.stream(input);
    return { stream };
  }
);
