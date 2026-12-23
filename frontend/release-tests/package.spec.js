import {test,expect} from '@playwright/test'
import {resolve} from 'node:path'
import AxeBuilder from '@axe-core/playwright'

async function investigate(page){
  await page.getByRole('button',{name:'Exceptions',exact:true}).click()
  await page.getByRole('button',{name:/^RG-1 /}).click()
  return page.getByLabel(/Practice note/)
}

test('isolated demo notes, expiry and reset',async({page,browser,request,baseURL})=>{
  const other=await browser.newPage()
  try{
    await page.clock.install()
    await page.goto('/')
    await other.goto(baseURL)
    await page.getByText('Launch demo').click()
    await other.getByText('Launch demo').click()
    const session=p=>p.locator('meta[name=demo-session]').getAttribute('content')
    const id=await session(page)
    expect(id).toBeTruthy()
    expect(await session(other)).not.toBe(id)
    expect((await request.post('/api/imports')).status()).toBe(405)
    expect((await request.get('/api/cases')).status()).toBe(404)
    await expect(page.getByLabel('Analytics batch').locator('option')).toHaveCount(2)
    await expect(page.getByRole('button',{name:'Import files'})).toHaveCount(0)
    const note=await investigate(page)
    await note.fill('Synthetic review A')
    await page.getByRole('button',{name:'Save practice note'}).click()
    await expect(page.getByRole('status')).toContainText('Saved in this tab')
    const second=await investigate(other)
    await expect(second).toHaveValue('')
    await second.fill('Synthetic review B')
    await other.getByRole('button',{name:'Save practice note'}).click()
    await page.getByRole('button',{name:'Overview',exact:true}).click()
    await expect(await investigate(page)).toHaveValue('Synthetic review A')
    await page.getByRole('button',{name:'Reset demo'}).click()
    await expect(page.locator('meta[name=demo-session]')).not.toHaveAttribute('content',id)
    await page.getByText('Launch demo').click()
    await expect(await investigate(page)).toHaveValue('')
    await expect(second).toHaveValue('Synthetic review B')
    const reset=await session(page)
    await page.clock.fastForward('31:00')
    await expect(page.locator('meta[name=demo-session]')).not.toHaveAttribute('content',reset)
    await page.getByText('Launch demo').click()
    await expect(page.getByLabel('Analytics batch')).toBeVisible()
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect(scan.violations.map(v=>v.id)).toEqual([])
  }finally{await other.close()}
})

test('extracted jar serves React and processes packaged sample',async({page})=>{
  await page.goto('http://127.0.0.1:18081/')
  await page.getByRole('navigation').getByRole('button',{name:'Import files'}).click()
  await page.locator('input[type=file]').setInputFiles(['ledger.csv','switch.csv','network.csv','coverage.properties']
    .map(name=>resolve(process.env.RECONX_RELEASE_DIR,'fixtures/day7',name)))
  await page.getByRole('button',{name:'Import batch'}).click()
  await expect(page.getByText('₹1,250.00',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Reports',exact:true}).click()
  await expect(page.getByText('₹400.00',{exact:true})).toBeVisible()
})
