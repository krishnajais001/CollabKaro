import app from "./app.js";

import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

let Port = process.env.PORT;



app.listen(Port, () => {
  console.log(`Backend running at Port : http://localhost:${Port}`);
});