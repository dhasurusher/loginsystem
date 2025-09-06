s = require('express');
const express = require('express');
const fs = require('fs');
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

const USERS_FILE = 'users.json';

// Load users
function loadUsers() {
    if (!fs.existsSync(USERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(USERS_FILE));
}

// Save users
function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Get all users
app.get('/users', (req, res) => {
    const users = loadUsers();
    res.json(users);
});

// Add new user
app.post('/add-user', (req, res) => {
    const { username, password, expiry, panel } = req.body;

    // allow empty password, only check username, expiry and panel
    if (!username || !expiry || !panel) {
        return res.status(400).json({ error: "Missing fields" });
    }

    const users = loadUsers();
    // if password is empty, set it to empty string
    users.push({ username, password: password || "", expiry, panel, HWID: "" });
    saveUsers(users);
    res.json({ message: "User added successfully" });
});


// Update user
app.post('/update-user', (req, res) => {
    const { index, username, password, expiry, panel } = req.body;
    let users = loadUsers();
    if (users[index]) {
        users[index] = { ...users[index], username, password, expiry, panel };
        saveUsers(users);
        res.json({ message: "User updated successfully" });
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

// Delete user
app.post('/delete-user', (req, res) => {
    const { index } = req.body;
    let users = loadUsers();
    if (users[index]) {
        users.splice(index, 1);
        saveUsers(users);
        res.json({ message: "User deleted successfully" });
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

// HWID binding
app.post('/bind-hwid', (req, res) => {
    const { username, hwid } = req.body;
    if (!username || !hwid) return res.status(400).json({ error: 'Missing fields' });

    let users = loadUsers();
    let user = users.find(u => u.username === username);

    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.HWID && user.HWID !== "") return res.status(403).json({ error: 'HWID already set' });

    user.HWID = hwid;
    saveUsers(users);
    res.json({ message: 'HWID bound successfully' });
});

// ✅ HWID reset
app.post('/reset-hwid', (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'Missing username' });

    let users = loadUsers();
    let user = users.find(u => u.username === username);

    if (!user) return res.status(404).json({ error: 'User not found' });

    user.HWID = "";
    saveUsers(users);
    res.json({ message: 'HWID reset successfully' });
});

// Admin panel
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dhasu Cheat Login System</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Poppins', sans-serif;
      background-color: #121212;
      color: #f5f5f5;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      flex-direction: column;
      overflow: auto;
      padding-bottom: 40px;
    }
    h2 {
      margin-bottom: 20px;
      color: #4CAF50;
      font-size: 36px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 2px;
      text-align: center;
      border-bottom: 2px solid #4CAF50;
      padding-bottom: 10px;
      width: 100%;
    }
    .header {
      text-align: center;
      padding: 20px;
      width: 100%;
    }
    .header h1 {
      color: #4CAF50;
      font-size: 48px;
      text-transform: uppercase;
      letter-spacing: 5px;
    }
    .header h3 { color: #ccc; margin-top: 10px; }
    table {
      width: 90%;
      margin: 20px 0;
      border-collapse: collapse;
      background-color: #1E1E1E;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    }
    th, td {
      padding: 12px;
      text-align: center;
      font-size: 16px;
    }
    th {
      background-color: #333;
      color: #fff;
      font-weight: 600;
    }
    td {
      background-color: #2A2A2A;
      color: #bbb;
    }
    td input, td select {
      background-color: #333;
      color: #fff;
      border: 1px solid #444;
      border-radius: 5px;
      padding: 8px;
      width: 100%;
      font-size: 14px;
    }
    input:focus, select:focus {
      outline: none;
      border-color: #4CAF50;
    }
    button {
      background-color: #4CAF50;
      color: white;
      padding: 8px 12px;
      margin-top: 4px;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      transition: background-color 0.3s ease;
      font-size: 14px;
    }
    button:hover {
      background-color: #45a049;
    }
    .actions button {
      margin-left: 4px;
    }
    .add-user-section {
      background-color: #1E1E1E;
      padding: 20px;
      border-radius: 10px;
      margin-top: 30px;
      width: 320px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    }
    .add-user-section input, .add-user-section select {
      margin-bottom: 12px;
    }
    .add-user-section button {
      width: 100%;
    }
    @media (max-width: 768px) {
      table, .add-user-section { width: 100%; }
    }
  </style>
</head>
<body>

  <div class="header">
    <h1>Dhasu Cheat Login System</h1>
    <h3>Manage your users with ease and security.</h3>
  </div>

  <h2>User Manager</h2>

  <div>
    <label>Select Panel:
      <select id="panelFilter" onchange="loadUsers()">
        <option value="free">Free</option>
        <option value="visible">Visible</option>
        <option value="silent">Silent</option>
        <option value="keypanel">Keypanel</option>
      </select>
    </label>
  </div>

  <table id="userTable">
    <thead>
      <tr><th>Username</th><th>Password</th><th>Expiry</th><th>Panel</th><th>HWID</th><th>Actions</th></tr>
    </thead>
    <tbody></tbody>
  </table>

<div class="add-user-section" style="background:linear-gradient(145deg,#151515,#1e1e1e); border:1px solid #2d2d2d; border-radius:12px; padding:22px; box-shadow:0 7px 18px rgba(0,0,0,0.45);">
  <h3 style="margin-bottom:18px; font-size:22px; font-weight:600; color:#22c55e; display:flex; align-items:center; gap:8px;">
    ➕ Add New User
  </h3>

  <div style="display:flex; flex-direction:column; gap:14px;">
    <input id="newUsername" placeholder="Username"
      style="padding:12px; border-radius:10px; background:#232323; border:1px solid #333; color:#fff;"/>
    <input id="newPassword" placeholder="Password"
      style="padding:12px; border-radius:10px; background:#232323; border:1px solid #333; color:#fff;"/>
    <input id="newExpiry" placeholder="yyyy-mm-dd"
      style="padding:12px; border-radius:10px; background:#232323; border:1px solid #333; color:#fff;"/>

    <select id="newPanel"
      style="padding:12px; border-radius:10px; background:#232323; border:1px solid #333; color:#fff;">
      <option value="free">Free</option>
      <option value="visible">Visible</option>
      <option value="silent">Silent</option>
      <option value="keypanel">Keypanel</option>
    </select>

    <button onclick="addUser()"
      style="border:none; padding:12px; border-radius:10px; background:linear-gradient(135deg,#28d162,#1faa4c); color:#fff; font-size:15px; font-weight:600; cursor:pointer; box-shadow:0 4px 10px rgba(0,0,0,0.3); transition:transform 0.1s;">
      Add User
    </button>
  </div>
</div>

<script>
  // subtle button hover effect
  const btn=document.querySelector('.add-user-section button');
  btn.onmouseover=()=>btn.style.transform='scale(1.02)';
  btn.onmouseout=()=>btn.style.transform='scale(1)';
</script>


  <script>
    async function loadUsers() {
      const panel = document.getElementById('panelFilter').value;
      const res = await fetch('/users');
      const users = await res.json();
      const table = document.querySelector('#userTable tbody');
      table.innerHTML = '';
      users.forEach((user, i) => {
        if (user.panel === panel) {
          table.innerHTML += \`
            <tr>
              <td><input value="\${user.username}" id="u\${i}" /></td>
              <td><input value="\${user.password}" id="p\${i}" /></td>
              <td><input value="\${user.expiry}" id="e\${i}" /></td>
              <td>
                <select id="panel\${i}">
                  <option value="free" \${user.panel === 'free' ? 'selected' : ''}>Free</option>
                  <option value="visible" \${user.panel === 'visible' ? 'selected' : ''}>Visible</option>
                  <option value="silent" \${user.panel === 'silent' ? 'selected' : ''}>Silent</option>
                  <option value="keypanel" \${user.panel === 'keypanel' ? 'selected' : ''}>keypanel</option>
                </select>
              </td>
              <td>\${user.HWID || "None"}</td>
              <td class="actions">
                <button onclick="save(\${i})">Save</button>
                <button onclick="del(\${i})">Delete</button>
                <button onclick="resetHWID('\${user.username}')">Reset HWID</button>
              </td>
            </tr>\`;
        }
      });
    }

    async function save(index) {
      const username = document.getElementById('u' + index).value;
      const password = document.getElementById('p' + index).value;
      const expiry = document.getElementById('e' + index).value;
      const panel = document.getElementById('panel' + index).value;
      await fetch('/update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ index, username, password, expiry, panel })
      });
      loadUsers();
    }

    async function del(index) {
      await fetch('/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ index })
      });
      loadUsers();
    }

    async function addUser() {
      const username = document.getElementById('newUsername').value;
      const password = document.getElementById('newPassword').value;
      const expiry = document.getElementById('newExpiry').value;
      const panel = document.getElementById('newPanel').value;
      await fetch('/add-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, expiry, panel })
      });
      loadUsers();
    }

    async function resetHWID(username) {
      if (!confirm(\`Reset HWID for \${username}?\`)) return;
      await fetch('/reset-hwid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      loadUsers();
    }

    loadUsers();
  </script>

</body>
</html>
    `);
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
