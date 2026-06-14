#!/usr/bin/env node

import { mkdir, readFile, writeFile, chmod, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { createInterface } from "node:readline";

const API_BASE_URL = "https://api.chatmdr.eu/v1";
const CONFIG_PATH = join(
  process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
  "raiana",
  "codex-plugin.json"
);

const MODELS = {
  mdr: "chatmdr-smart-openai",
  ivdr: "chativdr-smart-openai",
  fda: "chatfda-smart-openai",
  ai_act: "chataiact-smart-openai",
  auto: "chatmdr-smart-openai",
};

const tools = [
  {
    name: "raiana_configure_api_key",
    description:
      "Store a Raiana API key for future Codex use. Use this when Raiana has not been configured yet or the user wants to replace the key.",
    inputSchema: {
      type: "object",
      properties: {
        apiKey: {
          type: "string",
          description: "Raiana API key. It should start with raikey_.",
        },
      },
      required: ["apiKey"],
      additionalProperties: false,
    },
  },
  {
    name: "raiana_ask",
    description:
      "Ask Raiana a regulatory question about MDR, IVDR, FDA medical device regulation, or the EU AI Act.",
    inputSchema: {
      type: "object",
      properties: {
        question: {
          type: "string",
          description: "Self-contained regulatory question to ask Raiana.",
        },
        domain: {
          type: "string",
          enum: ["auto", "mdr", "ivdr", "fda", "ai_act"],
          description: "Regulatory domain. Use auto when uncertain.",
          default: "auto",
        },
      },
      required: ["question"],
      additionalProperties: false,
    },
  },
  {
    name: "raiana_clear_api_key",
    description: "Remove the stored Raiana API key from this machine.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function result(id, value) {
  send({ jsonrpc: "2.0", id, result: value });
}

function error(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function readApiKey() {
  if (process.env.RAIANA_API_KEY) {
    return process.env.RAIANA_API_KEY;
  }
  if (process.env.CHATMDR_API_KEY) {
    return process.env.CHATMDR_API_KEY;
  }
  try {
    const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
    return typeof config.apiKey === "string" ? config.apiKey : "";
  } catch {
    return "";
  }
}

function validateApiKey(apiKey) {
  if (typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error(
      "No Raiana API key is configured. Ask the user for their Raiana API key, then call raiana_configure_api_key to store it locally for future use."
    );
  }
  if (!apiKey.startsWith("raikey_")) {
    throw new Error("Raiana API keys should start with raikey_.");
  }
  return apiKey.trim();
}

async function configureApiKey(apiKey) {
  const validated = validateApiKey(apiKey);
  await mkdir(dirname(CONFIG_PATH), { recursive: true });
  await writeFile(
    CONFIG_PATH,
    `${JSON.stringify({ apiKey: validated }, null, 2)}\n`,
    { mode: 0o600 }
  );
  await chmod(CONFIG_PATH, 0o600);
}

async function clearApiKey() {
  try {
    await unlink(CONFIG_PATH);
  } catch (err) {
    if (err?.code !== "ENOENT") {
      throw err;
    }
  }
}

function inferDomain(question) {
  const text = question.toLowerCase();
  if (text.includes("ivdr") || text.includes("in vitro") || text.includes("ivd")) {
    return "ivdr";
  }
  if (text.includes("fda") || text.includes("510(k)") || text.includes("21 cfr")) {
    return "fda";
  }
  if (text.includes("ai act") || text.includes("high-risk ai")) {
    return "ai_act";
  }
  return "mdr";
}

async function askRaiana({ question, domain = "auto" }) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question must be a non-empty string.");
  }

  const apiKey = validateApiKey(await readApiKey());
  const selectedDomain = domain === "auto" ? inferDomain(question) : domain;
  const model = MODELS[selectedDomain] || MODELS.auto;

  const response = await fetch(`${API_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are Raiana, a regulatory intelligence assistant. Provide practical regulatory decision support and cite the regulatory basis when available.",
        },
        { role: "user", content: question },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Raiana API returned ${response.status}: ${body.slice(0, 500)}`);
  }

  const payload = await response.json();
  const answer = payload?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Raiana API response did not include an assistant message.");
  }

  return {
    content: [
      {
        type: "text",
        text: answer,
      },
    ],
  };
}

async function handleRequest(message) {
  const { id, method, params = {} } = message;

  if (method === "initialize") {
    result(id, {
      protocolVersion: params.protocolVersion || "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "raiana", version: "0.2.0" },
    });
    return;
  }

  if (method === "notifications/initialized") {
    return;
  }

  if (method === "tools/list") {
    result(id, { tools });
    return;
  }

  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments || {};
    try {
      if (name === "raiana_configure_api_key") {
        await configureApiKey(args.apiKey);
        result(id, {
          content: [
            {
              type: "text",
              text: `Raiana API key stored for future use at ${CONFIG_PATH}.`,
            },
          ],
        });
        return;
      }
      if (name === "raiana_clear_api_key") {
        await clearApiKey();
        result(id, {
          content: [{ type: "text", text: "Stored Raiana API key removed." }],
        });
        return;
      }
      if (name === "raiana_ask") {
        result(id, await askRaiana(args));
        return;
      }
      error(id, -32601, `Unknown tool: ${name}`);
    } catch (err) {
      result(id, {
        isError: true,
        content: [
          {
            type: "text",
            text: err instanceof Error ? err.message : String(err),
          },
        ],
      });
    }
    return;
  }

  error(id, -32601, `Unsupported method: ${method}`);
}

const rl = createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  if (!line.trim()) {
    return;
  }
  try {
    await handleRequest(JSON.parse(line));
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32700,
        message: err instanceof Error ? err.message : String(err),
      },
    });
  }
});
