<div align="center">

# IOU — UPI-First Expense & IOU Tracker

A lightweight, mobile-first IOU and expense-splitting app for India built with **Expo (React Native)**, **Firebase**, and **UPI deep linking**.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

</div>

---

## Screenshots

| Login | Home & Balances | Inbox |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/login.png" width="240" alt="Login" /> | <img src="./docs/screenshots/home.png" width="240" alt="Home & Balances" /> | <img src="./docs/screenshots/inbox.png" width="240" alt="Inbox" /> |

---

## Features

- **Authentication:** Email/Password sign-up & login + **Continue with Google** (`expo-auth-session`), persisted with `AsyncStorage`.
- **Quick Add & Group Split:**
  - *I paid* / *They paid* toggle with custom numpad and live preview.
  - **2-person equal split** or **Group / multi-person split**.
  - **Recent friends** chips & **Contacts picker** (`expo-contacts`).
  - Quick category chips (*Chai, Milk, Food, Auto, Other*).
- **Confirm / Dispute Workflow:**
  - Real-time **Inbox** (`onSnapshot`) where the other party can **Confirm** or **Dispute** entries.
  - Disputed entries can be edited or deleted by the creator.
- **Balances & Activity:**
  - Per-person net balances calculated from confirmed entries only.
  - Search friends, filter (*All / Owe you / You owe*), and **This month** summary.
  - Full per-person activity history with **Old due** (>7 days) badges.
- **UPI Settlement & Reminders:**
  - **Pay via UPI** (`upi://pay` deep link) + **Mark as paid** with recipient confirmation.
  - **Remind** (in-app + Expo Push Notification) and **WhatsApp** reminder.
- **Bilingual & OTA:**
  - **English / हिन्दी** language toggle in Profile.
  - **EAS Update** (`expo-updates`) for in-app over-the-air updates.

---

## Project Structure

```text
iou-app/
├── App.js                  # Entry point, fonts, auth gate, bottom tab bar, OTA check
├── firebase.js             # Firebase Auth (AsyncStorage) & Firestore init
├── theme.js                # Colors, spacing, radius, Plus Jakarta Sans typography
├── firestore.rules         # Hardened Firestore security rules
├── components/             # Reusable UI (ScreenBackground, Button, Card, Chip, Avatar, etc.)
├── screens/                # AuthScreen, BalancesScreen, HistoryScreen, AddScreen, InboxScreen, ProfileScreen
└── utils/                  # format.js, i18n.js (EN/HI), notifications.js
```

---

## Local Setup

1. **Clone & install dependencies**
   ```bash
   git clone https://github.com/Adarshhspeaks/split-iou.git
   cd split-iou
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your Firebase & Google OAuth keys:
   ```bash
   cp .env.example .env
   ```

3. **Deploy Firestore Security Rules**
   Copy the contents of [`firestore.rules`](./firestore.rules) into **Firebase Console → Firestore Database → Rules** and publish.

4. **Run the app**
   ```bash
   npx expo start -c
   ```
