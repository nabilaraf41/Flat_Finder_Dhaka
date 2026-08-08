// auth.js
// Shared on every page. Fetches the current session (guest/user/admin)
// and renders the navbar accordingly.

async function getSession() {
  try {
    const res = await fetch('/api/auth/me');
    return await res.json(); // { role: 'guest' } or { id, name, role }
  } catch (e) {
    return { role: 'guest' };
  }
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = 'index.html';
}

async function renderNav() {
  const session = await getSession();
  const nav = document.getElementById('authNav');
  if (nav) {
    if (session.role === 'guest') {
      nav.innerHTML = `<a href="login.html">Login</a><a href="signup.html">Signup</a>`;
    } else {
      const links = [];
      if (session.role === 'user') links.push(`<a href="post-listing.html">Post Listing</a>`);
      if (session.role === 'admin') links.push(`<a href="admin.html">Admin</a>`);
      links.push(`<span class="nav-user">Hi, ${session.name}</span>`);
      links.push(`<a href="#" id="logoutLink">Logout</a>`);
      nav.innerHTML = links.join('');
      const logoutLink = document.getElementById('logoutLink');
      if (logoutLink) logoutLink.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    }
  }
  return session;
}
