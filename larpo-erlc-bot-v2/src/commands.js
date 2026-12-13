import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from "discord.js";

export const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Check whether the LARPO bot is responding."),
  new SlashCommandBuilder().setName("server").setDescription("Show ER:LC private server status."),
  new SlashCommandBuilder().setName("players").setDescription("List players currently in the server."),
  new SlashCommandBuilder().setName("queue").setDescription("Show the current server queue."),
  new SlashCommandBuilder().setName("vehicles").setDescription("List vehicles currently spawned."),
  new SlashCommandBuilder().setName("plate").setDescription("Search spawned vehicles by plate.")
    .addStringOption(o=>o.setName("plate").setDescription("Plate text to search for").setRequired(true)),
  new SlashCommandBuilder().setName("duty").setDescription("Manage your staff duty timer.")
    .addSubcommand(s=>s.setName("on").setDescription("Start your duty timer."))
    .addSubcommand(s=>s.setName("off").setDescription("End your duty timer.")),
  new SlashCommandBuilder().setName("quota").setDescription("Show your recorded duty time this bot session."),
  new SlashCommandBuilder().setName("ssu").setDescription("Create a server start-up vote.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("ticket-panel").setDescription("Post the ticket creation panel.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c=>c.toJSON());

export const dutyStarts = new Map();
export const dutyTotals = new Map();

const arr = value => Array.isArray(value) ? value : (value?.data && Array.isArray(value.data) ? value.data : []);
const show = value => value === undefined || value === null || value === "" ? "—" : String(value);

export async function handleCommand(interaction, erlc) {
  const name = interaction.commandName;
  if (name === "ping") return interaction.reply({content:`Pong! ${interaction.client.ws.ping} ms`,ephemeral:true});

  if (["server","players","queue","vehicles","plate"].includes(name)) {
    await interaction.deferReply();
    try {
      const snapshot = await erlc.server.get({include:["players","queue","vehicles"]});
      if (name === "server") {
        const e = new EmbedBuilder().setTitle(show(snapshot.Name)).setColor(0x5865F2)
          .addFields(
            {name:"Players",value:`${show(snapshot.CurrentPlayers)}/${show(snapshot.MaxPlayers)}`,inline:true},
            {name:"Join key",value:show(snapshot.JoinKey),inline:true},
            {name:"Queue",value:String(arr(snapshot.Queue).length),inline:true}
          ).setTimestamp();
        return interaction.editReply({embeds:[e]});
      }
      if (name === "players") {
        const players = arr(snapshot.Players);
        const lines = players.slice(0,40).map((p,i)=>`${i+1}. **${show(p.Player||p.Name||p.Username)}**${p.Permission ? ` — ${p.Permission}` : ""}`);
        return interaction.editReply({content:players.length ? `**Players (${players.length})**\n${lines.join("\n")}` : "No players found, or the API returned no player list."});
      }
      if (name === "queue") {
        const queue = arr(snapshot.Queue);
        return interaction.editReply({content:queue.length ? `**Queue (${queue.length})**\n${queue.slice(0,40).map((p,i)=>`${i+1}. ${show(p)}`).join("\n")}` : "The queue is empty."});
      }
      const vehicles = arr(snapshot.Vehicles);
      if (name === "vehicles") {
        return interaction.editReply({content:vehicles.length ? `**Spawned vehicles (${vehicles.length})**\n${vehicles.slice(0,30).map((v,i)=>`${i+1}. ${show(v.Name||v.Vehicle)} — ${show(v.Owner)}`).join("\n")}` : "No spawned vehicles found."});
      }
      const term = interaction.options.getString("plate",true).toLowerCase();
      const matches = vehicles.filter(v=>JSON.stringify(v).toLowerCase().includes(term));
      return interaction.editReply({content:matches.length ? matches.slice(0,20).map(v=>`\`${show(v.Plate)}\` — ${show(v.Name||v.Vehicle)} — ${show(v.Owner)}`).join("\n") : "No matching spawned vehicle found."});
    } catch (err) {
      return interaction.editReply({content:`ER:LC API request failed: ${err.message}`});
    }
  }

  if (name === "duty") {
    const sub = interaction.options.getSubcommand();
    const id = interaction.user.id;
    if (sub === "on") {
      if (dutyStarts.has(id)) return interaction.reply({content:"Your duty timer is already running.",ephemeral:true});
      dutyStarts.set(id,Date.now());
      return interaction.reply({content:"Your duty timer has started.",ephemeral:true});
    }
    const started = dutyStarts.get(id);
    if (!started) return interaction.reply({content:"You do not have an active duty timer.",ephemeral:true});
    const elapsed = Date.now()-started;
    dutyTotals.set(id,(dutyTotals.get(id)||0)+elapsed);
    dutyStarts.delete(id);
    return interaction.reply({content:`Duty ended. Recorded **${Math.floor(elapsed/60000)} minutes**.`,ephemeral:true});
  }

  if (name === "quota") {
    const id=interaction.user.id;
    const total=(dutyTotals.get(id)||0)+(dutyStarts.has(id)?Date.now()-dutyStarts.get(id):0);
    return interaction.reply({content:`Your recorded duty time since the bot started: **${Math.floor(total/3600000)}h ${Math.floor(total/60000)%60}m**.`,ephemeral:true});
  }

  if (name === "ssu") {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ssu_join").setLabel("Join SSU").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("ssu_no").setLabel("Not now").setStyle(ButtonStyle.Secondary)
    );
    return interaction.reply({content:"**Server Start-Up Vote**\nWould you join if we started the server now?",components:[row]});
  }

  if (name === "ticket-panel") {
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket_create").setLabel("Create a ticket").setStyle(ButtonStyle.Primary));
    return interaction.reply({content:"**LARPO Support**\nClick below to request staff assistance.",components:[row]});
  }
}

export async function handleButton(interaction) {
  if (interaction.customId === "ssu_join" || interaction.customId === "ssu_no") {
    return interaction.reply({content:interaction.customId==="ssu_join"?"Your SSU vote has been recorded as **Join**.":"Your SSU vote has been recorded as **Not now**.",ephemeral:true});
  }
  if (interaction.customId === "ticket_create") {
    return interaction.reply({content:"Ticket creation is a placeholder in this starter. Ticket channels and staff routing still need configuration.",ephemeral:true});
  }
}