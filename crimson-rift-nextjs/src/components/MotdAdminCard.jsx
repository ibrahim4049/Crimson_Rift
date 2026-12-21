"use client";
// Place at: src/components/MotdAdminCard.jsx
// Import inside your Admin Dashboard page: <MotdAdminCard />

import { useEffect, useState } from "react";

function stripMcCodes(text = "") {
  return text.replace(/&#[0-9a-fA-F]{6}/g, "").replace(/&[0-9a-fk-orA-FK-OR]/g, "");
}

export default function MotdAdminCard() {
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(100);
  const [maintenance, setMaintenance] = useState(false);
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/motd")
      .then((r) => r.json())
      .then((d) => {
        if (d.line1) setLine1(d.line1);
        if (d.line2) setLine2(d.line2);
        if (d.maxPlayers) setMaxPlayers(d.maxPlayers);
        if (typeof d.maintenance === "boolean") setMaintenance(d.maintenance);
      })
      .catch(() => setStatus("Failed to load current MOTD."));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const headers = { "Content-Type": "application/json" };
      if (secret.trim()) headers.Authorization = `Bearer ${secret.trim()}`;
      const res = await fetch("/api/motd", {
        method: "POST",
        headers,
        body: JSON.stringify({ line1, line2, maxPlayers: Number(maxPlayers), maintenance }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setStatus("Saved! Server syncs within 30 seconds.");
    } catch (err) {
      setStatus(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{
      background: "#111218",
      border: "1px solid #2a1820",
      borderRadius: 12,
      padding: 20,
      color: "#f2f2f7",
      maxWidth: 680,
      fontFamily: "system-ui, sans-serif",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h3 style={{ margin: 0, color: "#FF1E42", fontSize: 18 }}>✦ Live Server MOTD</h3>
        <span style={{
          fontSize: 12,
          padding: "3px 10px",
          borderRadius: 999,
          background: maintenance ? "#45121a" : "#103326",
          color: maintenance ? "#FF6B35" : "#38D399",
          fontWeight: 600,
        }}>
          {maintenance ? "MAINTENANCE ON" : "ONLINE"}
        </span>
      </div>

      {/* Minecraft Server List Preview */}
      <div style={{
        background: "#1b1c22",
        border: "1px solid #2e303a",
        borderRadius: 8,
        padding: "12px 14px",
        marginBottom: 16,
        fontFamily: "monospace",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#A0A0B0", marginBottom: 4 }}>
          <span>Crimson Rift</span>
          <span>? / {maxPlayers}</span>
        </div>
        <div style={{ color: "#FFB800", fontSize: 13 }}>{stripMcCodes(line1) || "Line 1 preview..."}</div>
        <div style={{ color: "#A0A0B0", fontSize: 13 }}>{stripMcCodes(line2) || "Line 2 preview..."}</div>
      </div>

      <form onSubmit={handleSave} style={{ display: "grid", gap: 10 }}>
        <label style={{ fontSize: 12, color: "#A0A0B0" }}>
          Line 1 (supports &#FF1E42 hex &amp; &amp;l codes)
          <input
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={{ fontSize: 12, color: "#A0A0B0" }}>
          Line 2
          <input
            value={line2}
            onChange={(e) => setLine2(e.target.value)}
            style={inputStyle}
          />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={{ fontSize: 12, color: "#A0A0B0" }}>
            Max Players
            <input
              type="number"
              min={1}
              max={10000}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={{ fontSize: 12, color: "#A0A0B0" }}>
            Admin Secret (QUEUE_SECRET)
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Bearer secret"
              style={inputStyle}
            />
          </label>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.target.checked)}
          />
          Enable Maintenance Mode (kicks non-admins)
        </label>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: "#FF1E42",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 18px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {saving ? "Saving..." : "Save & Sync MOTD"}
          </button>
          {status && <span style={{ fontSize: 12, color: status.startsWith("Error") ? "#FF6B35" : "#38D399" }}>{status}</span>}
        </div>
      </form>
    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  marginTop: 4,
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid #323442",
  background: "#0d0e13",
  color: "#fff",
  fontSize: 13,
  boxSizing: "border-box",
};
