var express = require("express");
var cors = require("cors");
var path = require("path");
require("dotenv").config({ path: "./config.env" });

// MongoDB setup
const { MongoClient, ObjectId } = require("mongodb");
const uri =
  process.env.MONGODB_PREFIX +
  process.env.MONGODB_USERNAME +
  ":" +
  process.env.MONGODB_PASSWORD +
  process.env.MONGODB_URL;
const client = new MongoClient(uri, {
  tls: true,
  tlsAllowInvalidCertificates: true,
  serverSelectionTimeoutMS: 30000,
  retryWrites: true,
  retryReads: true,
});
const db = client.db("MITN");

var app = express();
app.use(cors());
app.use(express.json());

// Logger middleware
app.use(function (request, response, next) {
  console.log("Incoming " + request.method + " request to: " + request.url);
  next();
});

// Serve static files (lesson images)
var publicPath = path.resolve(__dirname, "staticFiles");
app.use("/images", express.static(publicPath));
app.use("/images", function (request, response) {
  response.status(404).send("Image not found!");
});

// GET /lessons - return all lessons
app.get("/lessons", async function (request, response) {
  try {
    const dbName = client.db().databaseName;
    console.log("Connected to database:", dbName);
    const collections = await client.db(dbName).listCollections().toArray();
    console.log("Available collections:", collections.map(c => c.name));
    let collection = await db.collection("lessons");
    let results = await collection.find({}).toArray();
    console.log("Found lessons:", results.length);
    response.send(results);
  } catch (err) {
    console.error(err);
    response.status(500).send("Error fetching lessons");
  }
});

// POST /orders - save a new order
app.post("/orders", async function (request, response) {
  try {
    let body = request.body;
    let collection = await db.collection("orders");
    let result = await collection.insertOne(body);
    console.log("Order saved:", result.insertedId);
    response.send(result);
  } catch (err) {
    console.error(err);
    response.status(500).send("Error saving order");
  }
});

// PUT /lessons/:_id - update a lesson
app.put("/lessons/:_id", async function (request, response) {
  try {
    var body = request.body;
    let collection = await db.collection("lessons");
    let tempid = request.params._id;
    const query = { _id: new ObjectId(tempid) };
    const updates = { $set: request.body };
    result = await collection.updateOne(query, updates);
    console.log("Lesson updated:", result);
    response.send(result);
  } catch (err) {
    console.error(err);
    response.status(500).send("Error updating lesson");
  }
});

// 404 handler
app.use(function (request, response) {
  response.status(404).send("Page not found!");
});

// Dynamic port
const port = process.env.PORT || 3000;

async function startServer() {
  try {
    await client.connect();
    console.log("Connected to MongoDB!");
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    console.log("Server will still start. Check MongoDB connection.");
  }
  app.listen(port, function () {
    console.log("App started on port " + port);
  });
}

startServer();