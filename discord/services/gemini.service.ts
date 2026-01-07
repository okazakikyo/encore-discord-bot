import { GoogleGenerativeAI } from "@google/generative-ai";
import { geminiApiKey } from "../config/secrets";
import { ConversationMessage } from "../types";

export class GeminiService {
    private genAI: GoogleGenerativeAI;
    private model: any;
    private conversationHistory: Map<string, ConversationMessage[]>;
    private readonly MAX_HISTORY_LENGTH = 20;
    private readonly MAX_OUTPUT_TOKENS = 1000;
    private readonly TEMPERATURE = 0.9;

    constructor() {
        const apiKey = geminiApiKey();
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });
        this.conversationHistory = new Map();
    }

    async generateResponse(question: string, userId: string): Promise<string> {
        // Lấy hoặc tạo lịch sử hội thoại
        if (!this.conversationHistory.has(userId)) {
            this.conversationHistory.set(userId, []);
        }

        const history = this.conversationHistory.get(userId)!;

        // Tạo chat session với lịch sử
        const chat = this.model.startChat({
            history: history,
            generationConfig: {
                maxOutputTokens: this.MAX_OUTPUT_TOKENS,
                temperature: this.TEMPERATURE,
            },
        });

        // Gửi câu hỏi và nhận response
        const result = await chat.sendMessage(question);
        const text = result.response.text();

        // Cập nhật lịch sử
        this.updateHistory(userId, question, text);

        return text;
    }

    private updateHistory(userId: string, question: string, response: string): void {
        const history = this.conversationHistory.get(userId)!;

        history.push(
            { role: "user", parts: [{ text: question }] },
            { role: "model", parts: [{ text: response }] }
        );

        // Giới hạn lịch sử
        if (history.length > this.MAX_HISTORY_LENGTH) {
            this.conversationHistory.set(userId, history.slice(-this.MAX_HISTORY_LENGTH));
        }
    }

    clearHistory(userId: string): void {
        this.conversationHistory.delete(userId);
    }

    getConversationCount(): number {
        return this.conversationHistory.size;
    }

    getConversationLength(userId: string): number {
        return this.conversationHistory.get(userId)?.length || 0;
    }
}