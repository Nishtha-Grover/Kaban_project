import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function mountReactApp(app) {
    const distDir = fileURLToPath(new URL('../../FE/dist', import.meta.url));
    const distIndex = path.join(distDir, 'index.html');
    if (!existsSync(distIndex)) return;

    // Redirect legacy /app/* URLs cleanly to root React routes.
    app.get(['/app', '/app/*splat'], (req, res) => {
        const suffix = req.path.replace(/^\/app(?=\/|$)/, '') || '/';
        res.redirect(301, suffix);
    });

    app.use('/assets', express.static(path.join(distDir, 'assets'), {
        immutable: true,
        maxAge: '1y',
        index: false,
        dotfiles: 'ignore'
    }));
    app.use('/', express.static(distDir, {
        maxAge: 0,
        dotfiles: 'ignore',
        index: false
    }));
    app.get(['/', '/*splat'], (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/legacy')) return next();
        if (path.extname(req.path) !== '') return next();
        res.set('Cache-Control', 'no-cache');
        res.sendFile('index.html', { root: distDir, dotfiles: 'deny' }, error => {
            if (error) next(error);
        });
    });
}

export function mountLegacyFrontend(app) {
    const legacyRoot = fileURLToPath(new URL('../../CE1/', import.meta.url));
    const sendOptions = { root: legacyRoot, dotfiles: 'deny', maxAge: 0 };

    // Redirect /legacy to /legacy/ so relative css/ and js/ paths resolve properly.
    app.get('/legacy', (req, res, next) => {
        if (req.path === '/legacy/') return next();
        res.redirect(301, '/legacy/');
    });

    const pages = ['index.html', 'login.html', 'signup.html', 'board.html', 'studio.html'];
    for (const page of pages) {
        const routes = page === 'index.html'
            ? ['/legacy/', '/legacy/index.html']
            : [`/legacy/${page}`];
        app.get(routes, (req, res, next) => {
            res.set('Cache-Control', 'no-cache');
            res.sendFile(page, sendOptions, error => { if (error) next(error); });
        });
    }

    for (const [folder, extension] of [['css', '.css'], ['js', '.js']]) {
        app.use(`/legacy/${folder}`, (req, res, next) => {
            if (!new RegExp(`^/[a-zA-Z0-9_-]+\\${extension}$`).test(req.path)) return next();
            return express.static(`${legacyRoot}${folder}`, {
                dotfiles: 'ignore', index: false, redirect: false, maxAge: 0
            })(req, res, next);
        });
    }

    app.get(['/legacy/data/student-tasks.json', '/data/student-tasks.json'], (req, res, next) => {
        res.sendFile('data/student-tasks.json', sendOptions, error => { if (error) next(error); });
    });
}

export function mountFrontend(app) {
    mountLegacyFrontend(app);
    mountReactApp(app);
}
