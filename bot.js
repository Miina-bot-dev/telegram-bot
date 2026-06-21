const https = require("https");

const TOKEN = "process.env,BOT_TOKEN";
if (!TOKEN) {
  console.log("BOT_TOKEN is missing");
  process.exit(1);
}
const BASE_URL = `https://api.telegram.org/bot${TOKEN}`;

let offset = 0;

function apiRequest(method, data = {}) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);

    const url = new URL(`${BASE_URL}/${method}`);
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let body = "";

      res.on("data", (chunk) => {
        body += chunk;
      });

      res.on("end", () => {
        try {
          const json = JSON.parse(body);
          resolve(json);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on("error", (err) => reject(err));
    req.write(postData);
    req.end();
  });
}

function sendMessage(chatId, text, replyMarkup = null) {
  const data = {
    chat_id: chatId,
    text: text,
  };

  if (replyMarkup) {
    data.reply_markup = replyMarkup;
  }

  return apiRequest("sendMessage", data);
}

function answerCallbackQuery(callbackQueryId, text = "") {
  return apiRequest("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text: text,
  });
}

function getMainMenu() {
  return {
    inline_keyboard: [
      [{ text: "📌 درباره ربات", callback_data: "about" }],
      [{ text: "📞 ارتباط با پشتیبانی", callback_data: "support" }],
      [{ text: "💰 خدمات", callback_data: "services" }],
    ],
  };
}

async function handleMessage(message) {
  const chatId = message.chat.id;
  const text = message.text || "";

  if (text === "/start") {
    await sendMessage(
      chatId,
      "سلام 👋\nبه ربات خوش اومدی.\nیکی از گزینه‌های زیر را انتخاب کن:",
      getMainMenu()
    );
  } else if (text === "/help") {
    await sendMessage(
      chatId,
      "دستورات موجود:\n/start - شروع ربات\n/help - راهنما"
    );
  } else {
    await sendMessage(
      chatId,
      "پیام شما دریافت شد ✅\nبرای دیدن منو /start را بزن."
    );
  }
}

async function handleCallbackQuery(callbackQuery) {
  const data = callbackQuery.data;
  const chatId = callbackQuery.message.chat.id;
  const callbackId = callbackQuery.id;

  await answerCallbackQuery(callbackId);

  if (data === "about") {
    await sendMessage(chatId, "این ربات برای ارائه خدمات و ارتباط با کاربران ساخته شده.");
  } else if (data === "support") {
    await sendMessage(chatId, "برای پشتیبانی، پیام خود را ارسال کنید.");
  } else if (data === "services") {
    await sendMessage(chatId, "خدمات ما به‌زودی اینجا نمایش داده می‌شود.");
  }
}

async function getUpdates() {
  try {
    const result = await apiRequest("getUpdates", {
      offset: offset,
      timeout: 30,
    });

    if (result.ok) {
      for (const update of result.result) {
        offset = update.update_id + 1;

        if (update.message) {
          await handleMessage(update.message);
        } else if (update.callback_query) {
          await handleCallbackQuery(update.callback_query);
        }
      }
    }
  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    setTimeout(getUpdates, 1000);
  }
}

console.log("Bot is running...");
getUpdates();
