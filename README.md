# 🎓 UniSphere – University Notice Board & Event Hub

**Web Technologies Capstone Project (SP26)**  
**Author:** M. Hamza Shahid  
**Roll No:** [Your Roll Number]  
**GitHub Repository:** [Campus-Notice-Board-and-Event-Handler-Web-Dev-Project](https://github.com/M-Hamza-Shahid/Campus-Notice-Board-and-Event-Handler-Web-Dev-Project)

---

## 📌 Project Overview

UniSphere is a complete web application for university notice management and event discovery. It features two panels:

- **User Panel** – Students can view published notices/events, filter by category, and see upcoming campus events.
- **Admin Panel** – Authorized staff can create, edit, delete, and manage all notices (including drafts), with live statistics and category breakdown.

The application uses a mock REST API (JSON Server) to demonstrate full CRUD operations, async/await fetch, form validation, and modern UI with Bootstrap 5 dark theme.

---

## ✨ Features

### User Panel (`index.html`)
- View published notices (events) only
- Filter by category (Academic, Events, Sports, Admin)
- Responsive card layout with priority badges and target audience
- Loading spinner and error handling if JSON Server is unreachable

### Admin Panel (`admin.html`)
- Full CRUD: **GET** (view all), **POST** (create), **PATCH** (edit), **DELETE** (remove)
- Display summary statistics: total notices, published, draft, high priority
- Category distribution progress bars
- Edit modal with pre-filled form
- Delete confirmation modal
- Create new notice form with validation

### Technical Highlights
- All fetch requests use `async/await` with `try/catch`
- `response.ok` checked before parsing JSON
- Client‑side form validation (no `alert()` popups)
- Bootstrap 5 exclusively for styling (bonus marks)
- Custom dark theme with Georgia font and yellow/black contrast
- Smooth hover animations and page fade‑in

---

## 🛠️ Technology Stack

| Layer       | Technology |
|-------------|------------|
| Frontend    | HTML5, CSS3, JavaScript (ES6) |
| Styling     | Bootstrap 5 + custom `style.css` |
| Backend     | JSON Server (mock REST API) |
| Data        | `db.json` (served on `http://localhost:3000`) |
| Icons       | Bootstrap Icons |

> No frameworks (React, Vue, jQuery) – pure vanilla JavaScript as required.

---

## 🚀 How to Run the Project

### Prerequisites
- [Node.js](https://nodejs.org/) (includes `npx`)
- A local web server (Python or Live Server extension)

### Steps

1. **Clone or download** the project folder.
2. **Open a terminal** in the project root.
3. **Start JSON Server** (stable version to avoid random string IDs):
   ```bash
   npx json-server@0.17.4 --watch db.json --port 3000
