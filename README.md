# IOU — UPI-First Expense & IOU Tracker

A lightweight, mobile-first IOU and expense-splitting app built with **Expo (React Native)**, **Firebase (Auth + Firestore)**, and **UPI deep linking** for India.

---

## Screenshots

<p align="center">
  <img src="./docs/screenshots/balances.jpg" width="250" alt="Balances" />
  <img src="./docs/screenshots/history.jpg" width="250" alt="History & UPI" />
  <img src="./docs/screenshots/profile.jpg" width="250" alt="Profile" />
</p>

---

## Features

- **Authentication:** Email/Password sign-up & login + **Continue with Google** (`expo-auth-session`), persisted with `AsyncStorage`.
- **Add Entry:**
  - *I paid* / *They paid* toggle with custom numpad and live preview.
  - **2-person equal split** or **Group / multi-person split**.
  - **Recent friends** chips & **Contacts picker** (`expo-contacts`).
  - Quick category chips (*Chai, Milk, Food, Auto, Other*).
- **Confirm / Dispute Workflow:**
  - Real-time **Inbox** (`onSnapshot`) where the other person can **Confirm** or **Dispute** entries.
  - Disputed entries can be edited or deleted by the creator.
- **Balances & History:**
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

## Tech Stack

- **Frontend:** Expo SDK 58, React Native, `expo-linear-gradient`, `@expo-google-fonts/plus-jakarta-sans`
- **Backend:** Firebase Auth, Cloud Firestore (with hardened security rules in [`firestore.rules`](./firestore.rules))
- **Build & Updates:** EAS Build (Android APK) & EAS Update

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
