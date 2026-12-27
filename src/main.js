import { app } from './app.js';
import { renderMenu } from './ui/menu.js';
import { toast } from './ui/common.js';
window.addEventListener('error', e => { console.error(e.error || e.message); toast('Something went wrong. Check the browser console for details.'); });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); toast(e.reason?.message || 'A network operation failed.'); });
renderMenu();
