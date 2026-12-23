import {defineConfig} from '@playwright/test'
import {resolve} from 'node:path'

const cwd=resolve(process.env.RECONX_RELEASE_DIR)
const baseURL='http://127.0.0.1:14174'
export default defineConfig({
  testDir:'release-tests',timeout:60000,workers:1,
  use:{baseURL,channel:process.env.RECONX_BROWSER||undefined},
  webServer:[
    {cwd,command:'node start-demo.mjs',url:baseURL,env:{RECONX_DEMO_PORT:'14174'}},
    {cwd,command:'java -jar reconx.jar --server.port=18081 --reconx.upload=true --spring.flyway.default-schema=reconx_release',
      url:'http://127.0.0.1:18081/api/dashboard',timeout:90000,
      env:{RECONX_DB_URL:'jdbc:postgresql://127.0.0.1:5432/reconx_test?currentSchema=reconx_release'}}
  ]
})
