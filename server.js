const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/petnotes";
const APP_VERSION = process.env.APP_VERSION || "1.0.0";

let notesCollection = null;

async function connectMongo() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db();
  notesCollection = db.collection("notes");
  const count = await notesCollection.countDocuments();
  if (count === 0) {
    await notesCollection.insertMany([
      { title: "Morning Walk", pet: "Bruno (Dog)", createdAt: new Date() },
      { title: "Vet Checkup", pet: "Milo (Cat)", createdAt: new Date() },
    ]);
  }
  console.log("Connected to MongoDB:", MONGO_URI);
}

app.get("/", async (req, res) => {
  try {
    const notes = notesCollection ? await notesCollection.find().toArray() : [];
    const items = notes
      .map((n) => `<li><strong>${n.title}</strong> &mdash; ${n.pet}</li>`)
      .join("");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Pet Care Notes = Cats & Dogs (Node.js + MongoDB)</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 32px auto; padding: 0 16px; color: #111; }
    h1 { border-bottom: 2px solid #222; padding-bottom: 6px; }
    .meta { color: #555; font-size: 13px; margin-bottom: 16px; }
    ul { padding-left: 20px; }
    li { margin: 8px 0; }
  </style>
</head>
<body>
  <h1>Pet Care Notes = Cats & Dogs</h1>
  <div class="meta">Node.js + Express + MongoDB | Version ${APP_VERSION} | Records: ${notes.length}</div>
  <ul>${items}</ul>
</body>
</html>`);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    version: APP_VERSION,
    mongoConnected: Boolean(notesCollection),
  });
});

app.get("/api/notes", async (req, res) => {
  if (!notesCollection) {
    return res.status(503).json({ error: "Database not connected" });
  }
  const notes = await notesCollection.find().toArray();
  res.json({ count: notes.length, notes });
});

app.post("/api/notes", async (req, res) => {
  if (!notesCollection) {
    return res.status(503).json({ error: "Database not connected" });
  }
  const { title, pet } = req.body || {};
  if (!title || !pet) {
    return res.status(400).json({ error: "title and pet are required" });
  }
  const doc = { title, pet, createdAt: new Date() };
  const result = await notesCollection.insertOne(doc);
  res.status(201).json({ id: result.insertedId, ...doc });
});

if (require.main === module) {
  connectMongo()
    .then(() => {
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server listening on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to connect to MongoDB:", err);
      process.exit(1);
    });
}

module.exports = { app };
