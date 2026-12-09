import { cp, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const ce1Root = new URL('CE1/', root);
const output = new URL('dist/', root);
const legacyOutput = new URL('legacy/', output);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

if (process.env.SKIP_REACT_BUILD !== '1') {
    const feDir = fileURLToPath(new URL('../FE', import.meta.url));
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const run = args => {
        const result = spawnSync(npmCmd, args, {
            cwd: feDir,
            stdio: 'inherit',
            shell: process.platform === 'win32'
        });
        if (result.error) throw result.error;
        if (result.status !== 0) process.exit(result.status ?? 1);
    };
    // Ensure Vite and Tailwind devDependencies install even when NODE_ENV=production (e.g. Netlify).
    run(['ci', '--include=dev']);
    run(['run', 'build']);
    await cp(new URL('FE/dist', root), output, { recursive: true });
}

const legacyFiles = ['index.html', 'login.html', 'signup.html', 'board.html', 'studio.html', 'data/student-tasks.json'];
for (const [folder, extension] of [['css', 'css'], ['js', 'js']]) {
    for (const name of await readdir(new URL(folder + '/', ce1Root))) {
        if (new RegExp(`^[a-zA-Z0-9_-]+\\.${extension}$`).test(name)) legacyFiles.push(`${folder}/${name}`);
    }
}
for (const file of legacyFiles) {
    const target = new URL(file, legacyOutput);
    await mkdir(new URL('./', target), { recursive: true });
    await copyFile(new URL(file, ce1Root), target);
}

// Keep /data/student-tasks.json available at root as well for FE React College Task Library.
const rootDataTarget = new URL('data/student-tasks.json', output);
await mkdir(new URL('./', rootDataTarget), { recursive: true });
await copyFile(new URL('data/student-tasks.json', ce1Root), rootDataTarget);

console.log(`Built React frontend at root and ${legacyFiles.length} CE1 legacy files under /legacy. Server code and secrets excluded.`);
