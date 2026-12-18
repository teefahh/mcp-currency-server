# Troubleshooting

Issues I ran into while building, testing and connecting this MCP server to Claude Desktop, and how each one was resolved. Written the way I would document a support case: what was seen, the cause, and the fix.

## Quick checklist

If the server isn't working in Claude Desktop, check these in order:

1. Run `npm run build`, and confirm `build/index.js` exists.
2. Test the server in MCP Inspector (`npm run inspect`) before involving Claude Desktop.
3. Confirm `claude_desktop_config.json` is saved and contains the `mcpServers` block.
4. Fully quit Claude Desktop (Cmd + Q), then reopen it. Closing the window is not enough.
5. Check **Settings → Desktop app → Extensions → Local MCP servers**. The server should be listed.
6. Allow any macOS permission pop-ups for `node`.
7. Ask for the tool by name, for example *"Use my currency-rates tool to…"*

## Issues and fixes

### 1. Security warning during install
- **Seen:** `npm install` reported "1 high severity vulnerability" and suggested `npm audit fix --force`.
- **Cause:** A nested dependency has a published advisory.
- **Fix:** Did not run `--force`, because it can apply breaking upgrades. `npm audit fix` applies only safe updates.

### 2. Could not connect the server to Claude on the web
- **Seen:** No way to add a local server in claude.ai.
- **Cause:** Local stdio MCP servers run on your own machine, so they work with the Claude Desktop app, not the web version.
- **Fix:** Used Claude Desktop.

### 3. Config file already contained app settings
- **Seen:** `claude_desktop_config.json` already had `preferences` and other keys.
- **Cause:** Claude Desktop stores its own settings in the same file.
- **Fix:** Backed up the file first, then added the `mcpServers` block at the top without replacing anything, keeping the comma after it so the JSON stayed valid.

```bash
cp ~/Library/Application\ Support/Claude/claude_desktop_config.json ~/Desktop/claude_config_backup.json
```

### 4. Risk of Claude Desktop not finding Node
- **Seen:** The Inspector log showed Node at `/usr/local/bin/node`.
- **Cause:** Desktop apps don't always load the same PATH as Terminal, so `"command": "node"` can fail.
- **Fix:** Used the absolute path `"/usr/local/bin/node"` (find yours with `which node`).

### 5. Claude answered with a web search instead of the tool
- **Seen:** Asked a conversion question and the reply said "Searched the web". **Settings → Desktop app → Extensions** showed "No servers added".
- **Cause:** The config was saved and correct, but Claude Desktop had not been fully restarted, so it never read the new config.
- **Fix:** Quit with Cmd + Q (confirmed no dot under the Dock icon), checked the config was still intact, then reopened the app.

### 6. macOS permission pop-up on launch
- **Seen:** "node would like to access files in your Downloads folder."
- **Cause:** macOS privacy protection. The project lives in Downloads, and Node needs permission to read it.
- **Fix:** Clicked **Allow**. If a user clicks Don't Allow, the server fails silently. Fix it in **System Settings → Privacy & Security → Files and Folders**, or move the project out of Downloads.

### 7. Tool worked, but USD to NGN failed
- **Seen:** Claude showed "Used Currency-rates", checked `list_currencies`, and reported a 404 "not found" for NGN.
- **Cause:** Not a bug. The Frankfurter API only covers about 30 currencies published by the European Central Bank, and NGN isn't one of them.
- **Fix:** Error handling worked as designed: a clear message, no crash. Documented the limitation in the README and confirmed with a supported pair: `500 USD = 721.92 CAD`.

## Debugging tips

- **Logs must go to stderr.** MCP uses stdout for its JSON-RPC messages, so any `console.log` breaks the connection. This server uses `console.error` for all logging.
- **Test in MCP Inspector first.** It separates "my server is broken" from "the client isn't loading it".
- **Read the status code.** 404 means the resource or currency doesn't exist, 429 means rate limited, and 5xx means the API itself is having problems.
