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

  const { id } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Missing required field: id" });
  }

  try {
    const { data: existing } = await supabase
      .from("music")
      .select("id, name")
      .eq("id", id.trim())
      .single();

    if (!existing) {
      return res.status(404).json({ error: "Music not found with the given ID" });
    }

    const { error } = await supabase
      .from("music")
      .delete()
      .eq("id", id.trim());

    if (error) {
      console.error("Supabase delete error:", error);
      return res.status(500).json({ error: "Database error: " + error.message });
    }

    return res.status(200).json({
      success: true,
      message: `Music "${existing.name}" deleted successfully`,
      deleted_id: id.trim(),
    });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
