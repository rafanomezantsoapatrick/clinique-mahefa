// NAVBAR + SIDEBAR partagés pour toutes les interfaces
(async function(){
  if(document.getElementById('app-navbar')) return;
  const me = await fetch('/api/auth/me').then(r=>r.json()).catch(()=>({}));
  const u = me.user || {name:'Invité', role:'patient'};
  const isAdmin = u.role === 'admin';

  const style = document.createElement('style');
  style.textContent = `
  #app-navbar{position:fixed;top:0;left:0;right:0;height:56px;background:#111;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 16px;z-index:1000}
  #app-navbar b{font-size:16px} #app-navbar span{font-size:12px;background:#333;padding:4px 10px;border-radius:20px;margin-left:8px}
  #app-sidebar{position:fixed;top:56px;left:0;bottom:0;width:220px;background:#fff;border-right:1px solid #eee;padding:16px;z-index:999;overflow:auto}
  #app-sidebar a{display:block;padding:10px 12px;border-radius:10px;color:#111;text-decoration:none;font-size:14px;margin-bottom:4px}
  #app-sidebar a:hover,#app-sidebar a.active{background:#111;color:#fff}
  #app-sidebar .section{font-size:11px;color:#888;margin:14px 0 6px;text-transform:uppercase}
  #app-content{margin-left:220px;padding-top:56px}
  @media(max-width:768px){ #app-sidebar{display:none} #app-content{margin-left:0} }
  #menuBtn{display:none;background:none;border:1px solid #444;color:#fff;padding:6px 10px;border-radius:8px}
  @media(max-width:768px){ #menuBtn{display:block} #app-sidebar.open{display:block;position:fixed} }
  `;
  document.head.appendChild(style);

  const nav = document.createElement('div');
  nav.id = 'app-navbar';
  nav.innerHTML = `<div><button id="menuBtn">☰</button> <b>🦷 Cabinet Dentaire</b> <span>${u.name} • ${u.role}</span></div><div><button id="navLogout" style="background:#fff;border:0;padding:7px 14px;border-radius:20px;cursor:pointer">Déconnexion</button></div>`;
  document.body.prepend(nav);

  const side = document.createElement('div');
  side.id = 'app-sidebar';
  side.innerHTML = `
    <div class="section">Menu</div>
    <a href="/dashboard.html" data-link="dashboard">📊 Dashboard</a>
    <a href="/assistant.html" data-link="assistant">💬 Assistant IA</a>
    ${isAdmin ? `
    <div class="section">Admin uniquement</div>
    <a href="/admin-patients.html" data-link="admin-patients">👥 Patients</a>
    <a href="/dashboard.html?view=admin" data-link="admin">📅 Rendez-vous</a>
    ` : `
    <div class="section">Mon espace</div>
    <a href="/dashboard.html" data-link="dashboard">👤 Mes rendez-vous</a>
    `}
    <div class="section">Compte</div>
    <a href="/dashboard.html">⚙️ Mon profil</a>
  `;
  document.body.appendChild(side);

  // Met le contenu dans #app-content si pas déjà fait
  const main = document.querySelector('main') || document.body;
  // On décale tout le body sauf navbar/sidebar
  document.querySelectorAll('body > *:not(#app-navbar):not(#app-sidebar)').forEach(el=>{
    el.style.marginLeft = window.innerWidth > 768 ? '220px' : '0';
    el.style.paddingTop = el.tagName==='HEADER' ? '56px' : '';
  });
  // Active link
  const cur = location.pathname.split('/').pop();
  side.querySelectorAll('a').forEach(a=>{ if(a.getAttribute('href').includes(cur)) a.classList.add('active'); });

  document.getElementById('menuBtn').onclick = ()=> side.classList.toggle('open');
  document.getElementById('navLogout').onclick = async ()=>{ await fetch('/api/auth/logout',{method:'POST'}); location.href='/login.html'; };
})();
