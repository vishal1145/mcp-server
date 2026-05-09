import mongoose from "mongoose";

// Universal schema — works for ANY type of agent report
const AgentDataSchema = new mongoose.Schema(
  {
    // Agent ka naam — e.g. "SEO Agent", "Marketing Agent", "Chief of Staff"
    agentName: {
      type: String,
      required: true,
      index: true,
    },

    // Kya kaam kiya — e.g. "seo_scan", "keyword_research", "daily_report"
    taskType: {
      type: String,
      required: true,
      index: true,
    },

    // Result status
    status: {
      type: String,
      enum: ["success", "failed", "info", "warning"],
      default: "success",
    },

    // Actual report/data — kuch bhi ho sakta hai (flexible JSON)
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Extra information
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Kab run hua
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    // Automatically createdAt and updatedAt add karo
    timestamps: true,
  }
);

// Index for fast queries
AgentDataSchema.index({ agentName: 1, timestamp: -1 });

export default mongoose.model("AgentData", AgentDataSchema);
