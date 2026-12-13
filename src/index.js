import "dotenv/config";
import express from "express";
import { Client, GatewayIntentBits, REST, Routes, Events } from "discord.js";
import { commands, handleCommand, handleButton } from "./commands.js";
import { createErlcClient } from "./erlc.js";

const required = ["DISCORD_TOKEN","CLIENT_ID","GUILD_ID"];
const missing = required.filter(k=>!process.env[k]);
if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);

const client = new Client({intents:[GatewayIntentBits.Guilds]});
const erlc = createErlcClient();

async function registerGuildCommands() {
  const rest = new REST({version:"10"}).setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID,process.env.GUILD_ID),{body:commands});
  console.log(`Successfully registered ${commands.length} guild slash commands for guild ${process.env.GUILD_ID}.`);
}

client.once(Events.ClientReady, async ready => {
  console.log(`Logged in as ${ready.user.tag}`);
  try { await registerGuildCommands(); }
  catch (error) { console.error("SLASH COMMAND REGISTRATION FAILED:",error); }
  if (!erlc) console.warn("ERLC_SERVER_KEY is missing; ER:LC commands will not work until configured.");
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (["server","players","queue","vehicles","plate"].includes(interaction.commandName) && !erlc) {
        return interaction.reply({content:"ER:LC_SERVER_KEY is not configured in Railway Variables.",ephemeral:true});
      }
      await handleCommand(interaction,erlc);
    } else if (interaction.isButton()) {
      await handleButton(interaction);
    }
  } catch (error) {
    console.error("Interaction error:",error);
    const payload={content:"Something went wrong while handling that interaction.",ephemeral:true};
    if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(()=>{});
    else await interaction.reply(payload).catch(()=>{});
  }
});

const app=express();
app.get("/",(_req,res)=>res.status(200).send("LARPO ER:LC Discord bot is running."));
app.get("/healthz",(_req,res)=>res.status(200).json({ok:true,discord:client.isReady()}));
const port=Number(process.env.PORT||3000);
app.listen(port,"0.0.0.0",()=>console.log(`Health server listening on ${port}`));

await client.login(process.env.DISCORD_TOKEN);