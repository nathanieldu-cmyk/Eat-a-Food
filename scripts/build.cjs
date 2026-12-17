const path = require('node:path');
require('./build-save-crypto.cjs');
require('./protect-build.cjs').build({root: path.resolve(__dirname, '..')});
