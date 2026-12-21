// ruta de pixi.min.js instalado con npm (el juego lo pide a un CDN; aquí se sirve local)
const { dirname, join } = require('path'); module.exports = join(dirname(require.resolve('pixi.js')), '..', 'dist', 'pixi.min.js');
