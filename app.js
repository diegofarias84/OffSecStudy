// Configure Marked.js options
marked.use({
    gfm: true,
    breaks: true,
    highlight: function (code, lang) {
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
    }
});

const contentDisplay = document.getElementById('content-display');
const breadcrumbs = document.getElementById('breadcrumbs');
const menuContainer = document.querySelector('.nav-menu ul');
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.querySelector('.sidebar');

// Mobile Menu Toggle
if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

// Close sidebar on click outside (mobile)
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 &&
        sidebar && !sidebar.contains(e.target) &&
        menuToggle && !menuToggle.contains(e.target) &&
        sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
    }
});

// Render the Sidebar Recursively
function createTreeElement(node, parentPath = '') {
    if (!node) return document.createElement('span');

    const currentRelativePath = parentPath ? `${parentPath}/${node.name}` : node.name;
    const li = document.createElement('li');

    if (node.type === 'directory') {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.className = 'nav-folder';
        summary.innerHTML = `<span class="icon">📁</span> ${node.name}`;

        details.appendChild(summary);

        const ul = document.createElement('ul');
        ul.className = 'nested-list';

        if (node.children) {
            node.children.forEach(child => {
                ul.appendChild(createTreeElement(child, currentRelativePath));
            });
        }

        details.appendChild(ul);
        li.appendChild(details);

    } else {
        if (!node.name.toLowerCase().endsWith('.md')) return document.createDocumentFragment();

        const a = document.createElement('div');
        a.className = 'nav-item';
        a.innerHTML = `<span class="icon">📄</span> ${node.name.replace('.md', '')}`;
        a.setAttribute('data-path', currentRelativePath);

        a.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            a.classList.add('active');

            if (window.innerWidth <= 768) sidebar.classList.remove('open');
            loadContent(currentRelativePath);
        });

        li.appendChild(a);
    }
    return li;
}

async function initMenu() {
    try {
        const response = await fetch('/api/structure');
        const tree = await response.json();

        menuContainer.innerHTML = '';

        // Start from children of "HTB-CPTS-Notes"
        if (tree.children) {
            tree.children.forEach(child => {
                menuContainer.appendChild(createTreeElement(child, 'HTB-CPTS-Notes'));
            });
        }

    } catch (error) {
        console.error("Failed to load menu structure:", error);
        menuContainer.innerHTML = '<li style="color: red; padding: 1rem;">Failed to load menu</li>';
    }
}


// Function to fetch and render user-selected markdown
async function loadContent(path) {
    try {
        contentDisplay.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Loading content...</p>
            </div>
        `;

        const response = await fetch(path);

        if (!response.ok) {
            throw new Error(`Failed to load content: ${response.status}`);
        }

        const text = await response.text();
        let htmlContent = marked.parse(text);

        const folderPath = path.substring(0, path.lastIndexOf('/'));
        htmlContent = htmlContent.replace(/src="([^"]+)"/g, (match, src) => {
            if (src.startsWith('http') || src.startsWith('/')) return match;
            return `src="${folderPath}/${src}"`;
        });

        contentDisplay.innerHTML = htmlContent;
        hljs.highlightAll();

        const cleanName = path.split('/').pop().replace('.md', '').replace(/-/g, ' ');
        breadcrumbs.textContent = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

    } catch (error) {
        contentDisplay.innerHTML = `
            <div style="padding: 2rem; color: #ff6b6b; text-align: center;">
                <h2>Error Loading Content</h2>
                <p>${error.message}</p>
                <p>Ensure the file exists.</p>
            </div>
        `;
        console.error(error);
    }
}

initMenu();
