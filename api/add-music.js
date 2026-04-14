const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const API_KEY = process.env.API_SECRET_KEY || "SECRET123";

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-api-key");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = req.headers["x-api-key"];
  if (!apiKey || apiKey !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
  }

  const { name, id } = req.body;

  if (!name || !id) {
    return res.status(400).json({ error: "Missing required fields: name and id" });
  }

  if (typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ error: "Invalid name: must be a non-empty string" });
  }

  if (typeof id !== "string" || id.trim().length === 0) {
    return res.status(400).json({ error: "Invalid id: must be a non-empty string" });
  }

  const audioIdRegex = /^\d+$/;
  if (!audioIdRegex.test(id.trim())) {
    return res.status(400).json({ error: "Invalid Audio ID: must contain only numbers" });
  }

  try {
    const { data: existing } = await supabase
      .from("music")
      .select("id")
      .eq("id", id.trim())
      .single();

    if (existing) {
      return res.status(409).json({ error: "Audio ID already exists in the database" });
    }

    const { data, error } = await supabase
      .from("music")
      .insert([
        {
          id: id.trim(),
          name: name.trim(),
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return res.status(500).json({ error: "Database error: " + error.message });
    }

    return res.status(201).json({
      success: true,
      message: "Music added successfully",
      data,
    });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
