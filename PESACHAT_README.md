# PesaChat - Messaging & Payments for Tanzania

A WhatsApp-style messaging application with integrated mobile money payments (via Selcom) built for the Tanzanian market. Cross-platform for Android and iOS.

## Features

### Messaging
- Phone number authentication with OTP verification
- Real-time 1-on-1 messaging via WebSocket
- Group chat with admin controls
- Typing indicators and read receipts
- Message replies
- Online/offline status
- Contact management and phone sync

### Payments (Selcom Integration)
- Send money to other users via mobile money (M-Pesa, Tigo Pesa, Airtel Money)
- Request payments from contacts
- Transaction history with filtering
- 4-digit payment PIN security
- Payment notifications
- Webhook support for transaction status updates

## Tech Stack

### Mobile App (`/mobile`)
- **React Native** with **Expo** — cross-platform Android & iOS
- **React Navigation** — tab and stack navigation
- **Socket.io Client** — real-time messaging
- **AsyncStorage** — local data persistence

### Backend API (`/backend`)
- **Node.js** + **Express** — REST API
- **Socket.io** — WebSocket server for real-time chat
- **Prisma ORM** + **PostgreSQL** — database
- **Selcom API** — mobile money payment processing
- **JWT** — authentication
- **bcrypt** — password/PIN hashing

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Expo CLI (`npm install -g expo-cli`)
- Selcom API credentials (from [developers.selcommobile.com](https://developers.selcommobile.com))

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your database URL, JWT secret, and Selcom credentials

# Run database migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Start development server
npm run dev
```

### Mobile App Setup

```bash
cd mobile

# Install dependencies
npm install

# Start Expo development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key for JWT token signing |
| `SELCOM_BASE_URL` | Selcom API base URL |
| `SELCOM_API_KEY` | Your Selcom API key |
| `SELCOM_API_SECRET` | Your Selcom API secret |
| `SELCOM_VENDOR` | Your Selcom vendor ID |

## API Endpoints

### Authentication
- `POST /api/auth/request-otp` — Request OTP for phone number
- `POST /api/auth/verify-otp` — Verify OTP and get auth token
- `PUT /api/auth/profile` — Update user profile
- `GET /api/auth/me` — Get current user

### Messages
- `GET /api/messages/conversations` — List conversations
- `POST /api/messages/conversations` — Create conversation
- `GET /api/messages/:conversationId` — Get messages (paginated)
- `POST /api/messages/:conversationId` — Send message (REST fallback)

### Payments
- `POST /api/payments/set-pin` — Set payment PIN
- `POST /api/payments/send` — Send money
- `POST /api/payments/request` — Request payment
- `GET /api/payments/history` — Transaction history
- `GET /api/payments/:id` — Transaction details
- `POST /api/payments/webhook` — Selcom webhook

### Users & Contacts
- `GET /api/users/search` — Search users by phone
- `GET /api/users/contacts` — Get contacts
- `POST /api/users/contacts` — Add contact
- `POST /api/users/contacts/sync` — Sync phone contacts

### Groups
- `POST /api/groups` — Create group
- `GET /api/groups` — List groups
- `PUT /api/groups/:id` — Update group
- `POST /api/groups/:id/members` — Add members
- `DELETE /api/groups/:id/members/:userId` — Remove member

## WebSocket Events

### Client → Server
- `message:send` — Send a message
- `typing:start` / `typing:stop` — Typing indicators
- `message:read` — Mark messages as read
- `message:delivered` — Confirm message delivery

### Server → Client
- `message:new` — New message received
- `typing:start` / `typing:stop` — Someone is typing
- `message:read` / `message:delivered` — Receipt updates
- `user:online` / `user:offline` — Presence updates
- `payment:received` — Payment notification

## Project Structure

```
pesa-chat/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Database schema
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js        # Prisma client
│   │   │   └── selcom.js          # Selcom payment client
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT authentication
│   │   ├── routes/
│   │   │   ├── auth.js            # Auth endpoints
│   │   │   ├── groups.js          # Group management
│   │   │   ├── messages.js        # Messaging endpoints
│   │   │   ├── payments.js        # Payment endpoints
│   │   │   └── users.js           # User & contacts
│   │   ├── socket/
│   │   │   └── handlers.js        # WebSocket handlers
│   │   └── server.js              # Express app entry
│   ├── .env.example
│   └── package.json
├── mobile/
│   ├── src/
│   │   ├── navigation/
│   │   │   └── AppNavigator.js    # App navigation
│   │   ├── screens/
│   │   │   ├── LoginScreen.js
│   │   │   ├── OTPScreen.js
│   │   │   ├── ProfileSetupScreen.js
│   │   │   ├── ChatsListScreen.js
│   │   │   ├── ChatScreen.js
│   │   │   ├── ContactsScreen.js
│   │   │   ├── NewChatScreen.js
│   │   │   ├── GroupCreateScreen.js
│   │   │   ├── PaymentsScreen.js
│   │   │   ├── SendMoneyScreen.js
│   │   │   ├── TransactionHistoryScreen.js
│   │   │   └── SettingsScreen.js
│   │   ├── services/
│   │   │   ├── api.js             # REST API client
│   │   │   └── socket.js          # WebSocket client
│   │   └── store/
│   │       ├── AuthContext.js     # Auth state management
│   │       └── ChatContext.js     # Chat state management
│   ├── App.js
│   ├── app.json
│   └── package.json
└── README.md
```

## Payment Flow

1. User sets a 4-digit payment PIN in Settings
2. To send money: enter recipient phone, amount, and PIN
3. Backend validates PIN and calls Selcom Wallet Cashin API
4. Selcom processes the mobile money transfer (M-Pesa/Tigo/Airtel)
5. Transaction status is updated via webhook callback
6. Both sender and receiver get real-time notifications

## License

MIT
