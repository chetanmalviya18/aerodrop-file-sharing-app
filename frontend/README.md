# 🎨 Mini S3 Distributed Storage (Frontend)

## 🧠 Overview

This is the frontend dashboard for the **Distributed File Storage System (Mini S3)**.

It provides:

- File upload interface
- File listing and download
- Chunk visualization
- Node health monitoring
- Live system logs

---

## ⚙️ Features

- 📤 File upload with progress bar
- 📂 File list with download
- 📊 Dashboard stats (files, chunks)
- ⚡ Live node health (UP/DOWN)
- 📦 Chunk-to-node visualization
- 🔄 Live logs display

---

## 🧪 Tech Stack

- React (Vite)
- TypeScript
- Tailwind CSS
- Axios

---

## Backend Repo
https://github.com/chetanmalviya18/mini-s3-distributed-storage

---

## 📁 Project Structure

```
src/
  components/
    Upload.tsx
    FileList.tsx
    NodeStatus.tsx
    DashboardStats.tsx
    LiveLogs.tsx
```

---

## 🚀 Run Locally

### 1. Install dependencies

```bash
npm install
```

---

### 2. Start app

```bash
npm run dev
```

---

### 3. Open

```
http://localhost:5173
```

---

## 🔗 Backend Requirement

Make sure backend is running:

```
http://localhost:2000
```

---

## 📊 Dashboard Sections

### 1. Stats

- Total files
- Total chunks
- Replication factor

---

### 2. Node Status

- Shows UP/DOWN nodes
- Real-time health check

---

### 3. Upload

- File selection
- Upload progress

---

### 4. Files

- File list
- Download button
- Chunk visualization

---

### 5. Live Logs

- Shows chunk upload logs
- Node interactions
- Errors

---

## 📦 Chunk Visualization

Displays:

```
Chunk 0 → Node1, Node2
Chunk 1 → Node2, Node3
```

---

## 🧠 Purpose

Helps visualize:

- Distributed storage
- Data replication
- Fault tolerance

---

## 🎯 Future Improvements

- Real-time updates using WebSockets
- Graph analytics
- Authentication

---

## 👨‍💻 Author

Chetan Malviya
