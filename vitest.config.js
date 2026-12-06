import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 只测纯逻辑（日期工具、表单模型），不渲染组件，因此不需要 jsdom
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
