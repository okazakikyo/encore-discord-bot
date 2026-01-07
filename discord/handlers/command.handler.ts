import { Message } from "discord.js";
import { GeminiService } from "../services/gemini.service";

export class CommandHandler {
    constructor(private geminiService: GeminiService) { }

    async handleCommand(message: Message): Promise<void> {
        const content = message.content.toLowerCase();

        // Command routing
        if (content === "!ping") {
            await this.handlePing(message);
        } else if (content === "!help") {
            await this.handleHelp(message);
        } else if (content === "!hello") {
            await this.handleHello(message);
        } else if (content === "!time") {
            await this.handleTime(message);
        } else if (content === "!info") {
            await this.handleInfo(message);
        } else if (content === "!clear") {
            await this.handleClear(message);
        } else if (content.startsWith("!ai ")) {
            await this.handleAI(message);
        }
    }

    private async handlePing(message: Message): Promise<void> {
        await message.reply("🏓 Pong!");
    }

    private async handleHelp(message: Message): Promise<void> {
        const helpMessage = `📚 **Danh sách lệnh:**
\`!ping\` - Kiểm tra bot có hoạt động không
\`!hello\` - Chào hỏi
\`!time\` - Xem thời gian hiện tại
\`!info\` - Thông tin về server
\`!ai <câu hỏi>\` - Hỏi Gemini AI
\`!clear\` - Xóa lịch sử hội thoại với AI
\`!help\` - Hiển thị danh sách lệnh

💡 **Mẹo:** Mention bot (@bot) để trò chuyện trực tiếp với AI!`;

        await message.reply(helpMessage);
    }

    private async handleHello(message: Message): Promise<void> {
        await message.reply(`👋 Xin chào ${message.author.username}!`);
    }

    private async handleTime(message: Message): Promise<void> {
        const now = new Date();
        await message.reply(`🕐 Thời gian hiện tại: ${now.toLocaleString("vi-VN")}`);
    }

    private async handleInfo(message: Message): Promise<void> {
        const guild = message.guild;
        if (!guild) {
            await message.reply("❌ Lệnh này chỉ hoạt động trong server.");
            return;
        }

        const infoMessage = `📊 **Thông tin Server:**
Tên: ${guild.name}
Số thành viên: ${guild.memberCount}
Ngày tạo: ${guild.createdAt.toLocaleDateString("vi-VN")}`;

        await message.reply(infoMessage);
    }

    private async handleClear(message: Message): Promise<void> {
        this.geminiService.clearHistory(message.author.id);
        await message.reply("🗑️ Đã xóa lịch sử hội thoại của bạn!");
    }

    private async handleAI(message: Message): Promise<void> {
        const question = message.content.substring(4).trim();
        if (!question) {
            await message.reply("❓ Vui lòng đặt câu hỏi sau lệnh `!ai`");
            return;
        }

        await this.processAIQuery(message, question);
    }

    async handleMention(message: Message, botUserId: string): Promise<void> {
        const question = message.content
            .replace(new RegExp(`<@!?${botUserId}>`, "g"), "")
            .trim();

        if (!question) {
            await message.reply("👋 Chào bạn! Hỏi tôi điều gì đi!");
            return;
        }

        await this.processAIQuery(message, question);
    }

    private async processAIQuery(message: Message, question: string): Promise<void> {
        try {
            if ('sendTyping' in message.channel) {
                await message.channel.sendTyping();
            }

            const response = await this.geminiService.generateResponse(
                question,
                message.author.id
            );

            // Chia nhỏ response nếu quá dài (Discord limit 2000 chars)
            await this.sendLongMessage(message, response);

        } catch (error: any) {
            console.error("Lỗi Gemini AI:", error);
            await this.handleAIError(message, error);
        }
    }

    private async sendLongMessage(message: Message, text: string): Promise<void> {
        const MAX_LENGTH = 1900;

        if (text.length <= MAX_LENGTH) {
            await message.reply(`🤖 ${text}`);
            return;
        }

        const chunks = text.match(new RegExp(`.{1,${MAX_LENGTH}}`, "g")) || [];
        for (let i = 0; i < chunks.length; i++) {
            const prefix = i === 0 ? "🤖 " : "";
            await message.reply(`${prefix}${chunks[i]}`);
        }
    }

    private async handleAIError(message: Message, error: any): Promise<void> {
        if (error.message?.includes("quota")) {
            await message.reply("⚠️ Đã hết quota API. Vui lòng thử lại sau.");
        } else if (error.message?.includes("safety")) {
            await message.reply("⚠️ Câu hỏi của bạn vi phạm chính sách an toàn của AI.");
        } else {
            await message.reply("❌ Không thể kết nối với AI. Vui lòng thử lại sau.");
        }
    }
}