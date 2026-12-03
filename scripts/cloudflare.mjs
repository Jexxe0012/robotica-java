import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Keep Wrangler's project credentials in the ignored runtime directory. All npm
// Cloudflare commands reuse the same authorized account without printing tokens.
const root=fileURLToPath(new URL('../',import.meta.url));
const config=fileURLToPath(new URL('../.sites-runtime/cloudflare-config',import.meta.url));
const cli=fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js',import.meta.url));
const child=spawn(process.execPath,[cli,...process.argv.slice(2)],{cwd:root,stdio:'inherit',env:{...process.env,XDG_CONFIG_HOME:process.env.XDG_CONFIG_HOME??config}});
child.on('error',()=>{console.error('No pudimos iniciar Wrangler. Ejecuta npm ci e inténtalo otra vez.');process.exitCode=1;});
child.on('exit',code=>{process.exitCode=code??1;});
