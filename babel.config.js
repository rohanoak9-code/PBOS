module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@config':       './src/config',
            '@db':           './src/db',
            '@navigation':   './src/navigation',
            '@repositories': './src/repositories',
            '@screens':      './src/screens',
            '@stores':       './src/stores',
            '@theme':        './src/theme',
            '@utils':        './src/utils',
          },
          extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
        },
      ],
    ],
  };
};
