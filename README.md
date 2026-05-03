# 👟 KICKS - Advanced MERN Stack E-Commerce Platform

A feature-rich, full-stack e-commerce application built with the MERN stack (MongoDB, Express.js, React, Node.js) and TypeScript. This project focuses on enterprise-level features including dynamic Role-Based Access Control (RBAC), real-time updates via Socket.io, database transactions, and dynamic PDF invoice generation.

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-black?style=for-the-badge&logo=socket.io&badgeColor=010101)
![MUI](https://img.shields.io/badge/MUI-%230081CB.svg?style=for-the-badge&logo=mui&logoColor=white)

## ✨ Key Features

- **🔐 Advanced RBAC:** Super Admin capabilities (e.g., `manage_orders`, `manage_products`).
- **⚡ Real-Time Notifications:** Instant UI updates using `Socket.io` for new orders, user registrations, and order status changes.
- **📦 Complex Inventory Management:** Manage product variants with individual images, prices, auto-generated SKUs, and stock tracking.
- **📄 Dynamic PDF Invoices:** Auto-generated, downloadable PDF order receipts using `jsPDF` and `jspdf-autotable`.
- **🛡️ Secure Transactions:** Uses `Mongoose Transactions` to ensure data integrity during complex operations like order placement and stock deduction.
- **🎨 Modern UI/UX:** Fully responsive and elegant admin dashboard and storefront built with Material-UI (MUI).

---

## 🛠️ Tech Stack

**Frontend:**
- React.js (Vite)
- TypeScript
- Material-UI (MUI)
- React Router DOM
- Socket.io-client
- jsPDF & jspdf-autotable

**Backend:**
- Node.js & Express.js
- TypeScript
- MongoDB & Mongoose
- Socket.io
- JSON Web Token (JWT) & bcryptjs
- Multer (for image uploads)

---

## 🚀 Getting Started

Follow these instructions to set up and run the project on your local machine.

### Prerequisites
Make sure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB](https://www.mongodb.com/) (Local server or MongoDB Atlas)
- Git

---

### ⚠️ Important: MongoDB Replica Set Configuration
This project uses **Mongoose Transactions** for critical operations like product creation and order processing. Transactions **require a MongoDB Replica Set**. If you are using a local MongoDB setup, you must configure it as a replica set. (If you are using MongoDB Atlas, this is already configured by default).

**Steps to configure Local MongoDB Replica Set (Windows):**
1. Open your MongoDB configuration file (usually located at `C:\Program Files\MongoDB\Server\XX.X\bin\mongod.cfg`).
2. Scroll to the bottom and add the following lines to enable replication:
   ```yaml
   replication:
     replSetName: "rs0"
3. Open "Services" in Windows, find MongoDB Server, right-click, and select Restart.
4. Open your terminal or command prompt and start the MongoDB shell:
   ```cmd
   mongosh
5. Initiate the replica set by running this command in the shell:
   ```cmd
   rs.initiate()
6. Press Enter. Once you see rs0 [direct: primary]>, your replica set is ready!

### 1. Clone the Repository

git clone[https://github.com/mazedtalokdar-dot-net/mern-advanced-ecommerce.git](https://github.com/mazedtalokdar-dot-net/mern-advanced-ecommerce.git)
cd mern-advanced-ecommerce```

### 2. Backend Setup

<p>run command on your cmd</p>
```cd backend
npm install```

###. Environment Variables:
<p>Create a .env file in the backend folder and add the following. Make sure to append ?replicaSet=rs0 to your local MongoDB URI.</p>
## paste this code on .env file
<p>PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/kicks-db?replicaSet=rs0
JWT_SECRET=your_super_secret_jwt_key
NODE_ENV=development</p>
###. Run the Backend Server:
```npm run dev```
<p>(The backend should now be running on http://localhost:5000)</p>
### 3. Frontend Setup
<p>Open a new terminal window, navigate to the frontend directory, and install dependencies:</p>
```cd frontend
npm install```
### Environment Variables:
<p>Create a .env file in the frontend folder and add:</p>
```VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000```
###Run the Frontend App:
```npm run dev```
<p>(The frontend should now be running on http://localhost:5173)</p>

🔑 Default Super Admin Setup
1.open your mongodb compass
2.find your database and import e-commerce-website.products.csv and e-commerce-website.users.csv file given in the repository
3.Log in with admin data
*username=admin@gmail.com
*password=Admin@000
4.You now have full Super Admin access to create roles and manage the store!
<h2>Thank You for Your time.</h2>
