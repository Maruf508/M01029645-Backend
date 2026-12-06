// Run once from the backend folder: node create-teachers.js
// Adds fictional teacher data only if the teachers collection is empty.
const dns = require("dns").promises;
dns.setServers(["8.8.8.8"]);
require("dotenv").config({ path: "./config.env" });
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
    process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
const client = new MongoClient(uri);

async function createTeachers() {
    try {
        await client.connect();
        const db = client.db("lessons");
        const collection = db.collection("teachers");
        if (await collection.countDocuments() > 0) {
            console.log("Teachers already exist. No changes made.");
            return;
        }

        let lessons = await db.collection("Lessons List").find({}).toArray();
        let groups = [
            { firstName: "Sarah", lastName: "Wilson", topics: ["Piano Lessons", "Guitar Lessons"] },
            { firstName: "James", lastName: "Brown", topics: ["Football Coaching", "Basketball", "Swimming Lessons"] },
            { firstName: "Emily", lastName: "Clarke", topics: ["Art and Drawing", "Ballet Classes", "Drama and Theatre"] },
            { firstName: "Daniel", lastName: "Patel", topics: ["Coding for Kids"] },
            { firstName: "Sofia", lastName: "Garcia", topics: ["Spanish Classes"] }
        ];

        let teachers = groups.map(function(group) {
            let lessonIDs = group.topics.map(function(topic) {
                let lesson = lessons.find(l => l.topic === topic);
                if (!lesson) {
                    throw new Error("Lesson not found: " + topic);
                }
                return lesson._id.toString();
            });
            return { firstName: group.firstName, lastName: group.lastName, lessonIDs: lessonIDs };
        });

        let result = await collection.insertMany(teachers);
        console.log("Teachers created: " + result.insertedCount);
    } catch (err) {
        console.error("Teacher setup failed:", err.message);
        process.exitCode = 1;
    } finally {
        await client.close();
    }
}

createTeachers();
