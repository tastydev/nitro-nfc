import { expect, test } from 'bun:test'

test('release verifies all NFC suites on the checked-out commit before packing', async () => {
  const { jobs } = Bun.YAML.parse(await Bun.file('.github/workflows/release.yml').text())
  const steps = jobs.verify.steps
  const checkout = steps.findIndex((step) => step.uses?.startsWith('actions/checkout@'))
  const pack = steps.findIndex((step) => step.run === 'bun run check:package')
  expect(checkout).toBeGreaterThanOrEqual(0)
  expect(steps[checkout].with?.ref).toBeUndefined()
  expect(pack).toBeGreaterThan(checkout)
  const checks = steps.slice(checkout + 1, pack).filter((step) => step.if === undefined && !step['continue-on-error'])
  expect(checks.map((step) => step.run)).toEqual(
    expect.arrayContaining(['bun test tests/', 'bash tests/android/run.sh', 'bash tests/ios/run.sh']),
  )
  expect(jobs.publish.needs).toContain('verify')
  expect(jobs['publish-dry-run'].needs).toContain('verify')
})
