# CollabConnect

CollabConnect is a production-ready real-time collaboration platform featuring:
- Secure JWT authentication (access + refresh)
- Real-time private + group chat with typing indicators and message status
- Collaborative documents with live updates via Socket.IO
- File sharing with Firebase Storage uploads and instant updates
- Notifications (stored in MongoDB + pushed over Socket.IO)
- Admin dashboard for stats and user management

## Tech Stack

- **Frontend**: React (Create React App), Redux Toolkit, React Router, Axios, Socket.IO Client, Firebase SDK, Custom CSS
- **Backend**: Node.js, Express.js, Socket.IO
- **Database**: MongoDB + Mongoose
- **Auth**: JWT (access + refresh), bcrypt
- **File Storage**: Firebase Storage (via Firebase Admin on backend)

## Folder Structure

```
collabconnect/
  client/   # React (CRA)
  server/   # Express + Mongo + Socket.IO
  README.md
```

## Setup Instructions

### 1) Prerequisites

- Node.js 18+
- MongoDB Atlas URI (or local MongoDB)
- Firebase project with Storage enabled

### 2) Server `.env`

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:3000
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
```

Firebase Admin uses `applicationDefault()` credentials.

- For local development, set up Google Application Default Credentials (ADC), e.g.:
  - `gcloud auth application-default login`
- Or configure a service account via environment variables supported by Google SDKs.

### 3) Client `.env`

Create `client/.env`:

```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=
REACT_APP_FIREBASE_PROJECT_ID=
REACT_APP_FIREBASE_STORAGE_BUCKET=
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=
REACT_APP_FIREBASE_APP_ID=
```

### 4) Install dependencies

#### Server

```bash
npm install
```

Run in `collabconnect/server`.

#### Client

```bash
npm install
```

Run in `collabconnect/client`.

### 5) Run development servers

#### Start backend

```bash
npm run dev
```

Runs at `http://localhost:5000`.

#### Start frontend

```bash
npm start
```

Runs at `http://localhost:3000`.

## API Endpoints

Base URL: `http://localhost:5000`

### Auth (`/api/auth`)

- **POST** `/api/auth/register`
  - **Auth**: No
  - **Body**:
    ```json
    { "username": "john", "email": "john@example.com", "password": "secret123" }
    ```
  - **Response**:
    ```json
    { "accessToken": "...", "refreshToken": "...", "user": { "_id": "...", "username": "john", "email": "john@example.com" } }
    ```

- **POST** `/api/auth/login`
  - **Auth**: No
  - **Body**:
    ```json
    { "email": "john@example.com", "password": "secret123" }
    ```
  - **Response**: same shape as register

- **POST** `/api/auth/logout`
  - **Auth**: Yes (Bearer token)
  - **Response**:
    ```json
    { "message": "Logged out" }
    ```

- **GET** `/api/auth/me`
  - **Auth**: Yes
  - **Response**:
    ```json
    { "user": { "_id": "...", "username": "...", "email": "...", "role": "user" } }
    ```

- **PUT** `/api/auth/update`
  - **Auth**: Yes
  - **Body**:
    ```json
    { "username": "newname", "avatar": "https://..." }
    ```

- **POST** `/api/auth/refresh`
  - **Auth**: No
  - **Body**:
    ```json
    { "refreshToken": "..." }
    ```
  - **Response**: new access+refresh tokens and user

### Messages (`/api/messages`)

- **GET** `/api/messages/users`
  - **Auth**: Yes
  - **Response**: list of users for chat sidebar (includes `isOnline`)

- **GET** `/api/messages/private/:userId`
  - **Auth**: Yes
  - **Response**: private chat history

- **GET** `/api/messages/room/:roomId`
  - **Auth**: Yes
  - **Response**: group room chat history

- **GET** `/api/messages/rooms`
  - **Auth**: Yes
  - **Response**: rooms current user belongs to

- **POST** `/api/messages/room`
  - **Auth**: Yes
  - **Body**:
    ```json
    { "roomId": "team-alpha", "name": "Team Alpha" }
    ```

### Documents (`/api/docs`)

- **POST** `/api/docs`
  - **Auth**: Yes
  - **Body**:
    ```json
    { "title": "My Doc" }
    ```

- **GET** `/api/docs`
  - **Auth**: Yes
  - **Response**: docs owned or shared

- **GET** `/api/docs/:id`
  - **Auth**: Yes
  - **Response**: single doc

- **PUT** `/api/docs/:id`
  - **Auth**: Yes
  - **Body**:
    ```json
    { "title": "...", "content": "..." }
    ```

- **DELETE** `/api/docs/:id`
  - **Auth**: Yes (owner only)

- **POST** `/api/docs/:id/collaborators`
  - **Auth**: Yes (owner only)
  - **Body**:
    ```json
    { "email": "collab@example.com" }
    ```

### Files (`/api/files`)

- **POST** `/api/files/upload`
  - **Auth**: Yes
  - **Body**: `multipart/form-data`
    - `file`: binary
    - `roomId` (optional): string
  - **Notes**:
    - Allowed types: jpg/png/gif/pdf/txt/docx
    - Max size: 10MB

- **GET** `/api/files`
  - **Auth**: Yes

- **GET** `/api/files/room/:roomId`
  - **Auth**: Yes

- **DELETE** `/api/files/:id`
  - **Auth**: Yes (uploader only)

### Notifications (`/api/notifications`)

- **GET** `/api/notifications`
  - **Auth**: Yes

- **PUT** `/api/notifications/read-all`
  - **Auth**: Yes

- **PUT** `/api/notifications/:id/read`
  - **Auth**: Yes

- **DELETE** `/api/notifications/:id`
  - **Auth**: Yes

### Admin (`/api/admin`) (Admin only)

- **GET** `/api/admin/users?page=1&limit=10&search=abc`
- **DELETE** `/api/admin/users/:id`
- **GET** `/api/admin/stats`

## Socket.IO Events

Socket server: `REACT_APP_SOCKET_URL` (default `http://localhost:5000`)

### Client → Server

- `joinRoom(roomId)`
- `sendMessage({ senderId, receiverId, roomId, message, type })`
- `typing({ roomId, receiverId, username })`
- `stopTyping({ roomId, receiverId, username })`
- `messageRead({ messageId, roomId, receiverId })`

- `joinDoc(docId)`
- `leaveDoc(docId)`
- `docUpdate({ docId, content, title })`

### Server → Client

- `receiveMessage(message)`
- `userTyping({ username })`
- `userStopTyping({ username })`
- `statusUpdated({ messageId, status })`

- `docUpdate({ docId, content, title })`

- `newFile(file)`
- `notify(notification)`

## Database Schema Summary

### User

- `username`: String, required, unique
- `email`: String, required, unique
- `passwordHash`: String, required
- `avatar`: String
- `role`: user | admin
- `isOnline`: Boolean
- `createdAt`: Date

### Message

- `senderId`: ObjectId(User)
- `receiverId`: ObjectId(User)
- `roomId`: String
- `message`: String
- `type`: private | group
- `status`: sent | delivered | read
- `timestamp`: Date

### Document

- `title`: String
- `content`: String
- `ownerId`: ObjectId(User)
- `collaborators`: ObjectId(User)[]
- `lastUpdated`: Date

### File

- `filename`: String
- `originalName`: String
- `url`: String
- `fileType`: String
- `size`: Number
- `uploadedBy`: ObjectId(User)
- `roomId`: String
- `uploadedAt`: Date

### Notification

- `userId`: ObjectId(User)
- `type`: message | file | document
- `message`: String
- `link`: String
- `isRead`: Boolean
- `createdAt`: Date

## Deployment Guide

### Backend (Render.com)

- Create a new Web Service
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Set environment variables from `server/.env`
- Ensure CORS `CLIENT_URL` matches your deployed frontend URL

### Frontend (Netlify)

- Create a new Site from Git
- Base directory: `client`
- Build command: `npm run build`
- Publish directory: `client/build`
- Set environment variables from `client/.env`

### Database (MongoDB Atlas)

- Create a cluster
- Add IP allowlist
- Get `MONGO_URI` and set it in backend env

### Files (Firebase Storage)

- Create Firebase project
- Enable Storage
- Configure backend Firebase Admin credentials (ADC or service account)
- Set `FIREBASE_PROJECT_ID` + `FIREBASE_STORAGE_BUCKET`

## Screenshots

- [ ] Dashboard
- [ ] Chat page
- [ ] Documents page
- [ ] Files page
- [ ] Admin page

## Contributing

- Fork the repo
- Create a feature branch
- Open a PR with clear description and screenshots (when applicable)
