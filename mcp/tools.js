import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import AgentData from "../models/AgentData.js";

// MCP Server create karo — ChatGPT isse connect karega
export function createMcpServer() {
  const server = new McpServer({
    name: "ai-agent-tools",
    version: "1.0.0",
    description:
      "Tools for saving and retrieving AI agent reports from MongoDB",
  });

  // ============================================
  // TOOL 1: save_data
  // Agent report save karne ke liye
  // ============================================
  server.tool(
    "save_data",
    "Save agent report or data to MongoDB database. Always call this after completing any task.",
    {
      agentName: z
        .string()
        .describe(
          'Name of the agent, e.g. "SEO Agent", "Marketing Agent", "Chief of Staff"'
        ),
      taskType: z
        .string()
        .describe(
          'Type of task performed, e.g. "seo_scan", "keyword_research", "daily_summary"'
        ),
      status: z
        .enum(["success", "failed", "info", "warning"])
        .optional()
        .describe("Task completion status"),
      payload: z
        .record(z.any())
        .describe(
          "The actual report data, findings, or results — any JSON object"
        ),
      metadata: z
        .record(z.any())
        .optional()
        .describe(
          "Extra info like source URL, model used, duration, etc."
        ),
    },
    async ({ agentName, taskType, status = "success", payload, metadata }) => {
      try {
        const saved = await AgentData.create({
          agentName,
          taskType,
          status,
          payload,
          metadata: metadata || {},
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                message: "✅ Data saved to MongoDB successfully!",
                id: saved._id.toString(),
                timestamp: saved.timestamp,
              }),
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: false, error: err.message }),
            },
          ],
          isError: true,
        };
      }
    }
  );

  // ============================================
  // TOOL 2: get_data
  // Previous reports fetch karne ke liye
  // ============================================
  server.tool(
    "get_data",
    "Retrieve previous agent reports from MongoDB database",
    {
      agentName: z.string().describe("Name of the agent to fetch reports for"),
      limit: z
        .number()
        .optional()
        .describe("How many reports to fetch (default: 5)"),
      taskType: z
        .string()
        .optional()
        .describe("Filter by task type"),
    },
    async ({ agentName, limit = 5, taskType }) => {
      try {
        const filter = { agentName };
        if (taskType) filter.taskType = taskType;

        const data = await AgentData.find(filter)
          .sort({ timestamp: -1 })
          .limit(limit)
          .lean();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                count: data.length,
                data,
              }),
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: false, error: err.message }),
            },
          ],
          isError: true,
        };
      }
    }
  );

  // ============================================
  // TOOL 3: get_latest
  // Sabse recent report fetch karo
  // ============================================
  server.tool(
    "get_latest",
    "Get the most recent report for an agent",
    {
      agentName: z.string().describe("Agent name to get latest report for"),
    },
    async ({ agentName }) => {
      try {
        const data = await AgentData.findOne({ agentName })
          .sort({ timestamp: -1 })
          .lean();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                found: !!data,
                data: data || null,
              }),
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: false, error: err.message }),
            },
          ],
          isError: true,
        };
      }
    }
  );

  // ============================================
  // TOOL 4: log_activity
  // Simple log/note save karne ke liye
  // ============================================
  server.tool(
    "log_activity",
    "Log a simple activity, note, or status message",
    {
      agentName: z.string().describe("Agent name"),
      message: z.string().describe("The message or note to log"),
      status: z
        .enum(["success", "failed", "info", "warning"])
        .optional()
        .describe("Log level"),
    },
    async ({ agentName, message, status = "info" }) => {
      try {
        await AgentData.create({
          agentName,
          taskType: "log",
          status,
          payload: { message, loggedAt: new Date().toISOString() },
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                message: "📝 Activity logged!",
              }),
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: false, error: err.message }),
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}
