# Workato MCP (local)

Read-only MCP server for Workato Developer API research in Cursor.

## Prerequisites

- **Node.js 18+** ([nodejs.org](https://nodejs.org)) — Node 22.12+ recommended for `--use-system-ca` support
- **Workato Developer API token** with read access to Recipes, Folders, Connections, and Jobs  
  Create in Workato: **Settings → API platform → API client** (or **Settings → API Keys**)

## Quick start

1. **Unzip** this folder anywhere on your machine (e.g. `C:\Tools\workato-mcp` or `~/tools/workato-mcp`).

2. **Install dependencies and build:**

```bash
cd workato-mcp
npm install
npm run build
```

3. **Configure your token** — copy `.env.example` to `.env`:

```
WORKATO_API_TOKEN=your-test-qa-api-client-token
WORKATO_DEV_API_TOKEN=your-dev-api-client-token
WORKATO_API_BASE_URL=https://www.workato.com/api
```

Each Workato **API client** is scoped to one environment (TEST, DEV, etc.). This MCP uses one server and selects the token via the optional `environment` argument on every tool (`test` default, `dev` for development).

4. **Add to Cursor MCP config**

   Merge into **project** `.cursor/mcp.json` or **user** `~/.cursor/mcp.json` (see `mcp.json.example`).

   Replace `ABSOLUTE_PATH_TO` with the full path where you unzipped this folder.

   **Windows example:**

```json
{
  "mcpServers": {
    "Workato MCP": {
      "command": "node",
      "args": ["--use-system-ca", "C:\\Tools\\workato-mcp\\dist\\index.js"],
      "env": {
        "WORKATO_API_TOKEN": "your-token-here",
        "WORKATO_API_BASE_URL": "https://www.workato.com/api"
      }
    }
  }
}
```

   **macOS / Linux example:**

```json
{
  "mcpServers": {
    "Workato MCP": {
      "command": "node",
      "args": ["--use-system-ca", "/Users/you/tools/workato-mcp/dist/index.js"],
      "env": {
        "WORKATO_API_TOKEN": "your-token-here",
        "WORKATO_API_BASE_URL": "https://www.workato.com/api"
      }
    }
  }
}
```

> **Important:** The `--use-system-ca` flag (Node 22.12+) tells Node.js to trust your OS certificate store. Without it, corporate proxies or certain network configurations cause `fetch failed` / `UNABLE_TO_VERIFY_LEAF_SIGNATURE` errors.

5. **Reload MCP** — Cursor **Settings → MCP →** refresh **Workato MCP**, or run **Developer: Reload Window**.

6. **Verify** — MCP output should show `workato-recipes MCP server running on stdio` (stderr is normal; not an error).

## Available tools

| Tool | Description |
|------|-------------|
| `workato_list_recipes` | List recipes (folder, running status, date filters) |
| `workato_get_recipe` | Full recipe details including steps/code |
| `workato_list_folders` | List folders, optionally by parent |
| `workato_list_projects` | List top-level projects |
| `workato_list_recipe_jobs` | Job history for a recipe |
| `workato_search_recipes` | Search recipes by keyword |
| `workato_get_connections` | List connections and auth status |

All tools accept optional `environment`: `test` (QA, default) or `dev`. PROD is not exposed through this MCP.

## Example prompts in Cursor

- "List all Workato projects in dev"
- "Show me the steps for recipe 67890"
- "Which recipes failed in the last 24 hours?"
- "List all disconnected Workato connections"

## Data center URLs

| Region | `WORKATO_API_BASE_URL` |
|--------|------------------------|
| US | `https://www.workato.com/api` |
| EU | `https://app.eu.workato.com/api` |
| JP | `https://app.jp.workato.com/api` |
| SG | `https://app.sg.workato.com/api` |
| AU | `https://app.au.workato.com/api` |

## Troubleshooting

| Issue | What to try |
|-------|-------------|
| `fetch failed` / `UNABLE_TO_VERIFY_LEAF_SIGNATURE` | Add `"--use-system-ca"` as the first arg before the script path in `mcp.json` (requires Node 22.12+). This tells Node to trust the OS certificate store instead of its bundled CAs. |
| MCP shows green but agent gets `fetch failed` | Reload MCP or reload Cursor window. If still failing, check the TLS fix above. |
| `WORKATO_API_TOKEN is required` | Set TEST/QA token in `env` block in `mcp.json` or in `.env` |
| `WORKATO_DEV_API_TOKEN is required` | Create a DEV API client in Workato and set `WORKATO_DEV_API_TOKEN` before calling with `environment=dev` |
| API 401 Unauthorized | Regenerate token in Workato and update config |
| `node` not found | Install Node.js and restart Cursor |

## Security

- **Never commit or share** your `.env` file or token.
- This server is **read-only** (no recipe start/stop/edit via these tools).
- Each colleague needs their **own** Workato Developer API token.

## Cursor Cloud Automations

### Agents Window / Cloud Agents on this repo

This repo includes `.cursor/mcp.json` (runs `node dist/index.js`) and `.cursor/environment.json` (`npm ci && npm run build`). Hosted Cloud cannot use Windows laptop paths or a laptop `.env`.

1. In the Cloud environment for **gemunah-cyber/liveu-workato-mcp**, add secrets: `WORKATO_API_TOKEN`, optional `WORKATO_DEV_API_TOKEN`, `WORKATO_API_BASE_URL` = `https://www.workato.com/api`.
2. Save so a **Build** runs (install compiles `dist/`).
3. Start a **new** Cloud agent (old sessions keep the old MCP set).
4. In Customize, use the **Local** Workato row on this PC; the **Cloud** row needs those secrets on the Cloud environment, not GitHub Packages `npx`.

Webhook automations still need MCP registered on [cursor.com](https://cursor.com) → **Integrations / MCP**, then enabled under **Add Tool or MCP**. Cloud cannot use Windows paths like `c:\Users\...\dist\index.js`. Alternatives:

### Option A — GitHub Packages (`npx`, automations)

1. **Create a private repo** (e.g. `liveu/workato-mcp`) and push this folder.
2. **Update `package.json`**: set `repository.url` to your repo; keep `"name": "@gemunah-cyber/workato-mcp"` (scope must match GitHub org/user).
3. **Build and publish** (one-time auth — see [GitHub Packages npm docs](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)):

```bash
cd tools/workato-mcp
npm install
npm run build
npm login --registry=https://npm.pkg.github.com
npm publish
```

4. **On cursor.com MCP dashboard**, add a **custom stdio MCP**:

| Field | Value |
|-------|--------|
| Name | `Workato MCP` |
| Command | `npx` |
| Args | `["-y", "@gemunah-cyber/workato-mcp"]` |
| Env | `WORKATO_API_TOKEN` = TEST/QA API client token (literal) |
| Env | `WORKATO_DEV_API_TOKEN` = DEV API client token (optional until you use `environment=dev`) |
| Env | `WORKATO_API_BASE_URL` = `https://www.workato.com/api` |

If the package is private, also add env `NODE_AUTH_TOKEN` = a GitHub PAT with `read:packages` (same org as the package).

5. **In the automation editor**, enable **Workato MCP** under tools (account MCPs are not auto-included).

### Option B — Public npm (simplest if you can publish publicly)

Use package name `@your-scope/workato-mcp` or an unscoped unique name on [npmjs.com](https://www.npmjs.com). Same dashboard config as Option A, without `NODE_AUTH_TOKEN`.

### Option C — HTTP host (recommended for Cursor Cloud)

Run the server behind **Streamable HTTP** and register the URL on Cursor as an **HTTP MCP**. No `npx`, no GitHub npm token.

Full walkthrough: **[`docs/workato-mcp-http-cursor-setup.md`](../../docs/workato-mcp-http-cursor-setup.md)** (Railway deploy + Cursor config).

Quick start:

```bash
npm run build
npm run start:http   # needs WORKATO_API_TOKEN + MCP_API_KEY in .env
```

Cursor config: URL `https://YOUR-HOST/mcp`, header `Authorization: Bearer YOUR_MCP_API_KEY`.

### Verify cloud MCP

After saving on the dashboard, open your LUMIS automation → **Add Tool or MCP** → confirm **Workato MCP** appears and is enabled. Trigger a test webhook on a bug whose **System** includes Workato; the agent should call `workato_search_recipes` or similar without `fetch failed` / missing-tool errors.
