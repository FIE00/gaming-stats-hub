# 🎮 GAMING STATS HUB - Polyglot Persistence Platform

A full-stack gaming analytics platform demonstrating **Polyglot Persistence** using **MySQL** (relational) for transactional data and **MongoDB** (NoSQL) for high-velocity game stats and nested achievements.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Design](#database-design)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Screenshots](#screenshots)
- [License](#license)

---

## 📖 Overview

**GAMING STATS HUB** is a fully functional gaming analytics platform that showcases **Polyglot Persistence** — the practice of using different database systems for different data storage needs within a single application.

- **MySQL** handles structured, relational data requiring ACID compliance (User Accounts, Gaming Sessions, Transactions)
- **MongoDB** manages flexible, schema-less data with nested structures (Game Stats, Kills/Deaths, Nested Achievements)

---

## 🏗️ Architecture
─────────────────────────────────────────────────────────────┐
│ Frontend (HTML/CSS/JS) │
│ Dashboard & Login UI │
└─────────────────────────────────────────────────────────────┘
│
▼
┌─────────────────────────────────────────────────────────────┐
│ Node.js + Express API │
│ Authentication (JWT) │
└─────────────────────────────────────────────────────────────┘
│ │
▼ ▼
┌──────────────────┐ ┌──────────────────┐
│ MySQL │ │ MongoDB │
│ (Relational) │ │ (Document) │
├──────────────────┤ ├──────────────────┤
│ • Users │ │ • Player Stats │
│ • Gaming Sessions│ │ • Kills/Deaths │
│ • ACID Compliant │ │ • Nested Achvs │
└──────────────────┘ └──────────────────┘


---

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| **Backend** | Node.js, Express.js |
| **Relational DB** | MySQL (ACID Transactions) |
| **NoSQL DB** | MongoDB (Document Store) |
| **Authentication** | JWT (JSON Web Tokens) |
| **Frontend** | HTML5, CSS3, Vanilla JS |
| **Password Hashing** | SHA256 / crypto |

---

## 📁 Project Structure
gaming-stats-hub/
│
├── server.js # Main Express server
├── package.json # Dependencies
├── .env # Environment variables (not in repo)
├── .env.example # Template for environment variables
├── .gitignore # Git ignore rules
│
├── public/ # Frontend files
│ ├── index.html # Login/Register page
│ ├── dashboard.html # Main dashboard
│ ├── style.css # Styling
│ ├── auth.js # Authentication logic
│ └── script.js # Dashboard functionality
│
└── README.md # Documentation


---

## 💾 Database Design

### MySQL Schema (ACID Compliant)

**Users Table**
```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    reset_token VARCHAR(255),
    reset_token_expiry BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE gaming_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_title VARCHAR(100),
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

MongoDB Schema (Document Store)
Player Stats Document

json
{
  "userId": 1,
  "username": "ShadowBlade",
  "kills": 247,
  "deaths": 53,
  "headshots": 189,
  "accuracy": 76.4,
  "winRate": 82.3,
  "achievements": [
    {
      "name": "Sniper Elite",
      "points": 2500,
      "rarity": "Legendary",
      "dateEarned": "2026-05-29T..."
    }
  ],
  "weapons": {
    "favorite": "Sniper Rifle",
    "mostUsed": "AK-47"
  },
  "lastUpdated": "2026-05-29T..."
}

✨ Features
✅ Authentication System
User registration with password hashing

JWT-based authentication

Session management

Password reset functionality

✅ MySQL Features (ACID)
Create and manage user accounts

Start gaming sessions with ACID transactions

Track active sessions

Foreign key constraints for data integrity

✅ MongoDB Features (NoSQL)
Store high-velocity game stats

Nested achievement system

Player performance metrics

Flexible document structure

✅ Dashboard Features
Real-time global statistics

User management interface

Session tracking

Achievement staging system

K/D ratio calculation

🚀 Installation
Prerequisites
Software	Version	Download
Node.js	v14+	nodejs.org
MySQL	v8.0+	mysql.com
MongoDB	v5.0+	mongodb.com
Git	Latest	git-scm.com

Step 1: Clone the Repository
bash
git clone https://github.com/FIE00/gaming-stats-hub.git
cd gaming-stats-hub
Step 2: Install Dependencies
bash
npm install
Step 3: Configure Environment Variables
Copy the example environment file:

bash
cp .env.example .env
Edit .env with your database credentials:

env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=gaming_hub
MONGO_URI=mongodb://localhost:27017
JWT_SECRET=your_secret_key_change_this
PORT=3000
Step 4: Setup MySQL Database
Open MySQL terminal:

bash
mysql -u root -p
Create the database:

sql
CREATE DATABASE gaming_hub;
USE gaming_hub;
EXIT;
The application will automatically create the tables on first run.

Step 5: Start MongoDB
Windows:
bash
# Start MongoDB service
net start MongoDB

# Or run directly
mongod
Mac/Linux:
bash
sudo systemctl start mongod
# or
mongod
Step 6: Run the Application
bash
npm start
For development with auto-reload:

bash
npm run dev
Step 7: Access the Application
Open your browser and navigate to:

text
http://localhost:3000
📖 Usage
First Time Setup
Register an Account

Go to http://localhost:3000

Click "Register here"

Enter username, email, and password

Login

Enter your credentials

You'll be redirected to the dashboard

Managing Users (MySQL)
In the MySQL Panel (left side):

Enter username and email

Click "Create Account"

New user appears in the list

Start Gaming Sessions

Select a user from dropdown

Enter session title

Click "Start Gaming Session" (ACID transaction)

Adding Game Stats (MongoDB)
In the MongoDB Panel (right side):

Select a user from dropdown

Enter kills and deaths

Add achievements with custom XP

Click "Push Game Stats to MongoDB"

View Stats

Stats appear in the "Recent Stats & Achievements" section

Global stats update automatically

Test Users (Optional)
You can add test users directly via MySQL:

sql
INSERT INTO users (username, email, password) VALUES 
('testuser', 'test@example.com', SHA2('password123', 256));
🔌 API Endpoints
Authentication Routes
Method	Endpoint	Description
POST	/api/auth/register	Register new user
POST	/api/auth/login	Login user
POST	/api/auth/verify	Verify JWT token
POST	/api/auth/forgot-password	Request password reset
MySQL Routes
Method	Endpoint	Description
GET	/api/users	Get all users
GET	/api/users/count	Get total user count
POST	/api/users	Create new user
POST	/api/sessions	Start gaming session
GET	/api/sessions/active-count	Get active sessions
MongoDB Routes
Method	Endpoint	Description
GET	/api/stats/:userId	Get player stats
POST	/api/stats/update	Update/create game stats
GET	/api/stats/summary	Get global stats summary
📸 Screenshots
Login Page
https://via.placeholder.com/800x400?text=Login+Page

Dashboard Overview
https://via.placeholder.com/800x400?text=Dashboard

Game Stats Panel
https://via.placeholder.com/800x400?text=Game+Stats

🎯 Key Learnings
Why Polyglot Persistence?
Use Case	Best Database	Why
User Accounts	MySQL	ACID compliance, relationships
Gaming Sessions	MySQL	Transactions, foreign keys
Game Stats	MongoDB	High velocity, flexible schema
Achievements	MongoDB	Nested structures, easy scaling
🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

Fork the repository

Create your feature branch (git checkout -b feature/AmazingFeature)

Commit your changes (git commit -m 'Add some AmazingFeature')

Push to the branch (git push origin feature/AmazingFeature)

Open a Pull Request

📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

👨‍💻 Author
Alfie (FIE00)

GitHub: @FIE00

⭐ Show Your Support
If this project helped you understand Polyglot Persistence, please give it a ⭐️!

📌 Acknowledgments
Node.js community

MySQL team

MongoDB team

All contributors

[![GitHub stars](https://img.shields.io/github/stars/FIE00/gaming-stats-hub)](https://github.com/FIE00/gaming-stats-hub/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/FIE00/gaming-stats-hub)](https://github.com/FIE00/gaming-stats-hub/network)
[![GitHub issues](https://img.shields.io/github/issues/FIE00/gaming-stats-hub)](https://github.com/FIE00/gaming-stats-hub/issues)
[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](https://choosealicense.com/licenses/mit/)
