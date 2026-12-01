import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

await connectDB();
app.listen(env.port, () => console.log(`API chạy tại http://localhost:${env.port}`));
