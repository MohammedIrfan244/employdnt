#!/usr/bin/env node
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { spawn } from "child_process";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function loadEnv() {
  const envPath = path.join(ROOT_DIR, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const BASE_URL = (process.env.EMPLOYDNT_URL || "http://127.0.0.1:3008").replace(/\/+$/, "");
const API_KEY = process.env.EMPLOYDNT_API_KEY || "";

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

async function getMongoose() {
  const mongooseEntry = pathToFileURL(
    path.join(ROOT_DIR, "node_modules", "mongoose", "index.js")
  ).href;
  const mod = await import(mongooseEntry);
  return mod.default;
}

async function isServerReachable() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${BASE_URL}/api/health`, {
      headers: API_KEY ? { "x-api-key": API_KEY } : {},
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

async function apiRequest(method, apiPath, body, userEmail) {
  const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const headers = {
    "Content-Type": "application/json",
  };
  if (API_KEY) headers["x-api-key"] = API_KEY;
  if (userEmail) headers["x-user-email"] = userEmail;

  const res = await fetch(`${BASE_URL}${normalizedPath}`, {
    method: method.toUpperCase(),
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    console.error(`HTTP ${res.status}:`, JSON.stringify(data, null, 2));
    process.exit(1);
  }
  return data;
}

async function withDb(fn) {
  const mongoose = await getMongoose();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing in .env");
  await mongoose.connect(uri);
  try {
    return await fn(mongoose.connection.db, mongoose);
  } finally {
    await mongoose.disconnect();
  }
}

async function resolveDirectUserEmail(db, explicitEmail) {
  if (explicitEmail) return explicitEmail.toLowerCase().trim();
  if (process.env.EMPLOYDNT_DEFAULT_USER_EMAIL) {
    return process.env.EMPLOYDNT_DEFAULT_USER_EMAIL.toLowerCase().trim();
  }
  const user = await db.collection("users").findOne({}, { sort: { createdAt: 1 } });
  if (!user?.email) {
    throw new Error("No registered users in MongoDB. Run `user register --email ... --password ...` first.");
  }
  return user.email.toLowerCase().trim();
}

function buildClientUpdatePayload(flags) {
  const payload = flags.json ? JSON.parse(flags.json) : {};
  if (flags.stage) payload.currentStage = flags.stage;
  if (flags.due) payload.stageDueDate = flags.due;
  if (flags.notes) payload.initialNotes = flags.notes;
  if (flags.company) payload.companyName = flags.company;
  if (flags.contact) payload.contactName = flags.contact;
  if (flags.email) payload.email = flags.email;
  if (flags.mobile) payload.mobile = flags.mobile;
  if (flags.website) payload.website = flags.website;
  if (flags.location) payload.location = flags.location;
  if (flags["outreach-date"]) payload.outreachDate = flags["outreach-date"];
  if (flags.source) payload.leadSource = flags.source;

  if (flags.requirements || flags.budget || flags["scope-doc-url"] || flags["scope-doc-name"]) {
    payload.scoping = {
      ...(payload.scoping || {}),
      ...(flags.requirements ? { requirementsSummary: flags.requirements } : {}),
      ...(flags.budget ? { budgetEstimate: Number(flags.budget) } : {}),
      ...(flags["scope-doc-url"] ? { scopeDocUrl: flags["scope-doc-url"] } : {}),
      ...(flags["scope-doc-name"] ? { scopeDocFileName: flags["scope-doc-name"] } : {}),
    };
  }
  if (flags.agreed || flags["signed-date"] || flags["functional-req"] || flags["contract-doc-url"]) {
    payload.contract = {
      ...(payload.contract || {}),
      ...(flags.agreed ? { agreedAmount: Number(flags.agreed) } : {}),
      ...(flags["signed-date"] ? { signedDate: flags["signed-date"] } : {}),
      ...(flags["functional-req"] ? { functionalRequirements: flags["functional-req"] } : {}),
      ...(flags["contract-doc-url"] ? { contractDocUrl: flags["contract-doc-url"] } : {}),
    };
  }
  if (flags.repo || flags.staging || flags["dev-notes"]) {
    payload.build = {
      ...(payload.build || {}),
      ...(flags.repo ? { repositoryUrl: flags.repo } : {}),
      ...(flags.staging ? { stagingUrl: flags.staging } : {}),
      ...(flags["dev-notes"] ? { developmentNotes: flags["dev-notes"] } : {}),
    };
  }
  if (flags["testing-url"] || flags.feedback || flags.bugs) {
    payload.test = {
      ...(payload.test || {}),
      ...(flags["testing-url"] ? { testingUrl: flags["testing-url"] } : {}),
      ...(flags.feedback ? { feedbackNotes: flags.feedback } : {}),
      ...(flags.bugs ? { bugLog: flags.bugs } : {}),
    };
  }
  if (
    flags.prod ||
    flags["deploy-date"] ||
    flags.handover ||
    flags["handover-doc-url"] ||
    flags["handover-doc-name"]
  ) {
    payload.launch = {
      ...(payload.launch || {}),
      ...(flags.prod ? { productionUrl: flags.prod } : {}),
      ...(flags["deploy-date"] ? { deploymentDate: flags["deploy-date"] } : {}),
      ...(flags.handover ? { handoverNotes: flags.handover } : {}),
      ...(flags["handover-doc-url"] ? { handoverDocUrl: flags["handover-doc-url"] } : {}),
      ...(flags["handover-doc-name"] ? { handoverDocFileName: flags["handover-doc-name"] } : {}),
    };
  }
  if (flags["support-months"] || flags["support-end"] || flags.maintenance) {
    payload.postLaunch = {
      ...(payload.postLaunch || {}),
      ...(flags["support-months"] ? { supportPeriodMonths: Number(flags["support-months"]) } : {}),
      ...(flags["support-end"] ? { supportEndDate: flags["support-end"] } : {}),
      ...(flags.maintenance ? { maintenanceNotes: flags.maintenance } : {}),
    };
  }
  return payload;
}

async function uploadLocalFile(filePath, userEmail, serverUp) {
  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${absPath}`);
  }
  const buffer = fs.readFileSync(absPath);
  const fileName = path.basename(absPath);
  const ext = path.extname(fileName).toLowerCase();
  const mime = ext === ".pdf" ? "application/pdf" : "application/octet-stream";

  if (serverUp) {
    const formData = new FormData();
    formData.append("file", new Blob([buffer], { type: mime }), fileName);
    const headers = {};
    if (API_KEY) headers["x-api-key"] = API_KEY;
    if (userEmail) headers["x-user-email"] = userEmail;
    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || `Upload failed with HTTP ${res.status}`);
    }
    return { url: json.url, fileName: json.fileName || fileName };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const folder = process.env.CLOUDINARY_FOLDER;
  if (cloudName && apiKey && apiSecret && folder) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(signaturePayload).digest("hex");
    const uploadData = new FormData();
    uploadData.append("file", new Blob([buffer], { type: mime }), fileName);
    uploadData.append("api_key", apiKey);
    uploadData.append("timestamp", String(timestamp));
    uploadData.append("folder", folder);
    uploadData.append("signature", signature);
    const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: "POST",
      body: uploadData,
    });
    const cloudJson = await cloudRes.json();
    if (!cloudRes.ok) {
      throw new Error(cloudJson.error?.message || "Cloudinary upload failed");
    }
    return { url: cloudJson.secure_url || cloudJson.url, fileName };
  }

  const dataUri = `data:${mime};base64,${buffer.toString("base64")}`;
  return { url: dataUri, fileName };
}

function printHelp() {
  console.log(`
Employdnt Cross-Workspace CLI (works from any directory)
Base URL: ${BASE_URL}

Commands:
  health                                  Check server + DB health
  server status                           Check if Employdnt server is running
  server start                            Start Next.js dev server on port 3008 (detached)

  user list                               List registered users (safe fields only)
  user register --email E --password P [--name N]

  clients list [--stage S] [--search Q]   List freelance clients & metrics
  clients get <id>                        Get single freelance client record
  clients check --company C [--email E] [--website W] [--mobile M]
  clients create --company C --contact N [--email E] [--mobile M] [--website W] [--location L] [--source S] [--notes T] [--due YYYY-MM-DD]
  clients update <id> [--stage S] [--repo URL] [--staging URL] [--prod URL] [--budget N] [--agreed N] [--json '{...}']
  clients snooze <id> --days N            Snooze scoping follow-up
  clients delete <id>                     Delete a client record

  apps list [--status S] [--search Q]     List job applications
  apps create --company C --role R --categoryId ID [--jobUrl U] [--notes N]
  categories list                         List job categories
  outreach list                           List email outreach templates
  resources list                          List freelance resources

  api <METHOD> <path> [--json '{...}']    Call any /api/* endpoint with API key

Global Flags:
  --user <email>                          Override target user email
  --direct                                Bypass HTTP and read/write MongoDB directly (for user/clients)
`);
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [group, action, arg1] = positional;
  const userEmail = typeof flags.user === "string" ? flags.user : undefined;

  if (!group || group === "help" || flags.help) {
    printHelp();
    return;
  }

  if (group === "health") {
    const data = await apiRequest("GET", "/api/health", undefined, userEmail);
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (group === "server") {
    if (action === "status") {
      const up = await isServerReachable();
      console.log(JSON.stringify({ running: up, url: BASE_URL }, null, 2));
      process.exit(up ? 0 : 1);
    }
    if (action === "start") {
      if (await isServerReachable()) {
        console.log(`Server is already running at ${BASE_URL}`);
        return;
      }
      const isWin = process.platform === "win32";
      const child = spawn(isWin ? "npm.cmd" : "npm", ["run", "dev"], {
        cwd: ROOT_DIR,
        detached: true,
        stdio: "ignore",
        shell: isWin,
      });
      child.unref();
      console.log(`Started Employdnt dev server (PID ${child.pid}) in ${ROOT_DIR} at ${BASE_URL}`);
      return;
    }
  }

  if (group === "user") {
    if (action === "list") {
      const users = await withDb(async (db) => {
        return db
          .collection("users")
          .find({}, { projection: { passwordHash: 0, gmailAccessToken: 0, gmailRefreshToken: 0 } })
          .toArray();
      });
      console.log(JSON.stringify({ success: true, data: users }, null, 2));
      return;
    }
    if (action === "register") {
      const email = String(flags.email || "").toLowerCase().trim();
      const password = String(flags.password || "");
      const name = typeof flags.name === "string" ? flags.name.trim() : undefined;
      if (!email || password.length < 6) {
        console.error("Both --email and --password (min 6 chars) are required.");
        process.exit(1);
      }
      if (!flags.direct && (await isServerReachable())) {
        const res = await apiRequest("POST", "/api/auth/register", { email, password, name });
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      const created = await withDb(async (db) => {
        const existing = await db.collection("users").findOne({ email });
        if (existing) throw new Error("An account with this email already exists");
        const now = new Date();
        const doc = {
          email,
          name: name || email.split("@")[0],
          passwordHash: hashPassword(password),
          skills: [],
          workArrangement: ["Remote"],
          targetRoles: [],
          notifyEmailDetected: true,
          notifyFollowUpDue: true,
          defaultFollowUpDays: 7,
          targetDailyApplications: 10,
          createdAt: now,
          updatedAt: now,
        };
        const r = await db.collection("users").insertOne(doc);
        return { id: r.insertedId, email: doc.email, name: doc.name };
      });
      console.log(JSON.stringify({ success: true, mode: "direct-db", data: created }, null, 2));
      return;
    }
  }

  if (group === "clients") {
    const serverUp = !flags.direct && (await isServerReachable());

    if (action === "list") {
      if (serverUp) {
        const params = new URLSearchParams();
        if (flags.stage) params.set("stage", flags.stage);
        if (flags.search) params.set("search", flags.search);
        const res = await apiRequest("GET", `/api/freelance/clients?${params.toString()}`, undefined, userEmail);
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      const clients = await withDb(async (db) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        const query = { userEmail: email, isArchived: { $ne: true } };
        if (flags.stage) query.currentStage = flags.stage;
        if (flags.search) {
          const rx = new RegExp(flags.search, "i");
          query.$or = [{ companyName: rx }, { contactName: rx }, { email: rx }];
        }
        return db.collection("freelanceclients").find(query).sort({ updatedAt: -1 }).toArray();
      });
      console.log(JSON.stringify({ success: true, mode: "direct-db", data: { clients } }, null, 2));
      return;
    }

    if (action === "get" && arg1) {
      if (serverUp) {
        const res = await apiRequest("GET", `/api/freelance/clients/${arg1}`, undefined, userEmail);
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      const client = await withDb(async (db, mongoose) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        return db.collection("freelanceclients").findOne({
          _id: new mongoose.Types.ObjectId(arg1),
          userEmail: email,
        });
      });
      console.log(JSON.stringify({ success: true, mode: "direct-db", data: client }, null, 2));
      return;
    }

    if (action === "check") {
      const params = new URLSearchParams();
      if (flags.company) params.set("companyName", flags.company);
      if (flags.contact) params.set("contactName", flags.contact);
      if (flags.email) params.set("email", flags.email);
      if (flags.website) params.set("website", flags.website);
      if (flags.mobile) params.set("mobile", flags.mobile);
      const res = await apiRequest("GET", `/api/freelance/clients/check?${params.toString()}`, undefined, userEmail);
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (action === "create") {
      const body = flags.json
        ? JSON.parse(flags.json)
        : {
            companyName: flags.company,
            contactName: flags.contact,
            email: flags.email,
            mobile: flags.mobile,
            website: flags.website,
            location: flags.location,
            leadSource: flags.source || "Other",
            outreachDate: flags.date || new Date().toISOString().split("T")[0],
            initialNotes: flags.notes,
            stageDueDate: flags.due,
            currentStage: flags.stage === "Potential" ? "Potential" : "Outreached",
          };

      if (serverUp) {
        const res = await apiRequest("POST", "/api/freelance/clients", body, userEmail);
        console.log(JSON.stringify(res, null, 2));
        return;
      }

      const created = await withDb(async (db) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        const now = new Date();
        const initialStage = body.currentStage === "Potential" ? "Potential" : "Outreached";
        const doc = {
          userEmail: email,
          companyName: String(body.companyName || "").trim(),
          contactName: String(body.contactName || "").trim(),
          location: body.location?.trim(),
          email: body.email?.trim().toLowerCase(),
          mobile: body.mobile?.trim(),
          website: body.website?.trim(),
          leadSource: body.leadSource || "Other",
          outreachDate: body.outreachDate || now.toISOString().split("T")[0],
          initialNotes: body.initialNotes?.trim(),
          currentStage: initialStage,
          stageEnteredAt: now,
          stageDueDate: body.stageDueDate?.trim(),
          isCompleted: false,
          isArchived: false,
          stageHistory: [
            {
              stage: initialStage,
              enteredAt: now,
              notes: initialStage === "Potential" ? "Added to Potential Leads via CLI" : "Lead created via CLI",
            },
          ],
          createdAt: now,
          updatedAt: now,
        };
        const r = await db.collection("freelanceclients").insertOne(doc);
        return { ...doc, _id: r.insertedId };
      });
      console.log(JSON.stringify({ success: true, mode: "direct-db", data: created }, null, 2));
      return;
    }

    if (action === "update" && arg1) {
      const payload = buildClientUpdatePayload(flags);
      if (serverUp) {
        const res = await apiRequest("PATCH", `/api/freelance/clients/${arg1}`, payload, userEmail);
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      const updated = await withDb(async (db, mongoose) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        const oid = new mongoose.Types.ObjectId(arg1);
        const existing = await db.collection("freelanceclients").findOne({ _id: oid, userEmail: email });
        if (!existing) throw new Error("Client not found");
        const now = new Date();
        if (payload.currentStage && payload.currentStage !== existing.currentStage) {
          payload.stageEnteredAt = now;
          const history = Array.isArray(existing.stageHistory) ? [...existing.stageHistory] : [];
          if (history.length > 0) history[history.length - 1].completedAt = now;
          history.push({ stage: payload.currentStage, enteredAt: now, notes: payload.initialNotes || `Transitioned to ${payload.currentStage}` });
          payload.stageHistory = history;
          if (payload.currentStage === "Post-launch") payload.isCompleted = true;
        }
        for (const key of ["scoping", "contract", "build", "test", "launch", "postLaunch"]) {
          if (payload[key] && typeof payload[key] === "object") {
            payload[key] = { ...(existing[key] || {}), ...payload[key] };
          }
        }
        payload.updatedAt = now;
        await db.collection("freelanceclients").updateOne({ _id: oid, userEmail: email }, { $set: payload });
        return db.collection("freelanceclients").findOne({ _id: oid, userEmail: email });
      });
      console.log(JSON.stringify({ success: true, mode: "direct-db", data: updated }, null, 2));
      return;
    }

    if (action === "snooze" && arg1) {
      const days = Number(flags.days || 7);
      const res = await apiRequest("POST", `/api/freelance/clients/${arg1}/snooze`, { days }, userEmail);
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (action === "upload-doc" && arg1) {
      const filePath = flags.file;
      const docType = String(flags.type || "handover").toLowerCase();
      if (!filePath) {
        console.error("--file <path> is required.");
        process.exit(1);
      }
      const { url, fileName } = await uploadLocalFile(filePath, userEmail, serverUp);
      const patchPayload =
        docType === "scope"
          ? { scoping: { scopeDocUrl: url, scopeDocFileName: fileName } }
          : docType === "contract"
            ? { contract: { contractDocUrl: url } }
            : { launch: { handoverDocUrl: url, handoverDocFileName: fileName } };

      if (serverUp) {
        const res = await apiRequest("PATCH", `/api/freelance/clients/${arg1}`, patchPayload, userEmail);
        console.log(JSON.stringify({ ...res, uploaded: { docType, url, fileName } }, null, 2));
        return;
      }
      const updated = await withDb(async (db, mongoose) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        const oid = new mongoose.Types.ObjectId(arg1);
        const existing = await db.collection("freelanceclients").findOne({ _id: oid, userEmail: email });
        if (!existing) throw new Error("Client not found");
        const key = Object.keys(patchPayload)[0];
        const merged = { ...(existing[key] || {}), ...patchPayload[key] };
        await db
          .collection("freelanceclients")
          .updateOne({ _id: oid, userEmail: email }, { $set: { [key]: merged, updatedAt: new Date() } });
        return db.collection("freelanceclients").findOne({ _id: oid, userEmail: email });
      });
      console.log(
        JSON.stringify({ success: true, mode: "direct-db", uploaded: { docType, url, fileName }, data: updated }, null, 2)
      );
      return;
    }

    if (action === "delete" && arg1) {
      if (serverUp) {
        const res = await apiRequest("DELETE", `/api/freelance/clients/${arg1}`, undefined, userEmail);
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      const deleted = await withDb(async (db, mongoose) => {
        const email = await resolveDirectUserEmail(db, userEmail);
        const r = await db.collection("freelanceclients").deleteOne({
          _id: new mongoose.Types.ObjectId(arg1),
          userEmail: email,
        });
        return r.deletedCount > 0;
      });
      console.log(JSON.stringify({ success: deleted, mode: "direct-db" }, null, 2));
      return;
    }
  }

  if (group === "apps") {
    if (action === "list") {
      const params = new URLSearchParams();
      if (flags.status) params.set("status", flags.status);
      if (flags.search) params.set("search", flags.search);
      const res = await apiRequest("GET", `/api/applications?${params.toString()}`, undefined, userEmail);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    if (action === "create") {
      const body = flags.json
        ? JSON.parse(flags.json)
        : {
            company: flags.company,
            role: flags.role,
            categoryId: flags.categoryId,
            jobUrl: flags.jobUrl,
            notes: flags.notes,
          };
      const res = await apiRequest("POST", "/api/applications", body, userEmail);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    if (action === "update" && arg1) {
      const body = flags.json ? JSON.parse(flags.json) : { status: flags.status, notes: flags.notes };
      const res = await apiRequest("PATCH", `/api/applications/${arg1}`, body, userEmail);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
  }

  if (group === "categories" && action === "list") {
    const res = await apiRequest("GET", "/api/categories", undefined, userEmail);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (group === "outreach" && action === "list") {
    const res = await apiRequest("GET", "/api/freelance/outreach", undefined, userEmail);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (group === "resources" && action === "list") {
    const res = await apiRequest("GET", "/api/freelance/resources", undefined, userEmail);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (group === "api" && action && arg1) {
    const body = flags.json ? JSON.parse(flags.json) : undefined;
    const res = await apiRequest(action, arg1, body, userEmail);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error("CLI Error:", err.message || err);
  process.exit(1);
});
