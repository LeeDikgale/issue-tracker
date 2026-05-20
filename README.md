# Issue Tracker

A full-featured issue tracking web app built with vanilla JavaScript, HTML, and CSS — no frameworks or build tools required. Open the HTML files directly in a browser and it works.

## Features

- Login / session authentication (sessionStorage)
- Create, view, and manage issues with priority, status, and target dates
- Assign issues to team members and projects
- Dashboard overview of all active issues
- Filter and sort by status, priority, and project
- Persistent storage via localStorage — data survives page refreshes
- Toast notifications for user feedback
- Responsive layout

## Tech Stack

- Vanilla JavaScript (ES6+)
- HTML5
- CSS3

## How to Run

No installation needed. Just open `index.html` in any browser.

**Demo login:**
- Email: `admin@gmail.com`
- Password: `admin123`

## File Structure

```
index.html       # Login page
dashboard.html   # Main dashboard — issue list and filters
view.html        # Single issue detail view
docs.html        # Documentation page
app.js           # All application logic (auth, CRUD, storage, UI)
style.css        # Styles
```
