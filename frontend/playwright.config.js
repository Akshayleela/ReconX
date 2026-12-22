import {defineConfig} from '@playwright/test'

const baseURL='http://127.0.0.1:14173'
export default defineConfig({
  testDir:'e2e',
  workers:1,
  timeout:60000,
  use:{baseURL,channel:process.env.RECONX_BROWSER || undefined},
  webServer:[
    {
      command:'java -jar ../backend/target/reconx-0.1.0.jar --server.port=18080 --reconx.upload=true --spring.flyway.default-schema=reconx_browser',
      env:{RECONX_DB_URL:'jdbc:postgresql://127.0.0.1:5432/reconx_test?currentSchema=reconx_browser'},
      url:'http://127.0.0.1:18080/api/dashboard',
      timeout:90000
    },
    {command:'vite preview --port 14173 --strictPort',env:{RECONX_E2E:'1'},url:baseURL}
  ]
})
