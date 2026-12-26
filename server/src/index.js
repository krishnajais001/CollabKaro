import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

import app from "./app.js";
import connectDB from "./config/dbConnect.js";

const Port = process.env.PORT || 8000;

connectDB()
  .then(() => {
    app.listen(Port, () => {
      console.log(`Backend running at Port : http://localhost:${Port}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });
