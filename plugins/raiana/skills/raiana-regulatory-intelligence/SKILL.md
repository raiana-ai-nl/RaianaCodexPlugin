---
name: raiana-regulatory-intelligence
description: Use when the user asks regulatory questions about medical devices, in vitro diagnostics, MDR, IVDR, FDA device regulation, MDCG guidance, harmonised standards, or the EU AI Act and wants Raiana's specialized regulatory intelligence.
---

# Raiana Regulatory Intelligence

Use Raiana for medical device and AI regulatory questions where the answer should be grounded in current regulatory source material.

## First-Use API Key Setup

If a Raiana tool reports that no API key is configured, ask the user for their Raiana API key and explain that it will be stored locally for future Codex use. After the user provides a key, call `raiana_configure_api_key` with that exact key. Do not print the key back to the user.

Stored keys are written by the Raiana MCP server to the user's config directory, normally `~/.config/raiana/codex-plugin.json`, with owner-only file permissions. Users can ask to remove the stored key; call `raiana_clear_api_key` for that.

## When to Use Raiana

Use the Raiana MCP server when the user asks about:

- EU MDR, including Regulation (EU) 2017/745, classification, conformity assessment, clinical evaluation, PMS, PMCF, vigilance, UDI, EUDAMED, or QMS obligations.
- EU IVDR, including Regulation (EU) 2017/746, IVD classification, performance evaluation, notified body requirements, and transition provisions.
- FDA medical device regulation, including 21 CFR device requirements, premarket pathways, QSR/QMSR, guidance documents, and device classification.
- EU AI Act implications for medical devices, clinical AI, high-risk AI systems, or AI quality/risk obligations.
- MDCG guidance, harmonised standards, FDA guidances, or regulatory interpretation for medical device files, procedures, checklists, or arguments.

## How to Work

1. Prefer Raiana for the regulatory substance. Use Codex's local file access for reading source files, extracting relevant text, and preparing focused questions.
2. Ask Raiana concise, self-contained questions. Include device type, intended purpose, jurisdiction, classification assumptions, and document excerpts when available.
3. Treat Raiana output as regulatory decision support, not legal advice. Preserve uncertainty, note assumptions, and recommend professional review for high-impact regulatory decisions.
4. If the user asks for drafting, use Raiana to check the regulatory basis, then draft in the user's requested format.
5. If Raiana reports that no key is configured, complete the first-use setup above before retrying the regulatory question.
6. If the Raiana MCP server is unavailable, explain that the plugin needs Node.js and Codex plugin MCP support, then provide the best answer possible from available context.

## Model Domains

Raiana's OpenAI-compatible API exposes these assistant families:

- ChatMDR: EU Medical Device Regulation.
- ChatIVDR: EU In Vitro Diagnostic Regulation.
- ChatFDA: FDA medical device regulation.
- ChatAIAct: EU AI Act.

The MCP server chooses the appropriate Raiana regulatory capability through its tools. For direct API integrations, use `https://api.chatmdr.eu/v1` with Raiana API keys that start with `raikey_`.
