const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

// Helper function to recursively scan directories
function getDirectoryTree(dirPath) {
    const stats = fs.statSync(dirPath);
    const name = path.basename(dirPath);

    if (!stats.isDirectory()) {
        return { type: 'file', name: name, path: dirPath };
    }

    if (name === '.git' || name === 'node_modules' || name.startsWith('.')) {
        return null;
    }

    const children = fs.readdirSync(dirPath)
        .map(child => getDirectoryTree(path.join(dirPath, child)))
        .filter(Boolean);

    // Sort: Folders first, then files
    children.sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === 'directory' ? -1 : 1;
    });

    return { type: 'directory', name: name, path: dirPath, children: children };
}

// API Endpoint to get the structure of the notes
app.get('/api/structure', (req, res) => {
    const rootPath = path.join(__dirname, 'HTB-CPTS-Notes');
    try {
        const tree = getDirectoryTree(rootPath);
        res.json(tree);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Serve static files from the current directory
app.use(express.static(path.join(__dirname, '/')));

// Serve index.html for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
