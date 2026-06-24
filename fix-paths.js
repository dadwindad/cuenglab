const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach((file) => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else {
            if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk(path.join(process.cwd(), 'frontend'));

for (const file of files) {
    if (file.includes('next.config.ts') || file.includes('node_modules') || file.includes('.next')) continue;

    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Fix redirect
    if (content.includes("redirect('/cuenglab/")) {
        content = content.replace(/redirect\('\/cuenglab\//g, "redirect('/");
        changed = true;
    }

    // Fix router.push
    if (content.includes("router.push('/cuenglab/")) {
        content = content.replace(/router\.push\('\/cuenglab\//g, "router.push('/");
        changed = true;
    }

    // Fix href
    if (content.includes("href: '/cuenglab/")) {
        content = content.replace(/href: '\/cuenglab\//g, "href: '/");
        changed = true;
    }

    if (changed) {
        fs.writeFileSync(file, content);
        console.log('Fixed', file);
    }
}
