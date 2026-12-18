import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Free public API, no key needed. Docs: https://frankfurter.dev
const API_BASE = "https://api.frankfurter.app";

const server = new McpServer({
  name: "currency-rates",
  version: "1.0.0",
});

// Helper: call the API and turn HTTP problems into clear error messages
async function callApi(path: string): Promise<any> {
  const url = `${API_BASE}${path}`;
  console.error(`[request] GET ${url}`); // logs go to stderr, never stdout (stdout is used by MCP)

  const response = await fetch(url);
  console.error(`[response] ${response.status} ${response.statusText}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`API returned ${response.status}: ${body}`);
  }
  return response.json();
}

// Tool 1: convert an amount from one currency to another
server.registerTool(
  "get_exchange_rate",
  {
    title: "Get exchange rate",
    description:
      "Get the latest exchange rate between two currencies and convert an amount. Use 3-letter codes like USD, CAD, NGN, EUR.",
    inputSchema: {
      from: z.string().length(3).describe("Currency to convert from, e.g. USD"),
      to: z.string().length(3).describe("Currency to convert to, e.g. CAD"),
      amount: z.number().positive().default(1).describe("Amount to convert"),
    },
  },
  async ({ from, to, amount }) => {
    try {
      const data = await callApi(
        `/latest?amount=${amount}&from=${from.toUpperCase()}&to=${to.toUpperCase()}`
      );
      const converted = data.rates[to.toUpperCase()];
      return {
        content: [
          {
            type: "text",
            text: `${amount} ${data.base} = ${converted} ${to.toUpperCase()} (rate date: ${data.date})`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Could not get the rate. ${(error as Error).message}` }],
      };
    }
  }
);

// Tool 2: list the currencies the API supports
server.registerTool(
  "list_currencies",
  {
    title: "List currencies",
    description: "List all supported currency codes and their names.",
    inputSchema: {},
  },
  async () => {
    try {
      const data = await callApi("/currencies");
      const lines = Object.entries(data).map(([code, name]) => `${code}: ${name}`);
      return { content: [{ type: "text", text: lines.join("\n") }] };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Could not list currencies. ${(error as Error).message}` }],
      };
    }
  }
);

// Start the server over stdio so Claude Desktop or MCP Inspector can connect

// Tool 3: get the exchange rate on a past date
server.registerTool(
  "get_historical_rate",
  {
    title: "Get historical rate",
    description: "Get the exchange rate between two currencies on a past date (YYYY-MM-DD).",
    inputSchema: {
      date: z.string().describe("Date like 2024-01-15"),
      from: z.string().length(3).describe("Currency to convert from, e.g. USD"),
      to: z.string().length(3).describe("Currency to convert to, e.g. CAD"),
    },
  },
  async ({ date, from, to }) => {
    try {
      const data = await callApi(`/${date}?from=${from.toUpperCase()}&to=${to.toUpperCase()}`);
      return {
        content: [{ type: "text", text: `On ${data.date}, 1 ${data.base} = ${data.rates[to.toUpperCase()]} ${to.toUpperCase()}` }],
      };
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: `Could not get the rate. ${(error as Error).message}` }] };
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("currency-rates MCP server running on stdio");
