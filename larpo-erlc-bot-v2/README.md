# LARPO ER:LC Discord Bot — Railway v2

This is a clean starter focused on reliable Railway startup and automatic Discord slash-command registration.

## Railway setup

Create a Railway project and deploy this folder from GitHub. Add these Variables to the bot service:

| Variable | Value |
|---|---|
| `DISCORD_TOKEN` | Bot token from Discord Developer Portal |
| `CLIENT_ID` | Application ID from General Information |
| `GUILD_ID` | Your Discord server ID |
| `ERLC_SERVER_KEY` | ER:LC private server API key |
| `POLL_INTERVAL_SECONDS` | Optional; currently reserved |
| `PORT` | Railway provides this automatically |

Add a Railway PostgreSQL database only if you later add persistent records. This version does not require a database.

## Deploy

- Build command: leave blank / Railway automatic Node install.
- Start command: `npm start`
- Node version: 20.8 or newer (Node 22 recommended).

On every successful Discord login, the bot automatically registers its guild slash commands. Watch the logs for:

`Successfully registered 9 guild slash commands for guild ...`

If registration fails, logs show `SLASH COMMAND REGISTRATION FAILED` with the Discord error.

## Commands

- `/ping`
- `/server`
- `/players`
- `/queue`
- `/vehicles`
- `/plate`
- `/duty on`
- `/duty off`
- `/quota`
- `/ssu`
- `/ticket-panel`

There are 10 top-level slash commands; `/duty` has two subcommands.

## Important limitations

This is a functional starter, not the complete management suite. Duty records are in memory and reset when Railway restarts. SSU buttons currently acknowledge votes but do not maintain a live tally. Ticket panel is a placeholder. Join/leave and kill-log polling, staff quotas stored persistently, moderation, applications, ticket channel workflows, and a full dashboard are not included yet.

The ER:LC client uses the documented v4 API (`ErlcClient`, `server.get({include})`). The Server-Key is a powerful secret; never share it or commit it to GitHub.

## Local syntax check

`npm install`
`npm run check`
`npm start`
