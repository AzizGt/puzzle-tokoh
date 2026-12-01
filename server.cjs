// Compatibility entry point; use npm start for the account-backed local server.
import('./scripts/dev.mjs').catch(error=>{console.error(error);process.exitCode=1;});
