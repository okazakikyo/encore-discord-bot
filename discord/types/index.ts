export interface SendMessageRequest {
    channelId: string;
    message: string;
}

export interface SendMessageResponse {
    success: boolean;
    error?: string;
}

export interface AskAIRequest {
    question: string;
    userId?: string;
}

export interface AskAIResponse {
    answer: string;
    conversationLength: number;
}

export interface BotStatusResponse {
    status: string;
    uptime: number;
    conversations: number;
}

export interface ConversationMessage {
    role: "user" | "model";
    parts: { text: string }[];
}