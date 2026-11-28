# ENV Viewer

Copy any value from your `.env` files in one click.

## Features

ENV Viewer adds a **Copy KEY** link above every variable in your `.env` files. Click it and the value goes straight to your clipboard. No more selecting text by hand, and no more copying the quotes by accident.

- Works on any file matching `.env*` (`.env`, `.env.local`, `.env.production`, …)
- Removes surrounding quotes, so `API_KEY="abc123"` copies `abc123`
- Shows a short confirmation in the status bar after each copy

## Supported syntax

```env
# Comments and blank lines are ignored

DATABASE_URL=postgres://localhost:5432/app
export NODE_ENV=production
API_KEY="abc123"
SECRET = 'my secret'
```

Each of the variables above gets its own **Copy** link.

## Known limitations

- Values that span several lines aren't supported. Only the first line is copied, including its opening quote.
- Inline comments are treated as part of the value: `KEY=value # note` copies `value # note`.
- If another extension (for example DotENV) assigns its own language to `.env` files, the Copy links may not appear.

## Release notes

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
