import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', '*.mjs', '*.ts', '*.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
