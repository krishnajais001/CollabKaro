import express from "express";
const app = express();

import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

let Port = process.env.PORT;

app.get("/", (req, res) => {
  console.log("Request Recived");
  res.send(`Started to Backend Project Mangement API`);
});

app.get("/users", (req, res) => {
  console.log("Request Recived");
  res.send(`Welcome to Users Route`);
});

app.listen(Port, () => {
  console.log(`Backend running at Port : http://localhost:${Port}`);
});