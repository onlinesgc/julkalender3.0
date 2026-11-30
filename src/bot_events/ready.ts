import { Client, Guild, GuildTextBasedChannel, REST, Routes } from "discord.js";
import { Event } from "../interfaces/Event";
import { BotClient } from "..";
import mongoose from "mongoose";
import { createClient, getClientById } from "../models/ClientModel";
import { getDay } from "../models/DayModel";
import { SendDayCommand } from "../commands/sendDay";

// Default connection string for a local MongoDB (used when MONGODB_URI is unset/blank).
const DEFAULT_MONGODB_URI = "mongodb://127.0.0.1:27017/julkalender";

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorMessage(err: unknown): string {
    const msg = err instanceof Error ? err.message : String(err);
    // Error messages from the driver can echo a connection string; strip credentials.
    return redactMongoUri(msg);
}

function redactMongoUri(uri: string): string {
    return uri.replace(/(mongodb(?:\+srv)?:\/\/)([^@/]+)@/i, "$1***@");
}

function sanitizeInt(value: string | undefined, fallback: number, min = 1): number {
    const n = Number(value);
    return Number.isFinite(n) && n >= min ? Math.floor(n) : fallback;
}

export class Ready implements Event {
    async runEvent(client: Client){
        console.log(`${client.user?.username} is online! ` + `Hosting ${client.users.cache.size} users, ` + `in ${client.channels.cache.size} ` +`channels of ${client.guilds.cache.size} guilds.`);
        await this.loadCommands(client as BotClient);
        await this.connectToDatabase();

        const clientData = await getClientById(client.user!.id);
        if(!clientData){
            console.log("No client data found, creating new entry in database.");
            await createClient(client.user!.id);
        }
        this.startTimeInterval(client as BotClient);
    }

    private async loadCommands(client: BotClient){
        const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN!);
        const debug = process.env.DEBUG === 'true';
        let routeFunc;
        if(debug){
            routeFunc = Routes.applicationGuildCommands(client.user?.id!, '813844220694757447')
        }else{
            routeFunc = Routes.applicationCommands(client.user?.id!);
        }

        await rest.put(routeFunc, { body: client.commandArray }).catch(console.error);
    }

    private async connectToDatabase(){
        // Works with BOTH:
        //  - hosted MongoDB Atlas (mongodb+srv://user:pass@cluster.../db) from MongoDB team, AND
        //  - a local MongoDB (mongodb://localhost:27017/db or mongodb://127.0.0.1:27017/db).
        // If MONGODB_URI is unset/blank we default to a local MongoDB on localhost.
        const mongoUri = (process.env.MONGODB_URI ?? "").trim() || DEFAULT_MONGODB_URI;

        // Retry a few times so a local MongoDB that is still starting up doesn't crash the bot.
        const maxAttempts = sanitizeInt(process.env.MONGODB_CONNECT_RETRIES, 5);
        const retryDelayMs = sanitizeInt(process.env.MONGODB_CONNECT_RETRY_DELAY_MS, 2000, 0);

        let lastError: unknown;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await mongoose.connect(mongoUri);
                console.log(`Connected to MongoDB at ${redactMongoUri(mongoUri)}`);
                return;
            } catch (err) {
                lastError = err;
                console.warn(
                    `MongoDB connection attempt ${attempt}/${maxAttempts} failed: ${errorMessage(err)}`
                );
                // Make sure a failed attempt doesn't leave mongoose in a "connecting" state.
                await mongoose.disconnect().catch(() => undefined);
                if (attempt < maxAttempts) {
                    await sleep(retryDelayMs);
                }
            }
        }

        throw new Error(
            `Could not connect to MongoDB at ${redactMongoUri(mongoUri)} after ${maxAttempts} attempts: ${errorMessage(lastError)}`
        );
    }

    private async startTimeInterval(client: BotClient){
        setInterval(async () => {
            const day = new Date().getDate();
            const month = new Date().getMonth() + 1;
            if(month !== 12) return;
            const hour = new Date().getHours();
            const dayData = await getDay(day);
            if(dayData && !dayData.hasSentAuto && hour >= 8){
                const channelId = (await getClientById(client.user!.id))?.adventchannel;
                if(!channelId) return;
                const channel = await client.channels.fetch(channelId);
                if(!channel || !channel.isTextBased()) return;
                new SendDayCommand().sendDay(channel as GuildTextBasedChannel, day, client.user!.id);
                dayData.hasSentAuto = true;
                await dayData.save();
            }

        }, 1000*10);
    }
}
