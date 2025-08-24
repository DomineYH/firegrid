/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  // 환경 변수 로드 (현재 디렉토리와 상위 디렉토리에서)
  const env = loadEnv(mode, process.cwd(), '');
  const parentEnv = loadEnv(mode, resolve(process.cwd(), '..'), '');
  
  // 부모 디렉토리의 env 파일에서 API 키 우선 사용
  const GOOGLE_MAPS_API_KEY = parentEnv.GOOGLE_MAPS_API_KEY || env.GOOGLE_MAPS_API_KEY;

  return {
    root: 'src',
  
  // 개발 서버 설정
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  
  // 빌드 설정
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, 'src/index.html'),
    },
    // 성능 최적화
    minify: 'terser',
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    assetsInlineLimit: 4096
  },
  
  // 경로 별칭
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/game': resolve(__dirname, './src/game'),
      '@/renderer': resolve(__dirname, './src/renderer'),
      '@/entities': resolve(__dirname, './src/entities'),
      '@/ui': resolve(__dirname, './src/ui'),
      '@/core': resolve(__dirname, './src/core'),
      '@/assets': resolve(__dirname, './src/assets')
    }
  },
  
  // 최적화 설정
  optimizeDeps: {
    include: ['pixi.js', 'howler']
  },
  
    // 환경 변수
    define: {
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
      __VERSION__: JSON.stringify(process.env.npm_package_version || '0.1.0'),
      __GOOGLE_MAPS_API_KEY__: JSON.stringify(GOOGLE_MAPS_API_KEY)
    },

    // 테스트 설정
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./test-setup.ts'],
      include: ['src/**/*.test.ts', 'src/**/*.spec.ts']
    }
  };
});