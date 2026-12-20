'use strict';
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

/** Validates untrusted input (Week 9 security strategy: validate inputs). */
function validateContact(body) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (name.length < 2 || name.length > 80) errors.name = 'Name must be 2-80 characters';
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address';
  if (message.length < 10 || message.length > 1000) errors.message = 'Message must be 10-1000 characters';
  return { valid: Object.keys(errors).length === 0, errors, value: { name, email, message } };
}

function createContactService(repo, logFile) {
  return {
    validateContact,
    async save(value) {
      const record = { receivedAt: new Date().toISOString(), ...value };
      await repo.appendLine(logFile, JSON.stringify(record));
      return record;
    }
  };
}
module.exports = { createContactService, validateContact };
