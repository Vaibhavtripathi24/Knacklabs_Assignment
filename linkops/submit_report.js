const { execFileSync } = require('child_process');
const fs = require('fs');

const reportJson = fs.readFileSync('report_m7_debug.json', 'utf8');
const bashPath = 'C:\\Program Files\\Git\\bin\\bash.exe';

console.log('Submitting report...');
const out = execFileSync(bashPath, ['-c', `~/.local/bin/upsk report '${reportJson.replace(/'/g, "'\\''")}'`]);
console.log(out.toString());
