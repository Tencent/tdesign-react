module.exports = {
  rules: {
    'react/react-in-jsx-scope': 'off',
    'simple-import-sort/imports': [
      'error',
      {
        // 全部放进同一个组，组内分桶控制顺序（type 优先），组间不插入空行
        groups: [
          [
            '^react\\u0000$',
            '^@?\\w.*\\u0000$',
            '^@/.*\\u0000$',
            '^\\..*\\u0000$',
            '^(assert|buffer|child_process|cluster|console|constants|crypto|dgram|dns|domain|events|fs|http|https|module|net|os|path|punycode|querystring|readline|repl|stream|string_decoder|sys|timers|tls|tty|url|util|vm|zlib)(/.*|$)',
            '^\\u0000',
            '^react',
            '^\\w',
            '^@\\w',
            '^@/',
            '^\\.',
            '\\.css$',
            '\\.less$',
          ],
        ],
      },
    ],
  },
};
