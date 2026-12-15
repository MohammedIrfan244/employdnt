#!/usr/bin/env node
import { execFile } from "node:child_process";
import readline from "node:readline";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const CLI_PATH = "D:\\myprojects\\employdnt\\scripts\\employdnt-cli.mjs";

const STAGES = [
  "Potential",
  "Outreached",
  "Scoping",
  "Contract",
  "Build",
  "Test",
  "Launch",
  "Post-launch",
];

const LEAD_SOURCES = [
  "LinkedIn",
  "Google Maps",
  "Website",
  "Referral",
  "Cold Email",
  "Upwork",
  "Twitter/X",
  "Other",
];

const TOOLS = [
  {
    name: "employdnt_server_status",
    description: "Check whether the Employdnt CRM server is running on port 3008.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_list",
    description:
      "List freelance projects/clients in Employdnt, optionally filtered by stage or search query.",
    inputSchema: {
      type: "object",
      properties: {
        stage: { type: "string", enum: STAGES },
        search: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_get",
    description: "Fetch a single freelance client/project record by ID.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_check",
    description:
      "Check if a freelance client/project already exists before creating a duplicate.",
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string" },
        email: { type: "string" },
        website: { type: "string" },
        mobile: { type: "string" },
      },
      required: ["company"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_create",
    description: "Create a new freelance client/project in Employdnt.",
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string" },
        contact: { type: "string" },
        email: { type: "string" },
        mobile: { type: "string" },
        website: { type: "string" },
        location: { type: "string" },
        source: { type: "string", enum: LEAD_SOURCES },
        outreachDate: { type: "string", description: "YYYY-MM-DD" },
        stage: { type: "string", enum: ["Potential", "Outreached"], description: "Defaults to Outreached; use Potential for uncontacted prospects." },
        notes: { type: "string" },
        due: { type: "string", description: "YYYY-MM-DD" },
      },
      required: ["company", "contact"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_update",
    description:
      "Update an existing freelance project's contact info, outreachDate, leadSource, stage, notes, URLs, budget, payments, test feedback, or launch/handover details.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        company: { type: "string" },
        contact: { type: "string" },
        email: { type: "string" },
        mobile: { type: "string" },
        website: { type: "string" },
        location: { type: "string" },
        outreachDate: { type: "string", description: "YYYY-MM-DD" },
        leadSource: { type: "string", enum: LEAD_SOURCES },
        stage: { type: "string", enum: STAGES },
        due: { type: "string", description: "YYYY-MM-DD" },
        notes: { type: "string" },
        requirements: { type: "string" },
        budget: { type: "number" },
        scopeDocUrl: { type: "string" },
        scopeDocFileName: { type: "string" },
        agreed: { type: "number" },
        signedDate: { type: "string", description: "YYYY-MM-DD" },
        functionalRequirements: { type: "string" },
        contractDocUrl: { type: "string" },
        repo: { type: "string" },
        staging: { type: "string" },
        devNotes: { type: "string" },
        testingUrl: { type: "string" },
        feedback: { type: "string" },
        bugs: { type: "string" },
        prod: { type: "string" },
        deployDate: { type: "string", description: "YYYY-MM-DD" },
        handover: { type: "string" },
        handoverDocUrl: { type: "string" },
        handoverDocFileName: { type: "string" },
        supportMonths: { type: "number" },
        supportEndDate: { type: "string", description: "YYYY-MM-DD" },
        maintenance: { type: "string" },
        payments: {
          type: "array",
          description: "Optional payment milestones/records to store on the client document.",
          items: { type: "object" },
        },
        extra: {
          type: "object",
          description: "Optional extra key/value fields to merge into the client document.",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_upload_doc",
    description:
      "Upload a local PDF document (handover, scope, or contract) to Cloudinary/Employdnt and attach its URL to the client record.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        filePath: { type: "string", description: "Absolute local path to the PDF file." },
        docType: {
          type: "string",
          enum: ["handover", "scope", "contract"],
          description: "Target stage document slot (defaults to handover).",
        },
      },
      required: ["id", "filePath"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_snooze",
    description: "Snooze a client's scoping follow-up reminder by N days.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        days: { type: "number" },
      },
      required: ["id", "days"],
      additionalProperties: false,
    },
  },
  {
    name: "employdnt_clients_delete",
    description:
      "Delete a freelance client record by ID (only when explicitly requested).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
];

function pushFlag(args, flag, value) {
  if (value !== undefined && value !== null && value !== "") {
    args.push(flag, String(value));
  }
}

async function runCli(args) {
  try {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [CLI_PATH, ...args],
      {
        timeout: 30000,
        windowsHide: true,
        env: {
          ...process.env,
          EMPLOYDNT_URL: process.env.EMPLOYDNT_URL || "http://127.0.0.1:3008",
        },
      }
    );
    const output = (stdout || stderr || "").trim();
    return {
      content: [{ type: "text", text: output || "OK" }],
    };
  } catch (err) {
    const out = [err.stdout, err.stderr, err.message]
      .filter(Boolean)
      .join("\n")
      .trim();
    return {
      isError: true,
      content: [{ type: "text", text: out || "CLI execution failed." }],
    };
  }
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case "employdnt_server_status":
      return runCli(["server", "status"]);

    case "employdnt_clients_list": {
      const cliArgs = ["clients", "list"];
      pushFlag(cliArgs, "--stage", args.stage);
      pushFlag(cliArgs, "--search", args.search);
      return runCli(cliArgs);
    }

    case "employdnt_clients_get":
      return runCli(["clients", "get", String(args.id)]);

    case "employdnt_clients_check": {
      const cliArgs = ["clients", "check"];
      pushFlag(cliArgs, "--company", args.company);
      pushFlag(cliArgs, "--email", args.email);
      pushFlag(cliArgs, "--website", args.website);
      pushFlag(cliArgs, "--mobile", args.mobile);
      return runCli(cliArgs);
    }

    case "employdnt_clients_create": {
      const cliArgs = ["clients", "create"];
      pushFlag(cliArgs, "--company", args.company);
      pushFlag(cliArgs, "--contact", args.contact);
      pushFlag(cliArgs, "--email", args.email);
      pushFlag(cliArgs, "--mobile", args.mobile);
      pushFlag(cliArgs, "--website", args.website);
      pushFlag(cliArgs, "--location", args.location);
      pushFlag(cliArgs, "--source", args.source);
      pushFlag(cliArgs, "--date", args.outreachDate);
      pushFlag(cliArgs, "--stage", args.stage);
      pushFlag(cliArgs, "--notes", args.notes);
      pushFlag(cliArgs, "--due", args.due);
      return runCli(cliArgs);
    }

    case "employdnt_clients_update": {
      const cliArgs = ["clients", "update", String(args.id)];
      if (args.payments !== undefined || (args.extra && typeof args.extra === "object")) {
        const jsonPayload = {
          ...(args.extra && typeof args.extra === "object" ? args.extra : {}),
          ...(args.payments !== undefined ? { payments: args.payments } : {}),
        };
        pushFlag(cliArgs, "--json", JSON.stringify(jsonPayload));
      }
      pushFlag(cliArgs, "--company", args.company);
      pushFlag(cliArgs, "--contact", args.contact);
      pushFlag(cliArgs, "--email", args.email);
      pushFlag(cliArgs, "--mobile", args.mobile);
      pushFlag(cliArgs, "--website", args.website);
      pushFlag(cliArgs, "--location", args.location);
      pushFlag(cliArgs, "--outreach-date", args.outreachDate);
      pushFlag(cliArgs, "--source", args.leadSource);
      pushFlag(cliArgs, "--stage", args.stage);
      pushFlag(cliArgs, "--due", args.due);
      pushFlag(cliArgs, "--notes", args.notes);
      pushFlag(cliArgs, "--requirements", args.requirements);
      pushFlag(cliArgs, "--budget", args.budget);
      pushFlag(cliArgs, "--scope-doc-url", args.scopeDocUrl);
      pushFlag(cliArgs, "--scope-doc-name", args.scopeDocFileName);
      pushFlag(cliArgs, "--agreed", args.agreed);
      pushFlag(cliArgs, "--signed-date", args.signedDate);
      pushFlag(cliArgs, "--functional-req", args.functionalRequirements);
      pushFlag(cliArgs, "--contract-doc-url", args.contractDocUrl);
      pushFlag(cliArgs, "--repo", args.repo);
      pushFlag(cliArgs, "--staging", args.staging);
      pushFlag(cliArgs, "--dev-notes", args.devNotes);
      pushFlag(cliArgs, "--testing-url", args.testingUrl);
      pushFlag(cliArgs, "--feedback", args.feedback);
      pushFlag(cliArgs, "--bugs", args.bugs);
      pushFlag(cliArgs, "--prod", args.prod);
      pushFlag(cliArgs, "--deploy-date", args.deployDate);
      pushFlag(cliArgs, "--handover", args.handover);
      pushFlag(cliArgs, "--handover-doc-url", args.handoverDocUrl);
      pushFlag(cliArgs, "--handover-doc-name", args.handoverDocFileName);
      pushFlag(cliArgs, "--support-months", args.supportMonths);
      pushFlag(cliArgs, "--support-end", args.supportEndDate);
      pushFlag(cliArgs, "--maintenance", args.maintenance);
      return runCli(cliArgs);
    }

    case "employdnt_clients_upload_doc": {
      const cliArgs = ["clients", "upload-doc", String(args.id)];
      pushFlag(cliArgs, "--file", args.filePath);
      pushFlag(cliArgs, "--type", args.docType || "handover");
      return runCli(cliArgs);
    }

    case "employdnt_clients_snooze":
      return runCli([
        "clients",
        "snooze",
        String(args.id),
        "--days",
        String(args.days),
      ]);

    case "employdnt_clients_delete":
      return runCli(["clients", "delete", String(args.id)]);

    default:
      return {
        isError: true,
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
      };
  }
}

function sendResponse(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n");
}

function sendError(id, code, message) {
  process.stdout.write(
    JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }) + "\n"
  );
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = msg;
  if (id === undefined || id === null) return;

  try {
    if (method === "initialize") {
      sendResponse(id, {
        protocolVersion: params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "employdnt", version: "1.1.0" },
      });
      return;
    }

    if (method === "ping") {
      sendResponse(id, {});
      return;
    }

    if (method === "tools/list") {
      sendResponse(id, { tools: TOOLS });
      return;
    }

    if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments);
      sendResponse(id, result);
      return;
    }

    sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    sendError(id, -32603, err instanceof Error ? err.message : "Internal error");
  }
});
