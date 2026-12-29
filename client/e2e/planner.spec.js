import { expect, test } from '@playwright/test'

const KEY = process.env.ACCESS_KEY || ''

test('plan a match from sign-in to saved plan', async ({ page }, info) => {
  const phone = info.project.name === 'phone'
  const name = `Final (${info.project.name})`
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const tab = (t) => page.getByRole('navigation').getByRole('button', { name: t }).click()
  const left = page.locator('.left')
  const toast = page.locator('.toast')

  await page.goto('/')
  if (KEY) {
    await page.getByLabel('Team access key').fill('wrong')
    await page.getByRole('button', { name: 'Open planner' }).click()
    await expect(page.getByLabel('Team access key')).toBeVisible()
    await page.getByLabel('Team access key').fill(KEY)
    await page.getByRole('button', { name: 'Open planner' }).click()
  }
  await expect(page.getByLabel('Plan name')).toBeVisible()

  // The first run starts with an empty squad
  await tab('Squad')
  const sample = page.getByRole('button', { name: 'Use a sample squad' })
  if (await sample.isVisible()) await sample.click()
  else {
    await tab('Plans')
    await page.getByRole('button', { name: 'New plan' }).click()
    await tab('Squad')
  }
  await expect(left).toContainText('Playing 11 of 11')
  if (phone) await tab('Field')
  await expect(page.locator('.man')).toHaveCount(11)
  await expect(page.getByRole('heading', { name: 'Legal field' })).toBeVisible()

  // Drag cover to the deep: one too many outside the circle in the powerplay
  const cover = page.getByRole('button', { name: /, Cover\./ })
  await expect(cover).toBeVisible()
  await page.waitForTimeout(700) // The players slide into place
  const from = await cover.locator('circle').nth(2).boundingBox()
  const pitch = await page.locator('.field svg').boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(pitch.x + pitch.width / 2 - Math.min(pitch.width, pitch.height) * 0.4, pitch.y + pitch.height * 0.58, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('.selected-player small')).toHaveText('Deep cover')
  await expect(page.locator('.phases')).toContainText('Not legal')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.phases')).not.toContainText('Not legal')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  // Jobs and swaps
  await page.getByRole('button', { name: 'Make bowler' }).click()
  await expect(page.locator('.selected-player small')).toHaveText('Bowler')
  await page.getByRole('button', { name: 'Done' }).click()

  // Name, note, save, then change and save again: still one plan
  await page.getByLabel('Plan name').fill(name)
  await page.getByLabel('Bowling plan for this phase').fill('Hard length')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(toast).toContainText('Plan saved.')
  await page.getByRole('button', { name: 'Right-hander' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('.state')).toHaveText('Saved')
  await tab('Plans')
  await expect(left.locator('.row', { hasText: name })).toHaveCount(1)

  // It is all there after a reload
  await page.reload()
  await tab('Plans')
  await left.locator('.row .main', { hasText: name }).click()
  await expect(page.getByLabel('Plan name')).toHaveValue(name)
  await expect(page.getByRole('button', { name: 'Left-hander' })).toBeVisible()
  await expect(page.getByLabel('Bowling plan for this phase')).toHaveValue('Hard length')
  await expect(page.locator('.phases')).toContainText('Not legal')

  // Add, edit and remove a player
  await tab('Squad')
  await page.getByRole('button', { name: 'Add player' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').pressSequentially('Asha <b>Test</b>')
  await form.getByLabel('Shirt number').fill('99')
  await form.getByRole('button', { name: 'Add player' }).click()
  await expect(form).toBeHidden()
  await expect(left).toContainText('Asha <b>Test</b>')
  await page.getByRole('button', { name: 'Edit Asha' }).click()
  await form.getByRole('button', { name: 'Remove' }).click()
  await form.getByRole('button', { name: 'Remove player' }).click()
  await expect(left).not.toContainText('Asha')

  // Copy and delete a plan
  await tab('Plans')
  await page.getByRole('button', { name: `Copy ${name}`, exact: true }).click()
  await expect(left).toContainText(`${name} copy`)
  await page.getByRole('button', { name: `Delete ${name} copy` }).click()
  await expect(left).not.toContainText(`${name} copy`)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
  if (phone) await tab('Field')
  await page.waitForTimeout(700)
  await page.screenshot({ path: `test-results/${info.project.name}.png` })
})
