<div align="center">

# IOU — UPI-First Expense & IOU Tracker

**Every rupee, remembered.** A lightweight, mobile-first IOU and expense-splitting app for India built with **Expo (React Native)**, **Firebase**, and **UPI deep linking**.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![EAS Update](https://img.shields.io/badge/EAS-OTA%20Updates-4630EB?style=flat-square&logo=expo)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

</div>

---

## Screenshots

| Login | Home & Balances | Inbox |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/login.png" width="240" alt="Login" /> | <img src="./docs/screenshots/home.png" width="240" alt="Home & Balances" /> | <img src="./docs/screenshots/inbox.png" width="240" alt="Inbox" /> |

---

## How It Works

1. **Add an entry** — Pick a friend by email, recent chips, or phone **Contacts**, enter the amount on the custom numpad, and optionally **Split equally** (2 people or group).
2. **Two-sided confirmation** — Entries start as `pending`. The other person confirms or disputes from their **Inbox** in real time. Only `confirmed` entries count toward balances.
3. **Settle on UPI** — Tap **Pay via UPI** to open any installed UPI app (`upi://pay`), then **Mark as paid**. Once the recipient confirms receipt, the balance zeroes out.

---

## Features

- **Authentication:** Email/Password sign-up & login + **Continue with Google** (`expo-auth-session`), persisted with `AsyncStorage`.
- **Quick Add & Group Split:** *I paid* / *They paid* toggle, custom numpad, **Recent friends** chips, **Contacts picker** (`expo-contacts`), and category chips (*Chai, Milk, Food, Auto, Other*).
- **Real-Time Inbox:** Instant `onSnapshot` sync for **Confirm / Dispute** and **Edit / Delete** on disputed entries.
- **Balances & History:** Per-person net totals, search bar, filter chips (*All / Owe you / You owe*), **This month** summary, and **Old due** (>7 days) badges.
- **Reminders:** In-app + Expo Push Notifications (`expo-notifications`) and 1-tap **WhatsApp** reminder.
- **Bilingual & OTA:** **English / हिन्दी** toggle in Profile + **EAS Update** (`expo-updates`) for instant over-the-air updates.

---

## Security & Privacy

- Hardened [`firestore.rules`](./firestore.rules):
  - Users can only write their own `users/{uid}` document.
  - Entries are readable only by `fromUid` or `toUid`.
  - Creators cannot self-confirm entries; recipients cannot tamper with `amount` or `note`.
- All Firebase & OAuth keys are loaded from `.env` (`EXPO_PUBLIC_*`) and excluded from Git.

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

## Local Setup & Build

1. **Clone & install**
   ```bash
   git clone https://github.com/Adarshhspeaks/split-iou.git
   cd split-iou
   npm install
   ```

2. **Environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase & Google OAuth keys in `.env`.

3. **Firestore Rules**
   Paste [`firestore.rules`](./firestore.rules) into **Firebase Console → Firestore Database → Rules** and publish.

4. **Run locally**
   ```bash
   npx expo start -c
   ```

5. **Build Android APK / Publish OTA Update**
   ```bash
   npx eas-cli@latest build -p android --profile preview
   npx eas-cli@latest update --branch preview --environment preview --message "Update"
   ```
