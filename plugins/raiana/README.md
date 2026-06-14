# Raiana Codex Plugin

This plugin connects Codex to Raiana regulatory intelligence through a local MCP server that calls the Raiana OpenAI-compatible API at `https://api.chatmdr.eu/v1`.

Raiana provides OpenAI-compatible regulatory assistants for MDR, IVDR, FDA medical device regulation, and the EU AI Act. The API documentation is at <https://raiana.ai/raiana-api/> and the MCP/Claude setup page is at <https://raiana.ai/mcp-server/>.

## What It Includes

- `.codex-plugin/plugin.json`: Codex plugin manifest.
- `.mcp.json`: Registers the local `raiana` MCP server with Codex.
- `scripts/raiana-mcp-server.mjs`: Provides Raiana MCP tools, asks for first-use configuration, stores the user's API key locally, and calls the Raiana API.
- `skills/raiana-regulatory-intelligence/SKILL.md`: Teaches Codex when and how to use Raiana for regulatory questions.

## Requirements

- Codex with plugin support.
- Node.js 18 or newer available on `PATH`.
- A Raiana API key from the Raiana portal. Keys start with `raikey_`.

## Developer Installation From This Repository

From the repository root:

```bash
codex plugin marketplace add "$(pwd)"
codex plugin add raiana@raiana-local
```

Start a new Codex thread after installing so Codex loads the new skill and MCP server. On first use, ask a Raiana question. Codex will ask for the user's Raiana API key and store it locally for future use.

If you do not use a marketplace file, you can still test the MCP server directly:

```bash
cd plugins/raiana
node ./scripts/raiana-mcp-server.mjs
```

That command starts an MCP stdio process and will wait for an MCP client.

## End-User Installation After Hosting

Once this plugin is hosted on your website, publish a downloadable bundle that contains:

- `marketplace.json`
- `plugins/raiana/`

The hosted `marketplace.json` should expose the plugin under a stable marketplace name, for example `raiana`, and should use `policy.authentication: "ON_USE"` so key setup happens only when the user first asks Raiana a question.

Recommended website copy:

```text
1. Click Download Raiana for Codex.
2. Unzip the downloaded file.
3. Add the unzipped folder as a Codex plugin marketplace.
4. Install the Raiana plugin from that marketplace.
5. Start a new Codex thread and ask Raiana a regulatory question.
6. Paste your Raiana API key when Codex asks. Codex stores it locally for future use.
```

Expanded installation copy for the website:

```text
After downloading Raiana for Codex, unzip the file. The unzipped folder contains a `marketplace.json` file and a `plugins/raiana` folder. Keep those together.

In Codex, add the unzipped folder as a plugin marketplace. If you use the command line, run:

  codex plugin marketplace add "/path/to/unzipped/raiana-codex-plugin"
  codex plugin add raiana@raiana-local

If your Codex app shows a plugin marketplace picker, choose the unzipped folder that contains `marketplace.json`. Do not double-click the zip file or drag the zip file onto Codex unless your Codex app explicitly offers that workflow.

After installation, start a new Codex thread and ask a Raiana regulatory question. Codex will ask for your Raiana API key the first time Raiana is used and will store it locally for future use.
```

For CLI users, give instructions in this shape:

```bash
codex plugin marketplace add "https://download.raiana.ai/codex/marketplace.json"
codex plugin add raiana@raiana
```

Users should then start a new Codex thread and ask something like:

```text
Ask Raiana which device classes exist under IVDR and what defines them.
```

On first use, Codex will ask the user for their Raiana API key, call the plugin's `raiana_configure_api_key` tool, and store the key locally for future use. Users do not need to export environment variables.

## Environment Variables

- No environment variables are required for normal users.
- `RAIANA_API_KEY`: Optional developer override. If set, this takes precedence over the stored key.
- `CHATMDR_API_KEY`: Optional backward-compatible developer override.

Stored keys are written to the user's config directory, normally `~/.config/raiana/codex-plugin.json`, with owner-only file permissions. Do not commit API keys, place them in plugin files, or expose them in client-side code.

Users can remove the stored key by asking Codex to clear the Raiana API key.

## Direct OpenAI-Compatible API Reference

For non-MCP integrations, use:

- Base URL: `https://api.chatmdr.eu/v1`
- Chat completions endpoint: `POST /v1/chat/completions`
- Models include `chatmdr-fast-openai`, `chatmdr-smart-openai`, `chativdr-fast-openai`, `chativdr-smart-openai`, `chatfda-fast-openai`, `chatfda-smart-openai`, `chataiact-fast-openai`, and `chataiact-smart-openai`.

The API supports text chat completions and model listing. It does not support streaming, tool calls, structured outputs, or multimodal input.
