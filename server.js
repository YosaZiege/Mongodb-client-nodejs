const express = require("express");
const productsRoutes = require("./routes/products");
const { MongoClient } = require("mongodb");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT;
const uri = process.env.MONGO_URI;

const client = new MongoClient(uri);

async function connectDB() {
   try {
      await client.connect();
      console.log("Connection Done!!");

      const db = client.db();
      app.locals.db = db;
   } catch (error) {
      console.log("Connection echouer !!", error);
      process.exit(1);
   }
}

connectDB();

app.get("/", (req, res) => {
   res.send("Server is running");
});
app.use("/api/products", productsRoutes);
app.listen(PORT, () => {
   console.log(`🚀 Server running on port ${PORT}`);
});
