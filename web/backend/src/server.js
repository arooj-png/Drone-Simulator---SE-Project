'use strict';
const { createApp } = require('./app');
const { port } = require('./config');
createApp().listen(port, () => console.log(`Aerolattice portal listening on http://localhost:${port}`));
