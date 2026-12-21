module.exports = async (pg) => { console.log('running', await pg.evaluate(() => window.__game.running)); };
