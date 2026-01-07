import { api } from "encore.dev/api";
import { DiscordBot } from "./bot/discord.bot";
import {
    SendMessageRequest,
    SendMessageResponse,
    AskAIRequest,
    AskAIResponse,
    BotStatusResponse,
} from "./types";

// Singleton instance
const bot = new DiscordBot();

// Khởi động bot
bot.start().catch(console.error);

// ============================================
// API Endpoints
// ============================================

// Kiểm tra trạng thái bot
export const status = api(
    { expose: true, method: "GET", path: "/discord/status" },
    async (): Promise<BotStatusResponse> => {
        return {
            status: bot.isReady() ? "online" : "offline",
            uptime: bot.getUptime(),
            conversations: bot.getGeminiService().getConversationCount(),
        };
    }
);

// Gửi tin nhắn đến channel
export const sendMessage = api(
    { expose: true, method: "POST", path: "/discord/send" },
    async ({ channelId, message }: SendMessageRequest): Promise<SendMessageResponse> => {
        try {
            const client = bot.getClient();
            const channel = await client.channels.fetch(channelId);

            if (channel && channel.isTextBased() && 'send' in channel) {
                await channel.send(message);
                return { success: true };
            }

            return {
                success: false,
                error: "Channel không tồn tại hoặc không phải text channel",
            };
        } catch (error: any) {
            console.error("Lỗi khi gửi tin nhắn:", error);
            return {
                success: false,
                error: error.message || "Lỗi không xác định",
            };
        }
    }
);

// Hỏi AI qua HTTP API
export const askAI = api(
    { expose: true, method: "POST", path: "/discord/ai" },
    async ({ question, userId = "api-user" }: AskAIRequest): Promise<AskAIResponse> => {
        try {
            const geminiService = bot.getGeminiService();
            const answer = await geminiService.generateResponse(question, userId);

            return {
                answer,
                conversationLength: geminiService.getConversationLength(userId),
            };
        } catch (error: any) {
            console.error("Lỗi AI API:", error);
            throw new Error(`AI Error: ${error.message}`);
        }
    }
);