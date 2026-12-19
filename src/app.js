import express from "express";
import cors from "cors";
import healthCheckRouter from "./routes/healthcheck.routes.js";
const app = express();

/// basic configuration
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cors({}));

// cors configurations
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "http://locahost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.get("/", (req, res) => {
  res.send(`Welcome to Backend Project Mangement API`);
});

// Health Check route
app.use("/api/V1/healthcheck", healthCheckRouter);



export default app;
