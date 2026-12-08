document.addEventListener('DOMContentLoaded', () => {
    const key = 'batyrlar-alemi-favorites-v1';
    const heroName = 'Өрмекші адам';
    const button = document.getElementById('profileFavorite');
    const toast = document.getElementById('toast');
    let favorites = new Set();
    let timer;

    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(saved)) favorites = new Set(saved);
    } catch {
        favorites = new Set();
    }

    function updateButton() {
        const selected = favorites.has(heroName);
        button.setAttribute('aria-pressed', String(selected));
        button.textContent = selected ? '♥ Таңдаулыда' : '♡ Таңдаулыға қосу';
    }

    button.addEventListener('click', () => {
        if (favorites.has(heroName)) {
            favorites.delete(heroName);
            toast.textContent = 'Өрмекші адам таңдаулылардан алынды';
        } else {
            favorites.add(heroName);
            toast.textContent = 'Өрмекші адам таңдаулыларға қосылды';
        }
        try {
            localStorage.setItem(key, JSON.stringify([...favorites]));
        } catch {
            toast.textContent = 'Таңдауды сақтау мүмкін болмады';
        }
        updateButton();
        toast.classList.add('show');
        window.clearTimeout(timer);
        timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
    });

    updateButton();
});
