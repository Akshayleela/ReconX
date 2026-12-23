import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async({page})=>{
  page.setDefaultTimeout(6000)
  await page.goto('/')
})
test('judge tour and six real evidence comparisons',async({page})=>{
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect.soft(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
  await page.getByText('Take guided tour').press('Enter')
  const guide=page.getByRole('region',{name:'Guided tour'})
  for(let i=1;i<=7;i++){
    await expect(guide).toContainText(i+' / 7')
    await expect(page.locator('.highlighted')).toHaveCount(1)
    if(i===6)await expect(page.getByLabel('Report payment')).toHaveValue('RG-1')
    await guide.getByText(i===7?'Finish':'Next',{exact:true}).click()
  }
  const cases=['Exact match','Formatting differences only','50000','Possible Excel formatting issue','1 missing','1 added']
  for(const [i,text] of cases.entries()){
    await page.getByText('Try sample',{exact:true}).nth(i).click()
    await expect(page.locator('.sourceCheck')).toContainText(text)
  }
  const download=page.waitForEvent('download')
  await page.getByText('Download',{exact:true}).first().click()
  expect((await download).suggestedFilename()).toBe('original.csv')
})

test('mobile scenario shortcuts and simulated reopening',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  for(const [label,id] of [['Duplicate debit','RX-7'],['Missing reversal','RG-1'],['Late reversal','RG-3'],['Conflicting amounts','RX-4'],['Success after timeout','RX-10']]){
    await page.getByText(label,{exact:true}).click()
    await expect(page.locator('.evidence h2').first()).toContainText(id)
    await page.getByRole('button',{name:'Banking scenarios',exact:true}).click()
  }
  await page.getByText('Reopen a closed case').click()
  for(const decision of ['Dismiss','Resolve']){
    await page.getByText('Start investigation').click()
    await page.getByLabel('Investigation note').fill('Checked the debit')
    await page.getByText('Save note',{exact:true}).click()
    await page.getByRole('combobox',{name:'Decision',exact:true}).selectOption(decision)
    await page.getByLabel('Decision reason').fill('Practice decision')
    await page.getByText(decision+' case',{exact:true}).click()
    await page.getByText('Introduce late evidence').click()
    await expect(page.getByRole('status')).toContainText('Automatically reopened')
    await expect(page.locator('.evidence')).toContainText('Amount mismatch')
    await expect(page.locator('.auditRow')).toHaveCount(4)
    await page.getByText('Restart exercise').click()
  }
})
