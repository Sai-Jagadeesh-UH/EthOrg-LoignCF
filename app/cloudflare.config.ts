import { bindings, defineConfig, triggers } from 'cf/config';
const liveEmail = process.env.ETHORG_EMAIL_REMOTE === '1';
const testRecipient = process.env.ETHORG_EMAIL_TEST_TO;
if (liveEmail && !testRecipient) throw new Error('Set ETHORG_EMAIL_TEST_TO to an inbox you control for live local email testing.');
export default defineConfig({
  accountId: '5c7816bd086346f46fff3026d4858f69',
  worker: {
    name: 'ethorg-access',
    workersDev: false,
    limits: { cpuMs: 1000 },
    triggers: [triggers.fetch({ pattern: 'ethorg.com/*', zone: 'ethorg.com' }), triggers.scheduled({ schedule: '0 * * * *' })],
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-12-10',
    env: { DB: bindings.d1({ name: 'ethorg-access-production', id: '795e0d34-4b34-4903-88a9-2f39ccc3bc1d' }), SESSIONS: bindings.kv({ id: 'c10b15beaf544d39870d341adeedc255' }), JWT_SECRET: bindings.secret(), EMAIL: liveEmail ? bindings.sendEmail({ allowedSenderAddresses: ['welcome@crm.ethorg.com'], allowedDestinationAddresses: [testRecipient!], dev: { remote: true } }) : bindings.sendEmail({ allowedSenderAddresses: ['welcome@crm.ethorg.com'], dev: { remote: false } }), EMAIL_FROM: bindings.text('welcome@crm.ethorg.com') },
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    observability: { enabled: true, traces: { enabled: true } },
  },
});
