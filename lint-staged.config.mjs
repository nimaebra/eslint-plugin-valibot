export default {
  '*.{js,cjs,mjs,ts}': [
    'eslint --fix --no-warn-ignored',
    'prettier --write --ignore-unknown',
  ],
  '*.{json,md,yaml,yml}': 'prettier --write --ignore-unknown',
};
