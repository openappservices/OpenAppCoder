const express = require('express');
const cors = require('cors');
const axios = require('axios');
const Docker = require('dockerode');
const fs = require('fs-extra');
const path = require('path');
const morgan = require('morgan');
const AdmZip = require('adm-zip');

const app = express();
const docker = new Docker({ socketPath: '/var/run/docker.sock' });
const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const GENERATED_APPS_DIR = path.join(__dirname, 'generated_apps');
fs.ensureDirSync(GENERATED_APPS_DIR);

// Helper to extract multiple files from LLM response
function extractFiles(text) {
    const files = [];
    // Matches "File: filename" followed by "```lang code ```"
    const fileRegex = /File:\s*([a-zA-Z0-9._\-/]+)\s*\n\s*```(?:html|css|javascript|js)?\n([\s\S]*?)```/gi;
    let match;
    while ((match = fileRegex.exec(text)) !== null) {
        files.push({
            path: match[1],
            content: match[2].trim()
        });
    }

    // Fallback: If no "File:" markers found, treat as index.html
    if (files.length === 0) {
        const codeBlockRegex = /```(?:html|css|javascript|js)?\n([\s\S]*?)```/gi;
        const fallbackMatch = codeBlockRegex.exec(text);
        if (fallbackMatch) {
            files.push({ path: 'index.html', content: fallbackMatch[1].trim() });
        } else if (text.trim()) {
            files.push({ path: 'index.html', content: text.trim() });
        }
    }
    return files;
}

app.post('/api/generate', async (req, res) => {
    const { prompt, existingCode } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    try {
        console.log(`Generating code for prompt: ${prompt}`);

        let systemPrompt = `You are an expert web developer. Create a web application based on the user request.
Separate the code into appropriate files (e.g., index.html, style.css, script.js).
You MUST follow this format exactly for each file:

File: filename.ext
\`\`\`language
code
\`\`\`

Return ONLY the files in this format.`;

        let userPrompt = prompt;

        if (existingCode) {
            systemPrompt = `You are an expert web developer. Modify the provided multi-file project based on the instructions.
You MUST follow this format exactly for each file:

File: filename.ext
\`\`\`language
code
\`\`\`

Return ONLY the complete, updated files in this format.`;
            userPrompt = `Existing Project Files:\n${JSON.stringify(existingCode, null, 2)}\n\nInstructions: ${prompt}`;
        }

        const response = await axios.post(`${OLLAMA_HOST}/api/generate`, {
            model: 'gemma3:1b',
            system: systemPrompt,
            prompt: userPrompt,
            stream: false
        });

        const rawContent = response.data.response;
        const files = extractFiles(rawContent);

        res.json({ files });
    } catch (error) {
        if (error.response) {
            console.error('Ollama Error Response:', error.response.status, error.response.data);
        } else {
            console.error('Ollama Error:', error.message);
        }
        res.status(500).json({ error: 'Failed to generate code via Gemma 3' });
    }
});

app.get('/api/apps', async (req, res) => {
    try {
        const containers = await docker.listContainers({ all: true });
        const appContainers = containers.filter(c => c.Names[0].startsWith('/app-'));

        const apps = await Promise.all(appContainers.map(async c => {
            const appId = c.Names[0].replace('/', '');
            const appDir = path.join(GENERATED_APPS_DIR, appId);

            const files = [];
            try {
                const dirFiles = await fs.readdir(appDir);
                for (const file of dirFiles) {
                    const stats = await fs.stat(path.join(appDir, file));
                    if (stats.isFile()) {
                        const content = await fs.readFile(path.join(appDir, file), 'utf8');
                        files.push({ path: file, content });
                    }
                }
            } catch (e) { }

            return {
                id: appId,
                name: appId,
                url: `http://localhost:${c.Ports[0]?.PublicPort || ''}`,
                files
            };
        }));

        res.json(apps);
    } catch (error) {
        res.status(500).json({ error: 'Failed to list apps' });
    }
});

app.post('/api/deploy', async (req, res) => {
    const { files, appName } = req.body;
    if (!files || !Array.isArray(files) || !appName) {
        return res.status(400).json({ error: 'Files array and appName are required' });
    }

    const appId = appName.toLowerCase().replace(/\s+/g, '-');
    const appDir = path.join(GENERATED_APPS_DIR, appId);

    try {
        await fs.ensureDir(appDir);
        // Clean old files
        await fs.emptyDir(appDir);

        for (const file of files) {
            const filePath = path.join(appDir, file.path);
            await fs.ensureDir(path.dirname(filePath));
            await fs.writeFile(filePath, file.content);
        }

        let container;
        try {
            const oldContainer = docker.getContainer(appId);
            const data = await oldContainer.inspect();
            if (data.State.Running) {
                const port = data.NetworkSettings.Ports['80/tcp'][0].HostPort;
                return res.json({ success: true, url: `http://localhost:${port}`, appId });
            }
            await oldContainer.remove({ force: true });
        } catch (e) { }

        console.log(`Deploying container: ${appId}`);
        container = await docker.createContainer({
            Image: 'nginx:alpine',
            name: appId,
            HostConfig: {
                Binds: [`/Users/phanindra/Documents/Apps/Coder/generated_apps/${appId}:/usr/share/nginx/html:ro`],
                PortBindings: { '80/tcp': [{ HostPort: '0' }] }
            }
        });

        await container.start();
        const data = await container.inspect();
        const port = data.NetworkSettings.Ports['80/tcp'][0].HostPort;

        res.json({ success: true, url: `http://localhost:${port}`, appId });
    } catch (error) {
        console.error('Deployment Error:', error.stack);
        res.status(500).json({ error: 'Failed to deploy app' });
    }
});

app.get('/api/apps/:id/download', async (req, res) => {
    const { id } = req.params;
    const appId = id.toLowerCase().replace(/\s+/g, '-');
    const appDir = path.join(GENERATED_APPS_DIR, appId);

    try {
        if (!(await fs.pathExists(appDir))) {
            return res.status(404).json({ error: 'App not found' });
        }

        const zip = new AdmZip();
        zip.addLocalFolder(appDir);
        const zipBuffer = zip.toBuffer();

        res.set({
            'Content-Type': 'application/zip',
            'Content-Disposition': `attachment; filename=${appId}.zip`,
            'Content-Length': zipBuffer.length
        });

        res.send(zipBuffer);
    } catch (error) {
        console.error('Download Error:', error.stack);
        res.status(500).json({ error: 'Failed to generate download' });
    }
});

app.delete('/api/apps/:id', async (req, res) => {
    const { id } = req.params;
    const appId = id.toLowerCase().replace(/\s+/g, '-');
    const appDir = path.join(GENERATED_APPS_DIR, appId);

    try {
        // 1. Stop and remove container if it exists
        try {
            const container = docker.getContainer(appId);
            await container.stop();
            await container.remove();
        } catch (e) {
            // Container doesn't exist or already stopped, ignore
        }

        // 2. Delete files from disk
        if (await fs.pathExists(appDir)) {
            await fs.remove(appDir);
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Delete Error:', error.stack);
        res.status(500).json({ error: 'Failed to delete app' });
    }
});

app.listen(PORT, () => {
    console.log(`Backend listening on port ${PORT}`);
});
