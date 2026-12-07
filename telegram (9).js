console.log("🚀 TANA BOT FILE STARTED");


/* =========================================================
   CONFIGURATION
========================================================= */

const BOT_TOKEN =
  process.env.TELEGRAM_BOT_TOKEN;

const SUPABASE_URL =
  process.env.SUPABASE_URL;

const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY;

const BOT1_USERNAME =
  process.env.BOT1_USERNAME ||
  "Tana_registrationbot";

const ADMIN_ID =
  "8279308344";

const REWARD =
  100;


/* =========================================================
   CONFIGURATION CHECK
========================================================= */

console.log(
  "BOT TOKEN:",
  BOT_TOKEN ? "FOUND" : "MISSING"
);

console.log(
  "SUPABASE URL:",
  SUPABASE_URL ? "FOUND" : "MISSING"
);

console.log(
  "SUPABASE KEY:",
  SUPABASE_KEY ? "FOUND" : "MISSING"
);

if (!BOT_TOKEN) {
  throw new Error(
    "TELEGRAM_BOT_TOKEN is missing"
  );
}

if (!SUPABASE_URL) {
  throw new Error(
    "SUPABASE_URL is missing"
  );
}

if (!SUPABASE_KEY) {
  throw new Error(
    "SUPABASE_SECRET_KEY is missing"
  );
}


/* =========================================================
   TELEGRAM API
========================================================= */

async function telegram(
  method,
  data = {}
) {

  const response =
    await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/${method}`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json"
        },

        body:
          JSON.stringify(data)
      }
    );

  const result =
    await response.json();

  if (!result.ok) {

    throw new Error(
      `Telegram: ${
        result.description ||
        "Unknown error"
      }`
    );
  }

  return result;
}


/* =========================================================
   SUPABASE API
========================================================= */

async function supabase(
  path,
  options = {}
) {

  const response =
    await fetch(
      `${SUPABASE_URL}${path}`,
      {
        ...options,

        headers: {
          "Content-Type":
            "application/json",

          apikey:
            SUPABASE_KEY,

          Authorization:
            `Bearer ${SUPABASE_KEY}`,

          ...(options.headers || {})
        }
      }
    );

  const text =
    await response.text();

  if (!response.ok) {

    throw new Error(
      `Supabase ${response.status}: ${text}`
    );
  }

  return text
    ? JSON.parse(text)
    : null;
}


/* =========================================================
   USER KEYBOARD
========================================================= */

function userKeyboard() {

  return {
    reply_markup: {

      keyboard: [

        [
          {
            text:
              "🔗 My Referral Link"
          }
        ],

        [
          {
            text:
              "💰 Balance"
          },

          {
            text:
              "📜 History"
          }
        ],

        [
          {
            text:
              "💸 Withdraw"
          }
        ]

      ],

      resize_keyboard:
        true
    }
  };
}


/* =========================================================
   ADMIN KEYBOARD
========================================================= */

function adminKeyboard() {

  return {
    reply_markup: {

      keyboard: [

        [
          {
            text:
              "🏆 Leaderboard"
          }
        ],

        [
          {
            text:
              "👥 Referral Users"
          }
        ],

        [
          {
            text:
              "💸 Withdrawals"
          }
        ],

        [
          {
            text:
              "📢 Broadcast"
          }
        ],

        [
          {
            text:
              "🏠 Main Menu"
          }
        ]

      ],

      resize_keyboard:
        true
    }
  };
}


/* =========================================================
   SEND MESSAGE
========================================================= */

async function sendMessage(
  chatId,
  text,
  extra = {}
) {

  return telegram(
    "sendMessage",
    {
      chat_id:
        chatId,

      text,

      ...extra
    }
  );
}


/* =========================================================
   GET USER
========================================================= */

async function getUser(
  telegramId
) {

  const rows =
    await supabase(
      `/rest/v1/referral_users?telegram_id=eq.${encodeURIComponent(
        telegramId
      )}&select=*`
    );

  return (
    Array.isArray(rows) &&
    rows.length > 0
  )
    ? rows[0]
    : null;
}


/* =========================================================
   ENSURE USER
========================================================= */

async function ensureUser(
  message
) {

  const telegramId =
    Number(
      message.chat.id
    );

  const existing =
    await getUser(
      telegramId
    );

  if (existing) {
    return existing;
  }

  const user = {

    telegram_id:
      telegramId,

    username:
      message.from?.username ||
      null,

    first_name:
      message.from?.first_name ||
      null,

    balance:
      0,

    successful_referrals:
      0
  };

  const created =
    await supabase(
      "/rest/v1/referral_users",
      {
        method:
          "POST",

        headers: {
          Prefer:
            "return=representation"
        },

        body:
          JSON.stringify(user)
      }
    );

  return Array.isArray(created)
    ? created[0]
    : created;
}


/* =========================================================
   USER MAIN MENU
========================================================= */

async function mainMenu(
  chatId
) {

  await sendMessage(
    chatId,

    `🤝 TANA ACADEMY REFERRAL PROGRAM

Invite students to TANA Academy.

💰 Earn ${REWARD} ETB for every student who registers through your referral link and is successfully approved by admin.

Choose an option below:`,

    userKeyboard()
  );
}


/* =========================================================
   ADMIN MAIN MENU
========================================================= */

async function adminMenu(
  chatId
) {

  await sendMessage(
    chatId,

    `👑 TANA ACADEMY ADMIN PANEL

Welcome to the referral management panel.

Use the buttons below to manage:

👥 Referral users
🏆 Leaderboard
💸 Withdrawals
📢 Broadcasts`,

    adminKeyboard()
  );
}


/* =========================================================
   REFERRAL LINK
========================================================= */

async function referralLink(
  chatId
) {

  const link =
    `https://t.me/${BOT1_USERNAME}?start=ref_${chatId}`;

  await sendMessage(
    chatId,

    `🔗 MY REFERRAL LINK

${link}

📤 Share this link with students.

💰 Reward:
${REWARD} ETB per successful approved referral.

⚠️ The reward is added only after the student is approved by TANA Academy admin.`,

    userKeyboard()
  );
}


/* =========================================================
   BALANCE
========================================================= */

async function balance(
  chatId
) {

  const user =
    await getUser(
      chatId
    );

  const amount =
    Number(
      user?.balance || 0
    );

  const referrals =
    Number(
      user?.successful_referrals ||
      0
    );

  await sendMessage(
    chatId,

    `💰 MY BALANCE

💵 Available:
${amount.toFixed(2)} ETB

👥 Successful Referrals:
${referrals}

🎁 Reward:
${REWARD} ETB per approved referral.`,

    userKeyboard()
  );
}


/* =========================================================
   HISTORY
========================================================= */

async function history(
  chatId
) {

  console.log(
    "📜 HISTORY BUTTON PRESSED:",
    chatId
  );

  try {

    const rows =
      await supabase(
        `/rest/v1/referral_transactions?referrer_telegram_id=eq.${encodeURIComponent(
          chatId
        )}&order=created_at.desc&select=*`
      );

    if (
      !Array.isArray(rows) ||
      rows.length === 0
    ) {

      await sendMessage(
        chatId,

        `📜 REFERRAL HISTORY

You don't have any referral earnings yet.`,

        userKeyboard()
      );

      return;
    }

    const items =
      rows
        .slice(0, 30)
        .map(
          (item, index) => {

            const amount =
              Number(
                item.amount || 0
              );

            const student =
              item.referred_student_telegram_id ||
              item.student_telegram_id ||
              "-";

            const status =
              item.status ||
              "completed";

            const date =
              item.created_at
                ? new Date(
                    item.created_at
                  ).toLocaleString()
                : "-";

            return (
              `${index + 1}. 💰 +${amount.toFixed(2)} ETB\n` +
              `👤 Student:\n${student}\n` +
              `📌 Status:\n${status}\n` +
              `📅 Date:\n${date}`
            );
          }
        );

    await sendMessage(
      chatId,

      `📜 REFERRAL HISTORY

${items.join("\n\n")}`,

      userKeyboard()
    );

  } catch (error) {

    console.error(
      "❌ HISTORY ERROR:",
      error
    );

    await sendMessage(
      chatId,

      `⚠️ COULD NOT LOAD HISTORY

Please try again later.`,

      userKeyboard()
    );
  }
}


/* =========================================================
   WITHDRAWAL STATE
========================================================= */

const withdrawalSessions =
  new Map();


/* =========================================================
   START WITHDRAWAL
========================================================= */

async function startWithdrawal(
  chatId
) {

  const user =
    await getUser(
      chatId
    );

  const currentBalance =
    Number(
      user?.balance || 0
    );

  if (
    currentBalance <= 0
  ) {

    await sendMessage(
      chatId,

      `💸 WITHDRAW

Your available balance is:

${currentBalance.toFixed(2)} ETB

You don't have available referral earnings to withdraw yet.`,

      userKeyboard()
    );

    return;
  }

  withdrawalSessions.set(
    chatId,
    {
      step:
        "account_name"
    }
  );

  await sendMessage(
    chatId,

    `💸 WITHDRAW

Available balance:
${currentBalance.toFixed(2)} ETB

Please enter your account name.`,

    {
      reply_markup: {

        keyboard: [

          [
            {
              text:
                "❌ Cancel"
            }
          ]

        ],

        resize_keyboard:
          true
      }
    }
  );
}


/* =========================================================
   WITHDRAWAL HANDLER
========================================================= */

async function handleWithdrawal(
  chatId,
  text
) {

  const session =
    withdrawalSessions.get(
      chatId
    );

  if (!session) {
    return false;
  }


  /* =====================================================
     ACCOUNT NAME
  ===================================================== */

  if (
    session.step ===
    "account_name"
  ) {

    const accountName =
      String(
        text || ""
      ).trim();

    if (
      accountName.length < 2
    ) {

      await sendMessage(
        chatId,
        "⚠️ Please enter a valid account name."
      );

      return true;
    }

    session.account_name =
      accountName;

    session.step =
      "account_number";

    withdrawalSessions.set(
      chatId,
      session
    );

    await sendMessage(
      chatId,

      `🏦 ACCOUNT NUMBER

Please enter your bank or Telebirr account number.`,

      {
        reply_markup: {

          keyboard: [

            [
              {
                text:
                  "❌ Cancel"
              }
            ]

          ],

          resize_keyboard:
            true
        }
      }
    );

    return true;
  }


  /* =====================================================
     ACCOUNT NUMBER
  ===================================================== */

  if (
    session.step ===
    "account_number"
  ) {

    const accountNumber =
      String(
        text || ""
      ).trim();

    if (
      accountNumber.length < 4
    ) {

      await sendMessage(
        chatId,
        "⚠️ Please enter a valid account number."
      );

      return true;
    }

    session.account_number =
      accountNumber;

    session.step =
      "amount";

    withdrawalSessions.set(
      chatId,
      session
    );

    const user =
      await getUser(
        chatId
      );

    const currentBalance =
      Number(
        user?.balance || 0
      );

    await sendMessage(
      chatId,

      `💰 WITHDRAWAL AMOUNT

Available:
${currentBalance.toFixed(2)} ETB

Enter the amount you want to withdraw.`,

      {
        reply_markup: {

          keyboard: [

            [
              {
                text:
                  "❌ Cancel"
              }
            ]

          ],

          resize_keyboard:
            true
        }
      }
    );

    return true;
  }


  /* =====================================================
     AMOUNT
  ===================================================== */

  if (
    session.step ===
    "amount"
  ) {

    const amount =
      Number(
        String(
          text || ""
        ).trim()
      );

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {

      await sendMessage(
        chatId,
        "⚠️ Please enter a valid amount."
      );

      return true;
    }

    const user =
      await getUser(
        chatId
      );

    const currentBalance =
      Number(
        user?.balance || 0
      );

    if (
      amount > currentBalance
    ) {

      await sendMessage(
        chatId,

        `⚠️ INSUFFICIENT BALANCE

Available:
${currentBalance.toFixed(2)} ETB

Requested:
${amount.toFixed(2)} ETB

Please enter an amount within your available balance.`
      );

      return true;
    }

    try {

      console.log(
        "CREATING WITHDRAWAL:",
        {
          telegram_id:
            Number(chatId),

          account_name:
            session.account_name,

          account_number:
            session.account_number,

          amount
        }
      );

      await supabase(
        "/rest/v1/rpc/create_withdrawal",
        {
          method:
            "POST",

          body:
            JSON.stringify({

              p_telegram_id:
                Number(chatId),

              p_account_name:
                session.account_name,

              p_account_number:
                session.account_number,

              p_amount:
                amount

            })
        }
      );

      withdrawalSessions.delete(
        chatId
      );

      await sendMessage(
        chatId,

        `✅ WITHDRAWAL REQUESTED

💰 Amount:
${amount.toFixed(2)} ETB

🏦 Account:
${session.account_name}

🔢 Account Number:
${session.account_number}

⏳ Status:
Pending admin processing.

Your available balance has been reserved for this withdrawal.`,

        userKeyboard()
      );

      await sendMessage(
        ADMIN_ID,

        `💸 NEW WITHDRAWAL REQUEST

👤 Telegram ID:
${chatId}

🏦 Account Name:
${session.account_name}

🔢 Account Number:
${session.account_number}

💰 Amount:
${amount.toFixed(2)} ETB

⏳ Status:
Pending

👉 Open Admin → Withdrawals to process this request.`
      );

    } catch (error) {

      console.error(
        "❌ WITHDRAWAL ERROR:",
        error
      );

      await sendMessage(
        chatId,

        `❌ WITHDRAWAL FAILED

Your balance was NOT changed.

Please try again later.`,

        userKeyboard()
      );
    }

    return true;
  }

  return false;
}


/* =========================================================
   ADMIN — REFERRAL USERS
========================================================= */

async function referralUsers(
  chatId
) {

  try {

    const rows =
      await supabase(
        "/rest/v1/referral_users?order=successful_referrals.desc&select=*"
      );

    if (
      !Array.isArray(rows) ||
      rows.length === 0
    ) {

      await sendMessage(
        chatId,

        "👥 No referral users found.",

        adminKeyboard()
      );

      return;
    }

    const items =
      rows
        .slice(0, 50)
        .map(
          (user, index) => {

            return (
              `${index + 1}. 👤 ${
                user.first_name ||
                user.username ||
                "Unknown"
              }\n` +
              `🆔 Telegram ID: ${
                user.telegram_id ||
                "-"
              }\n` +
              `💰 Balance: ${
                Number(
                  user.balance || 0
                ).toFixed(2)
              } ETB\n` +
              `👥 Referrals: ${
                Number(
                  user.successful_referrals ||
                  0
                )
              }`
            );
          }
        );

    await sendMessage(
      chatId,

      `👥 REFERRAL USERS

${items.join("\n\n")}`,

      adminKeyboard()
    );

  } catch (error) {

    console.error(
      "❌ REFERRAL USERS ERROR:",
      error
    );

    await sendMessage(
      chatId,

      `⚠️ Could not load referral users.

${error.message}`,

      adminKeyboard()
    );
  }
}


/* =========================================================
   ADMIN — LEADERBOARD
========================================================= */

async function leaderboard(
  chatId
) {

  try {

    const rows =
      await supabase(
        "/rest/v1/referral_users?order=successful_referrals.desc&limit=20&select=*"
      );

    if (
      !Array.isArray(rows) ||
      rows.length === 0
    ) {

      await sendMessage(
        chatId,

        "🏆 No referral users yet.",

        adminKeyboard()
      );

      return;
    }

    const items =
      rows.map(
        (user, index) => {

          const name =
            user.first_name ||
            user.username ||
            `User ${user.telegram_id}`;

          const referrals =
            Number(
              user.successful_referrals ||
              0
            );

          return (
            `${index + 1}. ${name}\n` +
            `👥 ${referrals} successful referrals\n` +
            `💰 ${Number(
              user.balance || 0
            ).toFixed(2)} ETB`
          );
        }
      );

    await sendMessage(
      chatId,

      `🏆 REFERRAL LEADERBOARD

${items.join("\n\n")}`,

      adminKeyboard()
    );

  } catch (error) {

    console.error(
      "❌ LEADERBOARD ERROR:",
      error
    );

    await sendMessage(
      chatId,

      `⚠️ Could not load leaderboard.

${error.message}`,

      adminKeyboard()
    );
  }
}


/* =========================================================
   ADMIN — WITHDRAWALS
========================================================= */

async function withdrawals(
  chatId
) {

  console.log(
    "💸 ADMIN WITHDRAWALS OPENED"
  );

  try {

    const rows =
      await supabase(
        "/rest/v1/withdrawals?order=created_at.desc&select=*"
      );

    if (
      !Array.isArray(rows) ||
      rows.length === 0
    ) {

      await sendMessage(
        chatId,

        `💸 WITHDRAWALS

No withdrawal requests found.`,

        adminKeyboard()
      );

      return;
    }

    for (
      const item of rows
    ) {

      const status =
        String(
          item.status ||
          "pending"
        ).toLowerCase();

      let extra = {};


      if (
        status ===
        "pending"
      ) {

        extra = {

          reply_markup: {

            inline_keyboard: [

              [

                {
                  text:
                    "✅ Approve",

                  callback_data:
                    `withdraw_approve_${item.id}`
                },

                {
                  text:
                    "❌ Reject",

                  callback_data:
                    `withdraw_reject_${item.id}`
                }

              ]

            ]
          }
        };
      }


      await sendMessage(
        chatId,

        `💸 WITHDRAWAL

🆔 Request ID:
${item.id}

👤 Telegram ID:
${item.telegram_id || "-"}

🏦 Account Name:
${item.account_name || "-"}

🔢 Account Number:
${item.account_number || "-"}

💰 Amount:
${Number(
  item.amount || 0
).toFixed(2)} ETB

📌 Status:
${item.status || "pending"}

📅 Date:
${
  item.created_at
    ? new Date(
        item.created_at
      ).toLocaleString()
    : "-"
}

${
  item.processed_at
    ? `\n✅ Processed:
${new Date(
  item.processed_at
).toLocaleString()}`
    : ""
}`,

        extra
      );
    }

    await sendMessage(
      chatId,

      "👑 Admin withdrawal panel",

      adminKeyboard()
    );

  } catch (error) {

    console.error(
      "❌ ADMIN WITHDRAWALS ERROR:",
      error
    );

    await sendMessage(
      chatId,

      `⚠️ Could not load withdrawals.

Error:
${error.message}`,

      adminKeyboard()
    );
  }
}


/* =========================================================
   APPROVE WITHDRAWAL
========================================================= */

async function approveWithdrawal(
  withdrawalId
) {

  console.log(
    "✅ APPROVE WITHDRAWAL:",
    withdrawalId
  );

  const id =
    Number(
      withdrawalId
    );

  if (
    !Number.isInteger(id) ||
    id <= 0
  ) {

    await sendMessage(
      ADMIN_ID,
      "⚠️ Invalid withdrawal ID."
    );

    return;
  }

  try {

    const rows =
      await supabase(
        `/rest/v1/withdrawals?id=eq.${id}&select=*`
      );

    const withdrawal =
      Array.isArray(rows) &&
      rows.length > 0
        ? rows[0]
        : null;

    if (!withdrawal) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ WITHDRAWAL NOT FOUND

🆔 Request:
${id}`
      );

      return;
    }

    const status =
      String(
        withdrawal.status ||
        "pending"
      ).toLowerCase();

    if (
      status ===
      "approved"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ THIS WITHDRAWAL IS ALREADY APPROVED

🆔 Request:
${id}`
      );

      return;
    }

    if (
      status ===
      "rejected"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ THIS WITHDRAWAL WAS ALREADY REJECTED

🆔 Request:
${id}`
      );

      return;
    }


    await supabase(
      "/rest/v1/rpc/approve_withdrawal",
      {
        method:
          "POST",

        body:
          JSON.stringify({
            p_withdrawal_id:
              id
          })
      }
    );


    const updatedRows =
      await supabase(
        `/rest/v1/withdrawals?id=eq.${id}&select=*`
      );

    const updated =
      Array.isArray(updatedRows) &&
      updatedRows.length > 0
        ? updatedRows[0]
        : null;

    if (!updated) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ Approval completed but the withdrawal could not be read again.

🆔 Request:
${id}`
      );

      return;
    }

    const updatedStatus =
      String(
        updated.status ||
        ""
      ).toLowerCase();

    if (
      updatedStatus !==
      "approved"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ WITHDRAWAL APPROVAL COULD NOT BE VERIFIED

🆔 Request:
${id}

📌 Current Status:
${updated.status || "-"}`
      );

      return;
    }


    await sendMessage(
      ADMIN_ID,

      `✅ WITHDRAWAL APPROVED

🆔 Request:
${id}

👤 Telegram ID:
${updated.telegram_id || "-"}

🏦 Account Name:
${updated.account_name || "-"}

🔢 Account Number:
${updated.account_number || "-"}

💰 Amount:
${Number(
  updated.amount || 0
).toFixed(2)} ETB

📌 Status:
${updated.status}

✅ Withdrawal approved successfully.`
    );


    if (
      updated.telegram_id
    ) {

      try {

        await sendMessage(
          String(
            updated.telegram_id
          ),

          `✅ WITHDRAWAL APPROVED

💰 Amount:
${Number(
  updated.amount || 0
).toFixed(2)} ETB

🏦 Account:
${updated.account_name || "-"}

🔢 Account Number:
${updated.account_number || "-"}

📌 Status:
Approved

Your withdrawal has been approved by TANA Academy admin. 💰`,

          userKeyboard()
        );

      } catch (error) {

        console.error(
          "⚠️ USER APPROVAL MESSAGE ERROR:",
          error.message
        );
      }
    }

  } catch (error) {

    console.error(
      "❌ APPROVE WITHDRAWAL ERROR:",
      error
    );

    await sendMessage(
      ADMIN_ID,

      `⚠️ WITHDRAWAL APPROVAL FAILED

🆔 Request:
${withdrawalId}

Error:
${error.message}`
    );
  }
}


/* =========================================================
   REJECT WITHDRAWAL
========================================================= */

async function rejectWithdrawal(
  withdrawalId
) {

  console.log(
    "❌ REJECT WITHDRAWAL:",
    withdrawalId
  );

  const id =
    Number(
      withdrawalId
    );

  if (
    !Number.isInteger(id) ||
    id <= 0
  ) {

    await sendMessage(
      ADMIN_ID,
      "⚠️ Invalid withdrawal ID."
    );

    return;
  }

  try {

    const rows =
      await supabase(
        `/rest/v1/withdrawals?id=eq.${id}&select=*`
      );

    const withdrawal =
      Array.isArray(rows) &&
      rows.length > 0
        ? rows[0]
        : null;

    if (!withdrawal) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ WITHDRAWAL NOT FOUND

🆔 Request:
${id}`
      );

      return;
    }

    const status =
      String(
        withdrawal.status ||
        "pending"
      ).toLowerCase();

    if (
      status ===
      "rejected"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ THIS WITHDRAWAL IS ALREADY REJECTED

🆔 Request:
${id}`
      );

      return;
    }

    if (
      status ===
      "approved"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ THIS WITHDRAWAL IS ALREADY APPROVED

🆔 Request:
${id}`
      );

      return;
    }


    await supabase(
      "/rest/v1/rpc/reject_withdrawal",
      {
        method:
          "POST",

        body:
          JSON.stringify({
            p_withdrawal_id:
              id
          })
      }
    );


    const updatedRows =
      await supabase(
        `/rest/v1/withdrawals?id=eq.${id}&select=*`
      );

    const updated =
      Array.isArray(updatedRows) &&
      updatedRows.length > 0
        ? updatedRows[0]
        : null;

    if (!updated) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ Rejection completed but the withdrawal could not be read again.

🆔 Request:
${id}`
      );

      return;
    }

    const updatedStatus =
      String(
        updated.status ||
        ""
      ).toLowerCase();

    if (
      updatedStatus !==
      "rejected"
    ) {

      await sendMessage(
        ADMIN_ID,

        `⚠️ WITHDRAWAL REJECTION COULD NOT BE VERIFIED

🆔 Request:
${id}

📌 Current Status:
${updated.status || "-"}`
      );

      return;
    }


    await sendMessage(
      ADMIN_ID,

      `❌ WITHDRAWAL REJECTED

🆔 Request:
${id}

👤 Telegram ID:
${updated.telegram_id || "-"}

🏦 Account Name:
${updated.account_name || "-"}

🔢 Account Number:
${updated.account_number || "-"}

💰 Amount:
${Number(
  updated.amount || 0
).toFixed(2)} ETB

📌 Status:
${updated.status}

💰 The reserved balance has been returned to the user's referral balance.`
    );


    if (
      updated.telegram_id
    ) {

      try {

        await sendMessage(
          String(
            updated.telegram_id
          ),

          `❌ WITHDRAWAL REJECTED

💰 Amount:
${Number(
  updated.amount || 0
).toFixed(2)} ETB

🏦 Account:
${updated.account_name || "-"}

🔢 Account Number:
${updated.account_number || "-"}

📌 Status:
Rejected

Your withdrawal request was rejected by TANA Academy admin.

💰 The amount has been returned to your referral balance.`,

          userKeyboard()
        );

      } catch (error) {

        console.error(
          "⚠️ USER REJECTION MESSAGE ERROR:",
          error.message
        );
      }
    }

  } catch (error) {

    console.error(
      "❌ REJECT WITHDRAWAL ERROR:",
      error
    );

    await sendMessage(
      ADMIN_ID,

      `⚠️ WITHDRAWAL REJECTION FAILED

🆔 Request:
${withdrawalId}

Error:
${error.message}`
    );
  }
}


/* =========================================================
   BROADCAST STATE
========================================================= */

const broadcastSessions =
  new Set();


/* =========================================================
   START BROADCAST
========================================================= */

async function startBroadcast(
  chatId
) {

  broadcastSessions.add(
    chatId
  );

  await sendMessage(
    chatId,

    `📢 BROADCAST

Send the message you want to send to all referral users.

❌ Press Cancel to stop.`,

    {
      reply_markup: {

        keyboard: [

          [
            {
              text:
                "❌ Cancel"
            }
          ]

        ],

        resize_keyboard:
          true
      }
    }
  );
}


/* =========================================================
   BROADCAST
========================================================= */

async function broadcast(
  chatId,
  text
) {

  try {

    const users =
      await supabase(
        "/rest/v1/referral_users?select=telegram_id"
      );

    let sent =
      0;

    let failed =
      0;

    for (
      const user of
      users || []
    ) {

      if (
        !user.telegram_id
      ) {
        continue;
      }

      try {

        await sendMessage(
          String(
            user.telegram_id
          ),
          text
        );

        sent++;

        await new Promise(
          resolve =>
            setTimeout(
              resolve,
              60
            )
        );

      } catch (error) {

        failed++;

        console.error(
          "BROADCAST FAILED:",
          user.telegram_id,
          error.message
        );
      }
    }

    await sendMessage(
      chatId,

      `📢 BROADCAST COMPLETE

✅ Sent:
${sent}

❌ Failed:
${failed}`,

      adminKeyboard()
    );

  } catch (error) {

    console.error(
      "❌ BROADCAST ERROR:",
      error
    );

    await sendMessage(
      chatId,

      `⚠️ Broadcast failed.

Error:
${error.message}`,

      adminKeyboard()
    );

  } finally {

    broadcastSessions.delete(
      chatId
    );
  }
}


/* =========================================================
   CALLBACK QUERY HANDLER
========================================================= */

async function handleCallbackQuery(
  callbackQuery
) {

  if (!callbackQuery) {
    return;
  }

  const callbackId =
    callbackQuery.id;

  const chatId =
    String(
      callbackQuery.message?.chat?.id ||
      ""
    );

  const data =
    String(
      callbackQuery.data ||
      ""
    ).trim();


  console.log(
    `CALLBACK [${chatId}]: ${data}`
  );


  /* =======================================================
     SECURITY
  ======================================================= */

  if (
    chatId !== ADMIN_ID
  ) {

    try {

      await telegram(
        "answerCallbackQuery",
        {
          callback_query_id:
            callbackId,

          text:
            "⛔ Unauthorized.",

          show_alert:
            true
        }
      );

    } catch (error) {

      console.error(
        "UNAUTHORIZED CALLBACK ERROR:",
        error
      );
    }

    return;
  }


  /* =======================================================
     ANSWER CALLBACK
  ======================================================= */

  try {

    await telegram(
      "answerCallbackQuery",
      {
        callback_query_id:
          callbackId
      }
    );

  } catch (error) {

    console.error(
      "CALLBACK ANSWER ERROR:",
      error
    );
  }


  /* =======================================================
     APPROVE
  ======================================================= */

  if (
    data.startsWith(
      "withdraw_approve_"
    )
  ) {

    const withdrawalId =
      data
        .substring(
          "withdraw_approve_".length
        )
        .trim();

    if (
      !/^\d+$/.test(
        withdrawalId
      )
    ) {

      await sendMessage(
        ADMIN_ID,
        "⚠️ Invalid withdrawal ID.",
        adminKeyboard()
      );

      return;
    }

    await approveWithdrawal(
      withdrawalId
    );

    return;
  }


  /* =======================================================
     REJECT
  ======================================================= */

  if (
    data.startsWith(
      "withdraw_reject_"
    )
  ) {

    const withdrawalId =
      data
        .substring(
          "withdraw_reject_".length
        )
        .trim();

    if (
      !/^\d+$/.test(
        withdrawalId
      )
    ) {

      await sendMessage(
        ADMIN_ID,
        "⚠️ Invalid withdrawal ID.",
        adminKeyboard()
      );

      return;
    }

    await rejectWithdrawal(
      withdrawalId
    );

    return;
  }


  console.log(
    "UNKNOWN CALLBACK:",
    data
  );
}


/* =========================================================
   MESSAGE HANDLER
========================================================= */

async function handleMessage(
  message
) {

  if (
    !message ||
    !message.chat
  ) {
    return;
  }

  const chatId =
    String(
      message.chat.id
    );

  const text =
    String(
      message.text ||
      ""
    ).trim();


  console.log(
    `[${chatId}] ${text}`
  );


  /* =======================================================
     START
  ======================================================= */

  if (
    text.startsWith(
      "/start"
    )
  ) {

    try {

      await ensureUser(
        message
      );

    } catch (error) {

      console.error(
        "❌ ENSURE USER ERROR:",
        error
      );

      await sendMessage(
        chatId,
        "⚠️ Unable to load your account. Please try again."
      );

      return;
    }

    if (
      chatId === ADMIN_ID
    ) {

      await adminMenu(
        chatId
      );

    } else {

      await mainMenu(
        chatId
      );
    }

    return;
  }


  /* =======================================================
     ADMIN COMMAND
  ======================================================= */

  if (
    text === "/admin"
  ) {

    if (
      chatId !== ADMIN_ID
    ) {

      await sendMessage(
        chatId,
        "⛔ Unauthorized."
      );

      return;
    }

    await adminMenu(
      chatId
    );

    return;
  }


  /* =======================================================
     ADMIN BROADCAST SESSION
  ======================================================= */

  if (
    chatId === ADMIN_ID &&
    broadcastSessions.has(
      chatId
    )
  ) {

    if (
      text === "❌ Cancel"
    ) {

      broadcastSessions.delete(
        chatId
      );

      await adminMenu(
        chatId
      );

      return;
    }

    if (!text) {

      await sendMessage(
        chatId,
        "⚠️ Please send a message to broadcast."
      );

      return;
    }

    await broadcast(
      chatId,
      text
    );

    return;
  }


  /* =======================================================
     CANCEL
  ======================================================= */

  if (
    text === "❌ Cancel"
  ) {

    withdrawalSessions.delete(
      chatId
    );

    broadcastSessions.delete(
      chatId
    );

    if (
      chatId === ADMIN_ID
    ) {

      await adminMenu(
        chatId
      );

    } else {

      await mainMenu(
        chatId
      );
    }

    return;
  }


  /* =======================================================
     HISTORY
  ======================================================= */

  if (
    chatId !== ADMIN_ID &&
    text === "📜 History"
  ) {

    await history(
      chatId
    );

    return;
  }


  /* =======================================================
     USER WITHDRAWAL SESSION
  ======================================================= */

  if (
    chatId !== ADMIN_ID
  ) {

    try {

      const handled =
        await handleWithdrawal(
          chatId,
          text
        );

      if (
        handled
      ) {
        return;
      }

    } catch (error) {

      console.error(
        "❌ WITHDRAWAL SESSION ERROR:",
        error
      );

      await sendMessage(
        chatId,
        "⚠️ Something went wrong with your withdrawal request."
      );

      return;
    }
  }


  /* =======================================================
     USER MENU
  ======================================================= */

  if (
    text ===
    "🔗 My Referral Link"
  ) {

    await referralLink(
      chatId
    );

    return;
  }


  if (
    text ===
    "💰 Balance"
  ) {

    await balance(
      chatId
    );

    return;
  }


  if (
    text ===
    "💸 Withdraw"
  ) {

    await startWithdrawal(
      chatId
    );

    return;
  }


  /* =======================================================
     ADMIN MENU
  ======================================================= */

  if (
    chatId === ADMIN_ID
  ) {

    if (
      text ===
      "🏆 Leaderboard"
    ) {

      await leaderboard(
        chatId
      );

      return;
    }


    if (
      text ===
      "👥 Referral Users"
    ) {

      await referralUsers(
        chatId
      );

      return;
    }


    if (
      text ===
      "💸 Withdrawals"
    ) {

      await withdrawals(
        chatId
      );

      return;
    }


    if (
      text ===
      "📢 Broadcast"
    ) {

      await startBroadcast(
        chatId
      );

      return;
    }


    if (
      text ===
      "🏠 Main Menu"
    ) {

      await adminMenu(
        chatId
      );

      return;
    }
  }


  /* =======================================================
     UNKNOWN MESSAGE
  ======================================================= */

  await sendMessage(
    chatId,

    "Please use the buttons below.",

    chatId === ADMIN_ID
      ? adminKeyboard()
      : userKeyboard()
  );
}


/* =========================================================
   UPDATE HANDLER
========================================================= */

async function handleUpdate(
  update
) {

  if (!update) {
    return;
  }


  /* =======================================================
     MESSAGE
  ======================================================= */

  if (
    update.message
  ) {

    await handleMessage(
      update.message
    );

    return;
  }


  /* =======================================================
     CALLBACK QUERY
  ======================================================= */

  if (
    update.callback_query
  ) {

    await handleCallbackQuery(
      update.callback_query
    );

    return;
  }
}


/* =========================================================
   START BOT
========================================================= */

async function startBot() {

  console.log(
    "========================================"
  );

  console.log(
    "🚀 TANA ACADEMY REFERRAL BOT"
  );

  console.log(
    "Starting..."
  );

  console.log(
    "========================================"
  );


  /* =======================================================
     TELEGRAM CONNECTION TEST
  ======================================================= */

  const me =
    await telegram(
      "getMe"
    );

  if (
    !me ||
    !me.ok ||
    !me.result
  ) {

    throw new Error(
      "Telegram getMe failed."
    );
  }


  console.log(
    `✅ Connected to @${me.result.username}`
  );


  /* =======================================================
     DELETE WEBHOOK
  ======================================================= */

  const webhookResult =
    await telegram(
      "deleteWebhook",
      {
        drop_pending_updates:
          false
      }
    );

  if (
    !webhookResult ||
    !webhookResult.ok
  ) {

    throw new Error(
      "Failed to delete Telegram webhook."
    );
  }


  console.log(
    "✅ Webhook deleted."
  );


  /* =======================================================
     POLLING
  ======================================================= */

  console.log(
    "📡 Starting Telegram polling..."
  );

  let offset =
    0;


  while (true) {

    try {

      const result =
        await telegram(
          "getUpdates",
          {
            offset:
              offset,

            timeout:
              50,

            allowed_updates: [
              "message",
              "callback_query"
            ]
          }
        );


      if (
        !result ||
        !result.ok
      ) {

        console.error(
          "❌ GET UPDATES FAILED:",
          result
        );

        await new Promise(
          resolve =>
            setTimeout(
              resolve,
              5000
            )
        );

        continue;
      }


      for (
        const update of
        result.result || []
      ) {

        offset =
          update.update_id + 1;

        try {

          await handleUpdate(
            update
          );

        } catch (error) {

          console.error(
            "❌ UPDATE ERROR:",
            error
          );
        }
      }

    } catch (error) {

      console.error(
        "❌ POLLING ERROR:",
        error
      );

      console.log(
        "🔄 Retrying in 5 seconds..."
      );

      await new Promise(
        resolve =>
          setTimeout(
            resolve,
            5000
          )
      );
    }
  }
}


/* =========================================================
   RUN BOT
========================================================= */

startBot()
  .catch(
    error => {

      console.error(
        "❌ FATAL ERROR:",
        error
      );

      process.exit(1);
    }
  );
