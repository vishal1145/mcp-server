import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import apiRoutes from "./routes/api.js";
import { createMcpServer } from "./mcp/tools.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// Middleware
// ============================================
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// ============================================
// MongoDB Connection
// ============================================
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Atlas connected successfully!");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  }
}

// ============================================
// Health Check — Server chalaa hai ya nahi
// ============================================
app.get("/", (req, res) => {
  res.json({
    status: "✅ AI Agent MCP Server is running!",
    version: "1.0.0",
    endpoints: {
      mcp: "POST /mcp  ← ChatGPT Custom MCP connect karo yahan",
      saveReport: "POST /api/save",
      getReports: "GET /api/reports/:agentName",
      latestReport: "GET /api/latest/:agentName",
      allAgents: "GET /api/agents",
    },
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// REST API Routes
// ============================================
app.use("/api", apiRoutes);

// ============================================
// MCP Endpoint — ChatGPT Custom MCP yahan connect karega
// URL: https://your-domain.up.railway.app/mcp
// ============================================
app.post("/mcp", async (req, res) => {
  try {
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // Stateless mode for ChatGPT
    });

    // Handle cleanup on close
    res.on("close", () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP Error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "MCP server error", details: err.message });
    }
  }
});

// GET /mcp — MCP info page
app.get("/mcp", (req, res) => {
  res.json({
    name: "ai-agent-tools",
    version: "1.0.0",
    description: "Custom MCP server for storing ChatGPT agent reports",
    tools: ["save_data", "get_data", "get_latest", "log_activity"],
    usage: "Connect this URL in ChatGPT Agent -> Apps -> Custom MCP",
  });
});

// ============================================
// 404 Handler
// ============================================
app.use((req, res) => {
  res.status(404).json({
    error: "Route nahi mila",
    path: req.path,
    availableRoutes: ["/", "/mcp", "/api/save", "/api/reports/:agentName", "/api/latest/:agentName", "/api/agents"],
  });
});

// ============================================
// Error Handler
// ============================================
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res.status(500).json({ error: "Internal server error", details: err.message });
});

// ============================================
// Start Server
// ============================================
async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n🚀 AI Agent MCP Server running!`);
    console.log(`📡 Local:  http://localhost:${PORT}`);
    console.log(`🔧 MCP:    http://localhost:${PORT}/mcp`);
    console.log(`📊 API:    http://localhost:${PORT}/api/agents`);
    console.log(`\n👆 Deploy to Railway aur ChatGPT mein yeh URL daalo!`);
  });
}

startServer();
