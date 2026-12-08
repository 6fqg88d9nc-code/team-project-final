document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('heroesGrid');
    const cards = [...document.querySelectorAll('.hero-card')];
    const filterButtons = [...document.querySelectorAll('.filter-btn')];
    const searchInput = document.getElementById('searchInput');
    const clearSearchButton = document.getElementById('clearSearch');
    const sortSelect = document.getElementById('sortSelect');
    const themeToggle = document.getElementById('themeToggle');
    const noResults = document.getElementById('noResults');
    const overlay = document.getElementById('modalOverlay');
    const modal = overlay.querySelector('.modal');
    const modalTitle = document.getElementById('modalTitle');
    const modalText = document.getElementById('modalText');
    const toast = document.getElementById('toast');
    const favoriteStorageKey = 'batyrlar-alemi-favorites-v1';
    const themeStorageKey = 'batyrlar-alemi-theme-v1';

    function readTheme() {
        try {
            return localStorage.getItem(themeStorageKey) === 'light' ? 'light' : 'dark';
        } catch {
            return 'dark';
        }
    }

    function applyTheme(theme) {
        const isLight = theme === 'light';
        document.documentElement.dataset.theme = isLight ? 'light' : 'dark';
        themeToggle.textContent = isLight ? '🌙 Қараңғы' : '☀️ Жарық';
        themeToggle.setAttribute('aria-label', isLight ? 'Қараңғы режимге ауысу' : 'Жарық режимге ауысу');
        themeToggle.setAttribute('aria-pressed', String(isLight));
        document.querySelector('meta[name="theme-color"]').content = isLight ? '#f3f5fa' : '#101523';
    }

    let currentFilter = 'all';
    let toastTimer;
    let lastFocusedElement = null;
    let favorites = readFavorites();

    cards.forEach((card, index) => {
        card.dataset.originalIndex = String(index);
        const image = card.querySelector('img');
        image.addEventListener('error', () => card.querySelector('.img-container').classList.add('image-broken'), { once: true });
        if (image.complete && image.naturalWidth === 0) card.querySelector('.img-container').classList.add('image-broken');
    });

    function readFavorites() {
        try {
            const saved = JSON.parse(localStorage.getItem(favoriteStorageKey) || '[]');
            return new Set(Array.isArray(saved) ? saved : []);
        } catch {
            return new Set();
        }
    }

    function saveFavorites() {
        try {
            localStorage.setItem(favoriteStorageKey, JSON.stringify([...favorites]));
        } catch {
            showToast('Таңдаулыларды сақтау мүмкін болмады. Браузердің сақтау рұқсатын тексер.');
        }
    }

    function normalize(value) {
        return value.toLocaleLowerCase('kk-KZ').trim().replace(/\s+/g, ' ');
    }

    function updateFavoriteButtons() {
        cards.forEach(card => {
            const name = card.dataset.name;
            const button = card.querySelector('[data-favorite]');
            const selected = favorites.has(name);
            button.setAttribute('aria-pressed', String(selected));
            button.textContent = selected ? '♥' : '♡';
            button.setAttribute('aria-label', `${name} кейіпкерін ${selected ? 'таңдаулылардан алу' : 'таңдаулыға қосу'}`);
            button.title = selected ? 'Таңдаулылардан алу' : 'Таңдаулыға қосу';
        });

        const count = String(favorites.size);
        document.getElementById('favoriteCountNav').textContent = count;
        document.getElementById('favoriteCountHero').textContent = count;
        document.getElementById('favoriteFilterCount').textContent = count;
    }

    function applyFilters() {
        const query = normalize(searchInput.value);
        const sort = sortSelect.value;
        const orderedCards = [...cards].sort((a, b) => {
            if (sort === 'az') return a.dataset.name.localeCompare(b.dataset.name, 'kk');
            if (sort === 'za') return b.dataset.name.localeCompare(a.dataset.name, 'kk');
            return Number(a.dataset.originalIndex) - Number(b.dataset.originalIndex);
        });

        orderedCards.forEach(card => grid.appendChild(card));
        let shown = 0;

        cards.forEach(card => {
            const universeMatch = currentFilter === 'all'
                || card.dataset.universe === currentFilter
                || (currentFilter === 'favorites' && favorites.has(card.dataset.name));
            const searchableText = normalize([
                card.dataset.name,
                card.dataset.alias,
                card.dataset.universe,
                card.querySelector('.subtitle').textContent,
                card.querySelector('.description').textContent
            ].join(' '));
            const searchMatch = query === '' || searchableText.includes(query);
            const visible = universeMatch && searchMatch;
            card.hidden = !visible;
            if (visible) shown += 1;
        });

        noResults.hidden = shown !== 0;
        clearSearchButton.hidden = searchInput.value.length === 0;
        filterButtons.forEach(button => {
            const active = button.dataset.filter === currentFilter;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
    }

    function resetFilters({ focusSearch = false } = {}) {
        currentFilter = 'all';
        searchInput.value = '';
        sortSelect.value = 'default';
        applyFilters();
        if (focusSearch) searchInput.focus();
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
    }

    function openModal(card) {
        if (!card) return;
        lastFocusedElement = document.activeElement;
        modalTitle.textContent = card.dataset.name;
        modalText.textContent = `${card.querySelector('.description').textContent} Әлемі: ${card.dataset.universe}.`;
        overlay.hidden = false;
        document.body.classList.add('modal-open');
        modal.focus();
        showToast(`${card.dataset.name} таңдалды`);
    }

    function closeModal() {
        if (overlay.hidden) return;
        overlay.hidden = true;
        document.body.classList.remove('modal-open');
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    }

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            currentFilter = button.dataset.filter;
            applyFilters();
        });
    });

    searchInput.addEventListener('input', applyFilters);
    clearSearchButton.addEventListener('click', () => {
        searchInput.value = '';
        applyFilters();
        searchInput.focus();
    });
    sortSelect.addEventListener('change', applyFilters);
    themeToggle.addEventListener('click', () => {
        const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        applyTheme(nextTheme);
        try {
            localStorage.setItem(themeStorageKey, nextTheme);
        } catch {
            showToast('Тақырыпты сақтау мүмкін болмады. Режим осы бет ашық кезде жұмыс істейді.');
        }
    });
    applyTheme(readTheme());
    document.getElementById('resetFilters').addEventListener('click', () => resetFilters());
    document.getElementById('emptyReset').addEventListener('click', () => resetFilters({ focusSearch: true }));
    document.querySelector('.nav-favorites').addEventListener('click', () => {
        currentFilter = 'favorites';
        applyFilters();
    });

    grid.addEventListener('click', event => {
        const favoriteButton = event.target.closest('[data-favorite]');
        if (favoriteButton) {
            const card = favoriteButton.closest('.hero-card');
            const name = card.dataset.name;
            if (favorites.has(name)) {
                favorites.delete(name);
                showToast(`${name} таңдаулылардан алынды`);
            } else {
                favorites.add(name);
                showToast(`${name} таңдаулыларға қосылды`);
            }
            saveFavorites();
            updateFavoriteButtons();
            applyFilters();
            return;
        }

        const selectButton = event.target.closest('[data-hero]');
        if (selectButton) openModal(selectButton.closest('.hero-card'));
    });

    document.getElementById('randomHero').addEventListener('click', () => {
        const visibleCards = cards.filter(card => !card.hidden);
        if (visibleCards.length === 0) {
            showToast('Алдымен сүзгіні өзгертіп көр.');
            return;
        }
        openModal(visibleCards[Math.floor(Math.random() * visibleCards.length)]);
    });

    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalCloseSecondary').addEventListener('click', closeModal);
    document.getElementById('modalOk').addEventListener('click', closeModal);
    overlay.addEventListener('click', event => {
        if (event.target === overlay) closeModal();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeModal();
        if (event.key === 'Tab' && !overlay.hidden) {
            const controls = [...modal.querySelectorAll('button')];
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    updateFavoriteButtons();
    applyFilters();
});
