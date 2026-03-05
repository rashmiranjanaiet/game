# THE SECRET CLOUD

Secure notes platform with:
- Gmail registration/login
- password reset via Gmail SMTP
- profile photo upload/update
- private per-user notes (save and delete)

## Tech Stack
- Frontend: EJS (HTML), CSS, JavaScript
- Backend: Node.js + Express
- Database: MongoDB Atlas (Mongoose)
- Email: Nodemailer (Gmail SMTP)

## Setup
1. Install packages:
```bash
npm install
```

2. Create `.env` from `.env.example` and fill values.
   - Optional: set `USE_MONGO_SESSION_STORE=true` if you want session data stored in MongoDB.

3. Start server:
```bash
npm start
```

4. Open:
`http://localhost:3000`

## MongoDB URI Note
If your MongoDB password contains special characters, URL-encode them.

Example:
- Raw password: `Rashmi@123`
- Encoded password: `Rashmi%40123`

## Gmail SMTP Note
Use a Gmail **App Password** (not your normal Gmail password) in `SMTP_PASS`.
