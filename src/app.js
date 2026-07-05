(() => {
  const routes = {
    '/': Dashboard.render,
    '/habits': Habits.render,
    '/tasks': Tasks.render,
    '/mood': Mood.render,
    '/finance': Finance.render,
  };

  const viewRoot = document.getElementById('view-root');

  function navigate() {
    const path = location.hash.slice(1) || '/';
    const renderFn = routes[path] || Dashboard.render;

    document.querySelectorAll('.topnav nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.route === path);
    });

    renderFn(viewRoot);
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', navigate);
  window.addEventListener('DOMContentLoaded', () => {
    Theme.init();
    navigate();
  });
})();
