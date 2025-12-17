const express = require("express");
const router = express.Router();

router.get("/", async (req, res) => {
   try {
      const db = req.app.locals.db;
      const collection = db.collection("products");

      let { page = 1, limit = 10, category, search, sort } = req.query;

      page = parseInt(page);
      limit = parseInt(limit);

      // Validate pagination parameters
      if (page < 1) page = 1;
      if (limit < 1 || limit > 100) limit = 10; // Add a reasonable upper limit

      const filter = {};

      if (category) {
         filter.category = category;
      }

      if (search) {
         filter.$or = [
            { title: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
         ];
      }

      let sortOption = {};
      if (sort) {
         if (sort.startsWith("-")) {
            sortOption[sort.substring(1)] = -1; // décroissant
         } else {
            sortOption[sort] = 1; // croissant
         }
      }

      const skip = (page - 1) * limit;

      const products = await collection
         .find(filter)
         .sort(sortOption)
         .skip(skip)
         .limit(limit)
         .toArray();

      const totalProducts = await collection.countDocuments(filter);

      res.json({
         page,
         limit,
         totalProducts,
         totalPages: Math.ceil(totalProducts / limit),
         products,
      });
   } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
   }
});

router.get("/stats", async (req, res) => {
   try {
      const db = req.app.locals.db;
      const collection = db.collection("products");

      const statsByCategory = await collection
         .aggregate([
            {
               $group: {
                  _id: "$category",
                  totalProducts: { $sum: 1 },
                  averagePrice: { $avg: "$price" },
                  maxPrice: { $max: "$price" },
                  minPrice: { $min: "$price" },
               },
            },
            {
               $sort: { averagePrice: -1 },
            },
            {
               $project: {
                  _id: 0,
                  categoryName: "$_id",
                  totalProducts: 1,
                  averagePrice: { $round: ["$averagePrice", 2] },
                  maxPrice: 1,
                  minPrice: 1,
               },
            },
         ])
         .toArray();

      const topRatedProducts = await collection
         .aggregate([
            {
               $match: { price: { $gt: 500 } },
            },
            {
               $sort: { rating: -1 },
            },
            {
               $limit: 5,
            },
            {
               $project: {
                  _id: 0,
                  title: 1,
                  price: 1,
                  rating: 1,
               },
            },
         ])
         .toArray();

      const stockByBrand = await collection
         .aggregate([
            {
               $group: {
                  _id: "$brand",
                  totalStock: { $sum: "$stock" },
                  totalValue: {
                     $sum: { $multiply: ["$price", "$stock"] },
                  },
               },
            },
            {
               $sort: { totalValue: -1 },
            },
            {
               $project: {
                  _id: 0,
                  brand: "$_id",
                  totalStock: 1,
                  totalValue: { $round: ["$totalValue", 2] },
               },
            },
         ])
         .toArray();
      // Reponse Finale
      res.json({
         statsByCategory,
         topRatedProducts,
         stockByBrand,
      });
   } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
   }
});

module.exports = router;
