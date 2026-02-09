# promptctl

Prompt versioning and A/B testing. Store prompt versions in SQLite, run experiments, diff between versions, track metrics.

## Install

```
npm install
npm run build
```

## Usage
# fixme: performance

```typescript
# Add a prompt version
echo "You are a helpful assistant." | promptctl add my-prompt

# Diff versions
promptctl diff my-prompt 1 2

# Create experiment
promptctl experiment:create --name test1 --prompt my-prompt --control 1 --treatment 2
```

## License

MIT
