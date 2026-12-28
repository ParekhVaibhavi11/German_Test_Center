import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNotificationSchema,
  notificationIdParamSchema,
} from '../src/features/notifications/schemas/notifications.schema.js';

test('createNotificationSchema accepts minimal payload with defaults', () => {
  const parsed = createNotificationSchema.parse({
    body: {
      title: 'Updated test',
      message: 'Check all the updated tests in test library',
      targetRole: 'all',
    },
  });
  assert.equal(parsed.body.severity, 'info');
  assert.equal(parsed.body.requiresConfirmation, false);
});

test('createNotificationSchema accepts full payload with severity and confirmation', () => {
  const parsed = createNotificationSchema.parse({
    body: {
      title: 'Live Mock Exam Open',
      message: 'Exam is live now.',
      targetRole: 'student',
      severity: 'warning',
      category: 'Exam',
      requiresConfirmation: true,
    },
  });
  assert.equal(parsed.body.severity, 'warning');
  assert.equal(parsed.body.category, 'Exam');
  assert.equal(parsed.body.requiresConfirmation, true);
});

test('createNotificationSchema rejects invalid severity or targetRole', () => {
  assert.throws(() =>
    createNotificationSchema.parse({
      body: {
        title: 'Test',
        message: 'Body',
        targetRole: 'guest',
      },
    })
  );
  assert.throws(() =>
    createNotificationSchema.parse({
      body: {
        title: 'Test',
        message: 'Body',
        targetRole: 'all',
        severity: 'urgent',
      },
    })
  );
});

test('notificationIdParamSchema validates positive integer ids', () => {
  const parsed = notificationIdParamSchema.parse({ params: { id: '42' } });
  assert.equal(parsed.params.id, 42);
  assert.throws(() => notificationIdParamSchema.parse({ params: { id: 'abc' } }));
});
