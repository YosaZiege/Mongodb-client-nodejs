const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);

async function seedProducts() {
   try {
      await client.connect();
      console.log("!!!!!!! Connected to MongoDB");

      const db = client.db();
      const productsCollection = db.collection("products");

      const response = await fetch("https://dummyjson.com/products");
      const data = await response.json();
      const products = data.products;

      await productsCollection.deleteMany({});
      console.log("Vidage to la Collections Products");

      await productsCollection.insertMany(products);
      console.log(`${products.length} Produits Inserer`);
   } catch (error) {
      console.error("Seeding error:", error);
   } finally {
      // 5. Déconnexion MongoDB
      await client.close();
      console.log("MongoDB connection closed");
   }
}

seedProducts();
