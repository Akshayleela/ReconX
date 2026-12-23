import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

const fixture=name=>resolve('../fixtures/day7',name)
const nav=(page,name)=>page.getByRole('navigation').getByRole('button',{name,exact:true})

async function accessibility(page){
  const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  const issues=violations.flatMap(v=>v.nodes.map(n=>[v.id,n.target.join(' '),n.failureSummary]))
  expect.soft(issues).toEqual([])
}

test('import, replay, inspect exposure and verify a changed ledger',async({page})=>{
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/')
  await expect(nav(page,'Overview')).toBeVisible()
  for(let pass=0;pass<2;pass++){
    await nav(page,'Import files').click()
    await page.locator('input[type=file]').setInputFiles(['ledger.csv','switch.csv','network.csv','coverage.properties'].map(fixture))
    if(!pass)await accessibility(page)
    await page.getByRole('button',{name:'Import batch'}).click()
    await expect(page.getByText('₹1,250.00',{exact:true})).toBeVisible()
    if(pass)await expect(page.getByText('Already imported. No rows added.')).toBeVisible()
  }
  await expect(page.getByLabel('Batch',{exact:true}).locator('option')).toHaveCount(1)
  await accessibility(page)
  await nav(page,'Overview').click()
  await expect(page.getByLabel('Analytics batch')).toBeVisible()
  await accessibility(page)
  await nav(page,'Exceptions').click()
  const payment=page.getByRole('button',{name:/^RG-1 /})
  await expect(payment).toBeVisible()
  await accessibility(page)
  await payment.press('Enter')
  await expect(page.getByText('Transaction timeline')).toBeVisible()
  await expect(page.getByLabel('Opening note (optional)')).toBeVisible()
  await accessibility(page)
  await nav(page,'ReversalGuard').click()
  await expect(page.getByText('₹400.00',{exact:true})).toBeVisible()
  await accessibility(page)
  await page.keyboard.press('Tab')
  await expect(nav(page,'Reports')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('₹400.00',{exact:true})).toBeVisible()
  const summary=page.waitForEvent('download')
  await page.getByRole('button',{name:/Download CSV/}).click()
  const totals=await readFile(await (await summary).path(),'utf8')
  expect(totals.trim().split('\r\n').at(-1)).toContain('"TOTAL","6","5","125000","40000","1"')
  await page.getByLabel('Report payment').selectOption('RG-1')
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'Download investigation JSON'}).click()
  const investigation=await download
  expect(investigation.suggestedFilename()).toMatch(/^reconx-\d+-investigation\.json$/)
  const bytes=await readFile(await investigation.path())
  expect(JSON.parse(bytes)).toMatchObject({payment:'RG-1',finding:{reviewPaise:'25000'}})
  expect(bytes.toString()).not.toContain('00701')
  await expect(page.getByText(createHash('sha256').update(bytes).digest('hex'))).toBeVisible()
  async function verify(file){
    const picker=page.waitForEvent('filechooser')
    await page.getByRole('button',{name:'Verify Evidence for ledger'}).click()
    await (await picker).setFiles(file)
  }
  await verify(fixture('ledger.csv'))
  await expect(page.getByText('Exact match')).toBeVisible()
  const csv=await readFile(fixture('ledger.csv'),'utf8')
  await verify({name:'copy.csv',mimeType:'text/csv',buffer:Buffer.from(csv.replace('00701','701'))})
  await expect(page.getByText('Possible Excel formatting issue')).toBeVisible()
  await expect(page.getByText('Leading zeros removed')).toBeVisible()
  await accessibility(page)
  expect(errors).toEqual([])
})
