# MCP Currency Server

A small Model Context Protocol (MCP) server written in TypeScript. It lets AI apps like Claude Desktop look up live currency exchange rates by calling the free [Frankfurter](https://frankfurter.dev) REST API.

## Tools

| Tool | What it does |
|---|---|
| `get_exchange_rate` | Converts an amount between two currencies, e.g. 100 USD to CAD |
| `get_historical_rate` | Gets the rate between two currencies on a past date, e.g. USD to CAD on 2024-01-15 |
| `list_currencies` | Lists all supported currency codes |

## Setup

Requires Node.js 18 or later.

```bash
npm install
npm run build
```

## Testing with MCP Inspector

```bash
npm run inspect
```

This opens MCP Inspector in the browser. Click **Connect**, open **Tools**, then **List Tools**, and run `get_exchange_rate` with `from: USD`, `to: CAD`, `amount: 100`.

## Connecting to Claude Desktop

Add this to `claude_desktop_config.json` (Settings > Developer > Edit Config), using the full path to this folder:

```json
{
  "mcpServers": {
    "currency-rates": {
      "command": "node",
      "args": ["/FULL/PATH/TO/mcp-currency-server/build/index.js"]
    }
  }
}
```

Fully quit Claude Desktop (Cmd + Q), reopen it, and ask: *"Use my currency-rates tool to convert 500 USD to CAD."*

Result in Claude Desktop: `500 USD = 721.92 CAD (rate date: 2026-12-17)`

## Known limitation

The Frankfurter API only covers about 30 currencies published by the European Central Bank (for example USD, CAD, EUR, GBP, JPY). Currencies outside that list, such as NGN, return a 404 and the tool replies with a clear "Could not get the rate" message. Run `list_currencies` to see what is supported.

## Troubleshooting notes

- **Server won't connect:** MCP uses stdout to send messages, so anything printed with `console.log` breaks the connection. All logs here use `console.error`, which goes to stderr.
- **Invalid currency code:** the API returns a 404, and the tool passes back a clear error message instead of crashing.
- **Tool not showing in Claude:** check that the path in the config is absolute and points to `build/index.js`, then fully quit and reopen Claude Desktop.

## Screenshots

**Claude Desktop using the server.** An unsupported currency (NGN) returns a clear 404 message instead of crashing, and a supported pair (USD to CAD) returns the live rate.

![Claude Desktop calling the currency-rates MCP server](screenshots/claude-desktop.png)

For the full list of issues I hit while setting this up and how each was solved, see [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## About this project

I set this up to learn how MCP connects AI applications to external systems, from a support and testing point of view. The code, including the historical rate tool, was written with Claude. My part was the hands-on work: installing and running the server, testing every tool in MCP Inspector (including error cases), connecting it to Claude Desktop, working through each setup issue, and documenting them in [TROUBLESHOOTING.md](TROUBLESHOOTING.md).
