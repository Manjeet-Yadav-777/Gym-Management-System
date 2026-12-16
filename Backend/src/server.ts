import app from "./app.js";
import { env } from "./config/env.js";
import { runScheduledRemindersForAllTenants } from "./modules/automation/automation.service.js";

const DAILY_MS = 24 * 60 * 60 * 1000;

app.listen(env.PORT, () => {
  console.log(`DumbleBee API running on http://localhost:${env.PORT}`);

  setInterval(() => {
    runScheduledRemindersForAllTenants().catch((err) => {
      console.error("Daily WhatsApp scheduler error:", err);
    });
  }, DAILY_MS);
});
