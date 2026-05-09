import express from "express";
import AgentData from "../models/AgentData.js";

const router = express.Router();

// ============================================
// POST /api/save  — Agent report save karo
// ============================================
// ChatGPT agent ya koi bhi yahan data bhejega
router.post("/save", async (req, res) => {
  try {
    const { agentName, taskType, status, payload, metadata } = req.body;

    // Validation
    if (!agentName || !taskType) {
      return res.status(400).json({
        success: false,
        error: "agentName aur taskType required hai",
      });
    }

    const saved = await AgentData.create({
      agentName,
      taskType,
      status: status || "success",
      payload: payload || {},
      metadata: metadata || {},
    });

    res.status(201).json({
      success: true,
      message: "Data saved successfully!",
      id: saved._id,
      timestamp: saved.timestamp,
    });
  } catch (err) {
    console.error("Save error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================
// GET /api/reports/:agentName  — Reports dekho
// ============================================
// ?limit=10&taskType=seo_scan&status=success
router.get("/reports/:agentName", async (req, res) => {
  try {
    const { agentName } = req.params;
    const { limit = 10, taskType, status, page = 1 } = req.query;

    const filter = { agentName };
    if (taskType) filter.taskType = taskType;
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [data, total] = await Promise.all([
      AgentData.find(filter)
        .sort({ timestamp: -1 })
        .limit(parseInt(limit))
        .skip(skip)
        .lean(),
      AgentData.countDocuments(filter),
    ]);

    res.json({
      success: true,
      agentName,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      data,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================
// GET /api/latest/:agentName  — Latest report
// ============================================
router.get("/latest/:agentName", async (req, res) => {
  try {
    const data = await AgentData.findOne({
      agentName: req.params.agentName,
    })
      .sort({ timestamp: -1 })
      .lean();

    if (!data) {
      return res.status(404).json({
        success: false,
        error: "Koi report nahi mila is agent ke liye",
      });
    }

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================
// GET /api/agents  — Sab agents ki list
// ============================================
router.get("/agents", async (req, res) => {
  try {
    const agents = await AgentData.aggregate([
      {
        $group: {
          _id: "$agentName",
          totalReports: { $sum: 1 },
          lastRun: { $max: "$timestamp" },
          taskTypes: { $addToSet: "$taskType" },
        },
      },
      { $sort: { lastRun: -1 } },
    ]);

    res.json({ success: true, agents });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================
// DELETE /api/reports/:agentName  — Old reports clean karo
// ============================================
// ?olderThan=30  (30 din se purane delete karo)
router.delete("/reports/:agentName", async (req, res) => {
  try {
    const { olderThan = 30 } = req.query;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - parseInt(olderThan));

    const result = await AgentData.deleteMany({
      agentName: req.params.agentName,
      timestamp: { $lt: cutoff },
    });

    res.json({
      success: true,
      message: `${result.deletedCount} purane reports delete ho gaye`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
