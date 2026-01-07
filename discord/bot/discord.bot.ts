import { Client, GatewayIntentBits, Message } from "discord.js";
import { discordToken } from "../config/secrets";
import { CommandHandler } from "../handlers/command.handler";
import { GeminiService } from "../services/gemini.service";

export class DiscordBot {
    private client: Client;
    private commandHandler: CommandHandler;
    private geminiService: GeminiService;
    private isStarted: boolean = false;

    constructor() {
        this.client = new Client({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent,
            ],
        });

        this.geminiService = new GeminiService();
        this.commandHandler = new CommandHandler(this.geminiService);
        this.setupEventHandlers();
    }

    private setupEventHandlers(): void {
        this.client.once("ready", () => {
            console.log(`✅ Bot đã đăng nhập thành công! Tag: ${this.client.user?.tag}`);
        });

        this.client.on("messageCreate", async (message: Message) => {
            await this.handleMessage(message);
        });
    }

    private async handleMessage(message: Message): Promise<void> {
        // Bỏ qua tin nhắn từ bot
        if (message.author.bot) return;

        try {
            // Kiểm tra mention
            if (message.mentions.has(this.client.user!)) {
                await this.commandHandler.handleMention(message, this.client.user!.id);
                return;
            }

            // Xử lý commands
            if (message.content.startsWith("!")) {
                await this.commandHandler.handleCommand(message);
            }
        } catch (error) {
            console.error("Lỗi xử lý tin nhắn:", error);
            await message.reply("❌ Đã xảy ra lỗi khi xử lý tin nhắn của bạn.");
        }
    }

    async start(): Promise<void> {
        if (this.isStarted) return;

        const token = discordToken();
        await this.client.login(token);
        this.isStarted = true;
    }

    getClient(): Client {
        return this.client;
    }

    getGeminiService(): GeminiService {
        return this.geminiService;
    }

    isReady(): boolean {
        return this.isStarted && !!this.client.user;
    }

    getUptime(): number {
        return this.client.uptime || 0;
    }
}