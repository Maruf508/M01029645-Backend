const dns = require("dns").promises;
dns.setServers(["8.8.8.8"]);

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

const client = new MongoClient(uri);
const db = client.db("lessons");
var app = express();

app.use(cors());
app.use(express.json());

// Logger middleware
app.use(function(request, response, next) {
    console.log("Incoming " + request.method + " request to: " + request.url);
    next();
});

// Static file middleware
var publicPath = path.resolve(__dirname, "staticFiles");

app.use("/images", express.static(publicPath));

app.use("/images", function(request, response) {
    response.status(404).send("Image not found!");
});

// GET /lessons - return all lessons
app.get("/lessons", async function(request, response) {
    try {
        let collection = db.collection("Lessons List");
        let results = await collection.find({}).toArray();
        console.log("Found lessons:", results.length);
        response.json(results);
    } catch (err) {
        console.error(err);
        response.status(500).send("Error fetching lessons");
    }
});

// GET /search - search for lessons
app.get("/search", async function(request, response) {
    try {
        let search = String(request.query.q || "").toLowerCase().trim();

        let collection = db.collection("Lessons List");
        let lessons = await collection.find({}).toArray();

        let results = lessons.filter(function(lesson) {
            return lesson.topic.toLowerCase().includes(search) ||
                   lesson.location.toLowerCase().includes(search) ||
                   String(lesson.price).includes(search) ||
                   String(lesson.space).includes(search);
        });

        response.json(results);

    } catch (err) {
        console.error(err);
        response.status(500).send("Error searching lessons");
    }
});

// POST /orders - save a new order
app.post("/orders", async function(request, response) {
    try {
        let body = request.body;
        let collection = db.collection("orders");

        let result = await collection.insertOne(body);

        console.log("Order saved:", result.insertedId);
        response.json(result);
    } catch (err) {
        console.error(err);
        response.status(500).send("Error saving order");
    }
});

// PUT /lessons/:_id - update a lesson
app.put("/lessons/:_id", async function(request, response) {
    try {
        let collection = db.collection("Lessons List");
        let tempid = request.params._id;

        const query = { _id: new ObjectId(tempid) };
        const updates = { $set: request.body };

        let result = await collection.updateOne(query, updates);

        console.log("Lesson updated:", result);
        response.json(result);
    } catch (err) {
        console.error(err);
        response.status(500).send("Error updating lesson");
    }
});

// GET /teachers - return teacher names and their lesson IDs
app.get("/teachers", async function(request, response) {
    try {
        let teachers = await db.collection("teachers").find({}).toArray();
        response.json(teachers);
    } catch (err) {
        console.error(err);
        response.status(500).send("Error fetching teachers");
    }
});

// GET /enrolment/:lessonid - count purchased spaces for one lesson
app.get("/enrolment/:lessonid", async function(request, response) {
    try {
        let lessonid = request.params.lessonid;
        if (!ObjectId.isValid(lessonid)) {
            return response.status(400).send("Invalid lesson ID");
        }
        lessonid = new ObjectId(lessonid).toString();
        let orders = await db.collection("orders").find({ cart: lessonid }).toArray();
        let enrolment = 0;

        for (let order of orders) {
            for (let id of order.cart) {
                if (id === lessonid) {
                    enrolment++;
                }
            }
        }

        response.json({ lessonid: lessonid, enrolment: enrolment });
    } catch (err) {
        console.error(err);
        response.status(500).send("Error fetching enrolment");
    }
});

// 404 error handler
app.use(function(request, response) {
    response.status(404).send("Page not found!");
});

// Dynamic port
const port = process.env.PORT || 3001;

// Start server
async function startServer() {
    try {
        await client.connect();

        console.log("Connected to MongoDB!");
        console.log("Database:", db.databaseName);

        const server = app.listen(port, function() {
            console.log("App started on port " + port);
        });

        server.on("error", function(err) {
            console.error("Server error:", err.message);
            process.exit(1);
        });

    } catch (err) {
        console.error("Failed to connect to MongoDB:", err.message);
        process.exit(1);
    }
}

startServer();
