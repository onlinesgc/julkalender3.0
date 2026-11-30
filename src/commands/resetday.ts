import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { Command } from "../interfaces/Command";
import { getUserByDiscordId } from "../models/UserModel";

export class ResetDayCommand implements Command {
    name = "resetday";
    description = "Reset day for u";
    ephemeral = false;
    defer = true;
    data = new SlashCommandBuilder()
        .setName(this.name)
        .setDescription(this.description)
        .setDefaultMemberPermissions(0)
        .addIntegerOption(opt => opt.setName("dag").setDescription("Dagen du vill reseta").setRequired(true))
        .addUserOption(opt => opt.setName("user").setDescription("Om du vill reseta någon annan").setRequired(false));

    async execute(interaction: ChatInputCommandInteraction) {
        const day = interaction.options.getInteger("dag", true);
        let discordUser = interaction.options.getUser("user", false)
        if (!discordUser) {
            discordUser = interaction.user;
        }
        const user = await getUserByDiscordId(discordUser.id);
        if (!user) return;
        if(!user.days) return
        user.days = user?.days.filter(i => !(day == i))
        user.save()
        interaction.editReply("Resta dagen")
    }
}
